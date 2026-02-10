import random
import re
import uuid
from dataclasses import dataclass, field
from fractions import Fraction
from math import gcd, lcm, sqrt

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.question import QuestionTemplate


@dataclass
class GeneratedQuestion:
    template_id: uuid.UUID
    question_type: str
    difficulty: int
    params: dict
    rendered_prompt: str
    correct_answer: str
    options: list[dict] | None = None


# Safe math functions available in answer_formula evaluation
SAFE_MATH_GLOBALS = {
    "Fraction": Fraction,
    "gcd": gcd,
    "lcm": lcm,
    "sqrt": sqrt,
    "abs": abs,
    "round": round,
    "int": int,
    "float": float,
    "min": min,
    "max": max,
    "pow": pow,
}


def _simplify_fraction(f: Fraction) -> str:
    """Format a Fraction as a string."""
    if f.denominator == 1:
        return str(f.numerator)
    return f"{f.numerator}/{f.denominator}"


SAFE_MATH_GLOBALS["simplify"] = lambda f: f if not isinstance(f, Fraction) else f


class QuestionEngine:
    def _generate_params(self, schema: dict, max_attempts: int = 100) -> dict | None:
        """Generate random parameters satisfying the schema constraints."""
        constraints = schema.get("constraints", [])
        computed_fields = {}

        # Separate computed fields from random fields
        regular_fields = {}
        for key, spec in schema.items():
            if key == "constraints":
                continue
            if isinstance(spec, dict) and spec.get("type") == "computed":
                computed_fields[key] = spec["formula"]
            else:
                regular_fields[key] = spec

        for _ in range(max_attempts):
            params = {}

            # Generate random params
            for key, spec in regular_fields.items():
                if not isinstance(spec, dict):
                    continue

                param_type = spec.get("type", "int")

                if param_type == "int":
                    low = spec.get("min", 1)
                    high = spec.get("max", 10)
                    exclude = set(spec.get("exclude", []))
                    val = random.randint(low, high)
                    while val in exclude:
                        val = random.randint(low, high)
                    params[key] = val

                elif param_type == "choice":
                    params[key] = random.choice(spec["values"])

                elif param_type == "float":
                    low = spec.get("min", 0.0)
                    high = spec.get("max", 1.0)
                    decimals = spec.get("decimals", 2)
                    params[key] = round(random.uniform(low, high), decimals)

            # Compute derived fields
            for key, formula in computed_fields.items():
                try:
                    params[key] = self._safe_eval(formula, params)
                except Exception:
                    break

            # Check constraints
            if self._check_constraints(constraints, params):
                return params

        return None

    def _safe_eval(self, expression: str, params: dict):
        """Evaluate a math expression safely with given parameters."""
        allowed = {**SAFE_MATH_GLOBALS, **params}
        # Only allow basic math operations
        return eval(expression, {"__builtins__": {}}, allowed)

    def _check_constraints(self, constraints: list[str], params: dict) -> bool:
        """Check if parameters satisfy all constraints."""
        for constraint in constraints:
            try:
                result = eval(constraint, {"__builtins__": {}}, params)
                if not result:
                    return False
            except Exception:
                return False
        return True

    def render_template(self, template: str, params: dict) -> str:
        """Render a template string with parameter substitutions.

        Supports {{param}} syntax for simple substitution.
        """
        result = template
        for key, value in params.items():
            result = result.replace("{{" + key + "}}", str(value))
        return result

    def _compute_answer(self, formula: str, params: dict) -> str:
        """Compute the correct answer from the formula and params."""
        try:
            result = self._safe_eval(formula, params)
            if isinstance(result, Fraction):
                return _simplify_fraction(result)
            if isinstance(result, float):
                if result == int(result):
                    return str(int(result))
                return str(round(result, 4))
            return str(result)
        except Exception:
            return ""

    def _generate_distractors(
        self, config: dict | None, params: dict, correct_answer: str
    ) -> list[str]:
        """Generate wrong answer options for MCQ questions."""
        if not config:
            return self._generate_nearby_distractors(correct_answer, 3)

        strategy = config.get("strategy", "nearby_values")

        if strategy == "common_mistakes":
            distractors = []
            for d in config.get("distractors", []):
                try:
                    val = self._safe_eval(d["formula"], params)
                    if isinstance(val, Fraction):
                        d_str = _simplify_fraction(val)
                    else:
                        d_str = str(val)
                    if d_str != correct_answer:
                        distractors.append(d_str)
                except Exception:
                    continue

            # Fill remaining with nearby values if needed
            while len(distractors) < 3:
                nearby = self._generate_nearby_distractors(correct_answer, 1)
                for n in nearby:
                    if n not in distractors and n != correct_answer:
                        distractors.append(n)
                        break
                else:
                    distractors.append(str(random.randint(1, 20)))

            return distractors[:3]

        return self._generate_nearby_distractors(correct_answer, 3)

    def _generate_nearby_distractors(self, correct_answer: str, count: int) -> list[str]:
        """Generate distractors near the correct answer."""
        distractors = []
        try:
            if "/" in correct_answer:
                parts = correct_answer.split("/")
                num, den = int(parts[0]), int(parts[1])
                offsets = [(-1, 0), (1, 0), (0, 1)]
                for dn, dd in offsets[:count]:
                    new_num = num + dn
                    new_den = den + dd
                    if new_den > 0 and new_num != 0:
                        f = Fraction(new_num, new_den)
                        d = _simplify_fraction(f)
                        if d != correct_answer and d not in distractors:
                            distractors.append(d)
            else:
                val = float(correct_answer)
                for offset in [1, -1, 2, -2, 3]:
                    d = str(int(val + offset)) if val == int(val) else str(round(val + offset * 0.5, 2))
                    if d != correct_answer and d not in distractors:
                        distractors.append(d)
                    if len(distractors) >= count:
                        break
        except (ValueError, ZeroDivisionError):
            for i in range(count):
                distractors.append(str(i + 1))

        return distractors[:count]

    async def generate_quiz(
        self,
        db: AsyncSession,
        user_tier: str,
        topic_id: uuid.UUID | None = None,
        subtopic_id: uuid.UUID | None = None,
        num_questions: int = 10,
        target_difficulty: int | None = None,
    ) -> list[GeneratedQuestion]:
        """Generate a set of quiz questions."""
        query = select(QuestionTemplate).where(QuestionTemplate.is_active.is_(True))

        # Filter by tier
        query = query.where(
            QuestionTemplate.tier.in_(["both", user_tier])
        )

        if subtopic_id:
            query = query.where(QuestionTemplate.subtopic_id == subtopic_id)
        elif topic_id:
            from app.models.curriculum import Subtopic

            sub_query = select(Subtopic.id).where(Subtopic.topic_id == topic_id)
            query = query.where(QuestionTemplate.subtopic_id.in_(sub_query))

        if target_difficulty:
            query = query.where(
                QuestionTemplate.difficulty.between(
                    max(1, target_difficulty - 1), min(5, target_difficulty + 1)
                )
            )

        result = await db.execute(query)
        templates = list(result.scalars().all())

        if not templates:
            return []

        # Select templates (with repetition if needed)
        selected = []
        if len(templates) >= num_questions:
            selected = random.sample(templates, num_questions)
        else:
            selected = templates[:]
            while len(selected) < num_questions:
                selected.append(random.choice(templates))
            random.shuffle(selected)

        questions = []
        for template in selected:
            params = self._generate_params(template.param_schema)
            if params is None:
                continue

            rendered_prompt = self.render_template(template.prompt_template, params)
            correct_answer = self._compute_answer(template.answer_formula, params)

            # Add computed intermediate values to params for solution rendering
            self._add_solution_params(params, template)

            options = None
            if template.question_type == "mcq":
                distractors = self._generate_distractors(
                    template.distractor_config, params, correct_answer
                )
                all_options = [correct_answer] + distractors
                random.shuffle(all_options)
                options = [
                    {"id": chr(65 + i), "text": opt}
                    for i, opt in enumerate(all_options)
                ]

            questions.append(
                GeneratedQuestion(
                    template_id=template.id,
                    question_type=template.question_type,
                    difficulty=template.difficulty,
                    params=params,
                    rendered_prompt=rendered_prompt,
                    correct_answer=correct_answer,
                    options=options,
                )
            )

        return questions

    def _add_solution_params(self, params: dict, template: QuestionTemplate):
        """Add computed intermediate values to params for solution rendering."""
        # Common intermediate values for fraction problems
        if "b" in params and "d" in params:
            try:
                b, d = int(params["b"]), int(params["d"])
                params["lcm_bd"] = lcm(b, d)
                if "a" in params:
                    params["a_scaled"] = int(params["a"]) * (lcm(b, d) // b)
                if "c" in params:
                    params["c_scaled"] = int(params["c"]) * (lcm(b, d) // d)
                if "a_scaled" in params and "c_scaled" in params:
                    params["num_sum"] = params["a_scaled"] + params["c_scaled"]
            except (ValueError, ZeroDivisionError):
                pass

        # For linear equations
        if "target" in params and "b" in params:
            try:
                params["target_minus_b"] = int(params["target"]) - int(params["b"])
            except (ValueError, TypeError):
                pass

        # Final answer
        if template.answer_formula:
            try:
                result = self._safe_eval(template.answer_formula, params)
                if isinstance(result, Fraction):
                    params["final_answer"] = _simplify_fraction(result)
                else:
                    params["final_answer"] = str(result)
            except Exception:
                pass

    def check_answer(
        self, student_answer: str, correct_answer: str, question_type: str
    ) -> bool:
        """Check if a student's answer matches the correct answer."""
        student = student_answer.strip().lower()
        correct = correct_answer.strip().lower()

        if student == correct:
            return True

        if question_type == "numeric":
            try:
                # Try comparing as fractions
                if "/" in student or "/" in correct:
                    s_frac = Fraction(student)
                    c_frac = Fraction(correct)
                    return s_frac == c_frac

                # Try comparing as numbers
                s_val = float(student)
                c_val = float(correct)
                return abs(s_val - c_val) < 0.001
            except (ValueError, ZeroDivisionError):
                pass

        if question_type == "mcq":
            return student.upper() == correct.upper()

        return False
