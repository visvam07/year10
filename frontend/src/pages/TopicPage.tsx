import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client";
import type { Domain, QuizStartResponse } from "../types";

export function TopicPage() {
  const { domainSlug, topicSlug } = useParams();
  const navigate = useNavigate();
  const [numQuestions, setNumQuestions] = useState(10);
  const [starting, setStarting] = useState(false);

  const { data: domains } = useQuery({
    queryKey: ["domains"],
    queryFn: () => api.get<Domain[]>("/curriculum/domains"),
  });

  const domain = domains?.find((d) => d.slug === domainSlug);
  const topic = domain?.topics.find((t) => t.slug === topicSlug);

  const startQuiz = async () => {
    if (!topic) return;
    setStarting(true);
    try {
      const quiz = await api.post<QuizStartResponse>("/quiz/start", {
        topic_id: topic.id,
        num_questions: numQuestions,
        quiz_type: "practice",
      });
      navigate(`/quiz/${quiz.session_id}`, {
        state: { quiz },
      });
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to start quiz");
    } finally {
      setStarting(false);
    }
  };

  if (!topic || !domain) {
    return <div className="text-gray-500">Loading...</div>;
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <p className="text-sm text-gray-500">{domain.name}</p>
        <h1 className="text-2xl font-bold text-gray-900">{topic.name}</h1>
        {topic.description && (
          <p className="mt-1 text-gray-600">{topic.description}</p>
        )}
        {topic.tier === "higher" && (
          <span className="inline-block mt-2 text-xs font-bold bg-purple-100 text-purple-700 px-2 py-1 rounded">
            Higher Tier
          </span>
        )}
      </div>

      {/* Subtopics */}
      <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
        <h2 className="font-semibold text-gray-800 mb-3">What you'll practise</h2>
        <ul className="space-y-2">
          {topic.subtopics.map((sub) => (
            <li
              key={sub.id}
              className="flex items-center gap-2 text-sm text-gray-700"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-gray-400 shrink-0" />
              {sub.name}
              {sub.tier === "higher" && (
                <span className="text-[10px] bg-purple-50 text-purple-600 px-1 rounded">
                  H
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>

      {/* Quiz settings */}
      <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
        <h2 className="font-semibold text-gray-800 mb-3">Start a Quiz</h2>

        <div className="mb-4">
          <label className="block text-sm text-gray-600 mb-1">
            Number of questions
          </label>
          <div className="flex gap-2">
            {[5, 10, 15, 20].map((n) => (
              <button
                key={n}
                onClick={() => setNumQuestions(n)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  numQuestions === n
                    ? "bg-primary text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={startQuiz}
          disabled={starting}
          className="w-full py-3 bg-primary text-white rounded-lg font-semibold text-lg hover:bg-primary-dark transition-colors disabled:opacity-50"
        >
          {starting ? "Starting..." : `Start Quiz (${numQuestions} questions)`}
        </button>
      </div>
    </div>
  );
}
