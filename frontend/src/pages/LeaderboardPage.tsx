import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "../api/client";
import { useAuthStore } from "../stores/authStore";
import type { LeaderboardResponse } from "../types";

const PERIODS = [
  { value: "weekly", label: "This Week" },
  { value: "monthly", label: "This Month" },
  { value: "all_time", label: "All Time" },
] as const;

export function LeaderboardPage() {
  const [period, setPeriod] = useState<string>("all_time");
  const user = useAuthStore((s) => s.user);

  const { data, isLoading } = useQuery({
    queryKey: ["leaderboard", period],
    queryFn: () =>
      api.get<LeaderboardResponse>(
        `/gamification/leaderboard?period=${period}`,
      ),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Leaderboard</h1>

      {/* Period tabs */}
      <div className="flex gap-2">
        {PERIODS.map((p) => (
          <button
            key={p.value}
            onClick={() => setPeriod(p.value)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              period === p.value
                ? "bg-primary text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="text-gray-500 text-center py-12">Loading...</div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          {/* Top 3 podium */}
          {data && data.entries.length >= 3 && (
            <div className="flex justify-center items-end gap-4 py-8 px-4 bg-gradient-to-b from-blue-50 to-white">
              {[1, 0, 2].map((idx) => {
                const entry = data.entries[idx];
                if (!entry) return null;
                const isFirst = idx === 0;
                return (
                  <div
                    key={entry.user_id}
                    className={`text-center ${isFirst ? "order-2" : idx === 1 ? "order-1" : "order-3"}`}
                  >
                    <div
                      className={`w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-lg mx-auto mb-2 ${
                        entry.rank === 1
                          ? "bg-yellow-400 ring-4 ring-yellow-200"
                          : entry.rank === 2
                            ? "bg-gray-400 ring-4 ring-gray-200"
                            : "bg-orange-400 ring-4 ring-orange-200"
                      }`}
                    >
                      {entry.display_name.charAt(0).toUpperCase()}
                    </div>
                    <p className="text-sm font-semibold text-gray-800 truncate max-w-[80px]">
                      {entry.display_name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {entry.total_xp.toLocaleString()} XP
                    </p>
                    <p className="text-lg font-bold mt-1">
                      {entry.rank === 1 ? "🥇" : entry.rank === 2 ? "🥈" : "🥉"}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Full list */}
          <div className="divide-y divide-gray-100">
            {data?.entries.map((entry) => (
              <div
                key={entry.user_id}
                className={`flex items-center gap-4 px-5 py-3 ${
                  entry.user_id === user?.id ? "bg-blue-50" : ""
                }`}
              >
                <span className="w-8 text-center font-bold text-gray-400">
                  {entry.rank}
                </span>
                <div
                  className="w-9 h-9 rounded-full bg-gray-200 flex items-center justify-center text-sm font-medium text-gray-600"
                >
                  {entry.display_name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 truncate">
                    {entry.display_name}
                    {entry.user_id === user?.id && (
                      <span className="text-primary ml-1">(you)</span>
                    )}
                  </p>
                  <p className="text-xs text-gray-500">Level {entry.level}</p>
                </div>
                <span className="text-sm font-semibold text-gray-700">
                  {entry.total_xp.toLocaleString()} XP
                </span>
              </div>
            ))}
          </div>

          {/* User's rank if outside top list */}
          {data?.user_entry &&
            data.user_rank &&
            data.user_rank > data.entries.length && (
              <div className="border-t-2 border-dashed border-gray-200 px-5 py-3 bg-blue-50">
                <div className="flex items-center gap-4">
                  <span className="w-8 text-center font-bold text-primary">
                    {data.user_rank}
                  </span>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-800">
                      {data.user_entry.display_name}{" "}
                      <span className="text-primary">(you)</span>
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-primary">
                    {data.user_entry.total_xp.toLocaleString()} XP
                  </span>
                </div>
              </div>
            )}
        </div>
      )}
    </div>
  );
}
