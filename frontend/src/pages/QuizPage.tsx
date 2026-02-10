import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client";
import { MathRenderer } from "../components/math/MathRenderer";
import type { AnswerResponse, QuestionOut, QuizStartResponse } from "../types";

export function QuizPage() {
  const { sessionId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const quiz = location.state?.quiz as QuizStartResponse | undefined;
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answer, setAnswer] = useState("");
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<AnswerResponse | null>(null);
  const [showSolution, setShowSolution] = useState(false);
  const [totalXP, setTotalXP] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);

  const questions = quiz?.questions ?? [];
  const currentQ = questions[currentIdx];

  const submitAnswer = useCallback(async () => {
    if (!sessionId || !currentQ) return;
    const studentAnswer =
      currentQ.question_type === "mcq" ? (selectedOption ?? "") : answer;

    if (!studentAnswer) return;

    setSubmitting(true);
    try {
      const result = await api.post<AnswerResponse>(
        `/quiz/${sessionId}/answer`,
        {
          question_number: currentQ.question_number,
          answer: studentAnswer,
        },
      );
      setFeedback(result);
      setTotalXP((prev) => prev + result.xp_earned);
      if (result.is_correct) setCorrectCount((prev) => prev + 1);
    } catch (err) {
      console.error("Failed to submit answer", err);
    } finally {
      setSubmitting(false);
    }
  }, [sessionId, currentQ, selectedOption, answer]);

  const nextQuestion = useCallback(() => {
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((prev) => prev + 1);
      setAnswer("");
      setSelectedOption(null);
      setFeedback(null);
      setShowSolution(false);
    } else {
      // Complete quiz
      api
        .post(`/quiz/${sessionId}/complete`)
        .then((result) => {
          navigate(`/quiz/${sessionId}/results`, {
            state: { result, totalXP, correctCount: correctCount + (feedback?.is_correct ? 0 : 0) },
          });
        })
        .catch(console.error);
    }
  }, [currentIdx, questions.length, sessionId, navigate, totalXP, correctCount, feedback]);

  if (!quiz || !currentQ) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-gray-500">
          Quiz not found.{" "}
          <button
            onClick={() => navigate("/learn")}
            className="text-primary underline"
          >
            Go back to learning
          </button>
        </div>
      </div>
    );
  }

  const isLastQuestion = currentIdx === questions.length - 1;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Progress Bar */}
      <div className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-600">
              Question {currentIdx + 1} of {questions.length}
            </span>
            <span className="text-sm font-medium text-primary">
              +{totalXP} XP
            </span>
          </div>
          <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all duration-300"
              style={{
                width: `${((currentIdx + (feedback ? 1 : 0)) / questions.length) * 100}%`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Question */}
      <div className="max-w-2xl mx-auto p-4 mt-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIdx}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.2 }}
          >
            {/* Difficulty indicator */}
            <div className="flex items-center gap-2 mb-4">
              {[1, 2, 3, 4, 5].map((d) => (
                <div
                  key={d}
                  className={`w-2 h-2 rounded-full ${
                    d <= currentQ.difficulty ? "bg-primary" : "bg-gray-200"
                  }`}
                />
              ))}
              <span className="text-xs text-gray-400 ml-1">
                Difficulty {currentQ.difficulty}/5
              </span>
            </div>

            {/* Question prompt */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-6">
              <div className="text-lg text-gray-900 leading-relaxed">
                <MathRenderer content={currentQ.rendered_prompt} />
              </div>
            </div>

            {/* Answer area */}
            {!feedback ? (
              <div className="space-y-4">
                {currentQ.question_type === "mcq" && currentQ.options ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {currentQ.options.map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => setSelectedOption(opt.id)}
                        className={`p-4 rounded-xl border-2 text-left transition-all ${
                          selectedOption === opt.id
                            ? "border-primary bg-blue-50"
                            : "border-gray-200 hover:border-gray-300 bg-white"
                        }`}
                      >
                        <span className="font-bold text-gray-400 mr-2">
                          {opt.id}
                        </span>
                        <MathRenderer content={opt.text} />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div>
                    <input
                      type="text"
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && submitAnswer()}
                      placeholder="Type your answer (e.g. 42 or 3/4)"
                      className="w-full px-5 py-3 text-lg border-2 border-gray-200 rounded-xl focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                      autoFocus
                    />
                    <p className="text-xs text-gray-400 mt-1">
                      For fractions, use the format a/b (e.g. 3/4)
                    </p>
                  </div>
                )}

                <button
                  onClick={submitAnswer}
                  disabled={
                    submitting ||
                    (currentQ.question_type === "mcq"
                      ? !selectedOption
                      : !answer.trim())
                  }
                  className="w-full py-3 bg-primary text-white rounded-xl font-semibold text-lg hover:bg-primary-dark transition-colors disabled:opacity-40"
                >
                  {submitting ? "Checking..." : "Submit Answer"}
                </button>
              </div>
            ) : (
              /* Feedback */
              <div className="space-y-4">
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={`p-5 rounded-2xl border-2 ${
                    feedback.is_correct
                      ? "bg-green-50 border-green-300"
                      : "bg-red-50 border-red-300"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">
                      {feedback.is_correct ? "✅" : "❌"}
                    </span>
                    <div>
                      <p className="font-bold text-lg">
                        {feedback.is_correct ? "Correct!" : "Not quite..."}
                      </p>
                      {!feedback.is_correct && (
                        <p className="text-sm text-gray-600 mt-0.5">
                          The correct answer is:{" "}
                          <MathRenderer content={`$${feedback.correct_answer}$`} />
                        </p>
                      )}
                    </div>
                  </div>

                  {/* XP gained */}
                  {feedback.xp_earned > 0 && (
                    <motion.div
                      initial={{ y: 10, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ delay: 0.2 }}
                      className="mt-3 text-sm font-semibold text-primary"
                    >
                      +{feedback.xp_earned} XP
                      {feedback.streak_bonus > 0 && (
                        <span className="text-orange-600 ml-2">
                          (+{feedback.streak_bonus} streak bonus!)
                        </span>
                      )}
                    </motion.div>
                  )}
                </motion.div>

                {/* Worked solution */}
                {feedback.solution && (
                  <div>
                    <button
                      onClick={() => setShowSolution(!showSolution)}
                      className="text-sm text-primary font-medium hover:underline"
                    >
                      {showSolution ? "Hide solution" : "Show worked solution"}
                    </button>
                    {showSolution && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        className="mt-2 bg-white p-4 rounded-xl border border-gray-200 text-sm text-gray-700 leading-relaxed"
                      >
                        <MathRenderer content={feedback.solution} />
                      </motion.div>
                    )}
                  </div>
                )}

                <button
                  onClick={nextQuestion}
                  className="w-full py-3 bg-primary text-white rounded-xl font-semibold text-lg hover:bg-primary-dark transition-colors"
                >
                  {isLastQuestion ? "Finish Quiz" : "Next Question"}
                </button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
