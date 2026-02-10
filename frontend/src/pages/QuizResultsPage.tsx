import { motion } from "framer-motion";
import { Link, useLocation } from "react-router-dom";
import type { QuizCompleteResponse } from "../types";

export function QuizResultsPage() {
  const location = useLocation();
  const result = location.state?.result as QuizCompleteResponse | undefined;

  if (!result) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 mb-4">No results to display.</p>
          <Link to="/learn" className="text-primary underline">
            Back to Learning
          </Link>
        </div>
      </div>
    );
  }

  const isPerfect = result.score === result.total;
  const isGood = result.percentage >= 70;

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", duration: 0.5 }}
        className="w-full max-w-md"
      >
        <div className="bg-white rounded-2xl shadow-lg p-8 text-center space-y-6">
          {/* Score display */}
          <div>
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.3, type: "spring" }}
              className="text-6xl mb-2"
            >
              {isPerfect ? "🏆" : isGood ? "🌟" : "💪"}
            </motion.div>

            <h1 className="text-2xl font-bold text-gray-900">
              {isPerfect
                ? "Perfect Score!"
                : isGood
                  ? "Great Job!"
                  : "Keep Practising!"}
            </h1>
          </div>

          {/* Score ring */}
          <div className="relative w-32 h-32 mx-auto">
            <svg className="w-32 h-32 -rotate-90" viewBox="0 0 128 128">
              <circle
                cx="64"
                cy="64"
                r="56"
                fill="none"
                stroke="#f3f4f6"
                strokeWidth="12"
              />
              <motion.circle
                cx="64"
                cy="64"
                r="56"
                fill="none"
                stroke={isPerfect ? "#10B981" : isGood ? "#3B82F6" : "#F59E0B"}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 56}`}
                initial={{ strokeDashoffset: 2 * Math.PI * 56 }}
                animate={{
                  strokeDashoffset:
                    2 * Math.PI * 56 * (1 - result.percentage / 100),
                }}
                transition={{ delay: 0.5, duration: 1, ease: "easeOut" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold text-gray-900">
                {result.score}/{result.total}
              </span>
              <span className="text-sm text-gray-500">
                {result.percentage}%
              </span>
            </div>
          </div>

          {/* XP earned */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="bg-blue-50 rounded-xl p-4"
          >
            <p className="text-3xl font-bold text-primary">
              +{result.xp_earned} XP
            </p>
            {result.level_up && result.new_level && (
              <p className="text-sm text-blue-600 font-semibold mt-1">
                Level Up! You're now Level {result.new_level}!
              </p>
            )}
          </motion.div>

          {/* Badges earned */}
          {result.badges_earned.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-gray-600">
                Badges Earned
              </h3>
              {result.badges_earned.map((badge, i) => (
                <motion.div
                  key={i}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 1 + i * 0.2 }}
                  className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm"
                >
                  <span className="mr-2">{badge.icon}</span>
                  {badge.name}
                </motion.div>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col gap-3">
            <Link
              to="/learn"
              className="py-2.5 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-colors"
            >
              Continue Learning
            </Link>
            <Link
              to="/"
              className="py-2.5 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition-colors"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
