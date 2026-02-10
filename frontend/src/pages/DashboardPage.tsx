import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { useAuthStore } from "../stores/authStore";
import type { GamificationProfile } from "../types";

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);

  const { data: profile } = useQuery({
    queryKey: ["gamification-profile"],
    queryFn: () => api.get<GamificationProfile>("/gamification/profile"),
  });

  const progressPct =
    profile && profile.xp_for_next_level > profile.xp_for_current_level
      ? (profile.xp_progress /
          (profile.xp_for_next_level - profile.xp_for_current_level)) *
        100
      : 0;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl p-6 text-white">
        <h1 className="text-2xl font-bold">
          Welcome back, {user?.display_name}!
        </h1>
        <p className="mt-1 text-blue-100">
          Ready to level up your maths skills today?
        </p>
      </div>

      {/* Stats Grid */}
      {profile && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            label="Level"
            value={profile.level.toString()}
            subtitle={profile.level_title}
            color="bg-blue-50 text-blue-700"
          />
          <StatCard
            label="Total XP"
            value={profile.total_xp.toLocaleString()}
            subtitle={`${Math.round(progressPct)}% to next level`}
            color="bg-purple-50 text-purple-700"
          />
          <StatCard
            label="Day Streak"
            value={profile.current_streak.toString()}
            subtitle={`Best: ${profile.best_streak}`}
            color="bg-orange-50 text-orange-700"
          />
          <StatCard
            label="Tier"
            value={user?.tier === "higher" ? "Higher" : "Foundation"}
            subtitle="Year 10 GCSE"
            color="bg-green-50 text-green-700"
          />
        </div>
      )}

      {/* XP Progress Bar */}
      {profile && (
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex justify-between text-sm mb-2">
            <span className="font-medium text-gray-700">
              Level {profile.level} Progress
            </span>
            <span className="text-gray-500">
              {profile.xp_progress} /{" "}
              {profile.xp_for_next_level - profile.xp_for_current_level} XP
            </span>
          </div>
          <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full transition-all duration-700"
              style={{ width: `${Math.min(progressPct, 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Link
          to="/learn"
          className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow group"
        >
          <h3 className="text-lg font-semibold text-gray-800 group-hover:text-primary">
            Continue Learning
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            Pick up where you left off or explore new topics
          </p>
        </Link>

        <Link
          to="/leaderboard"
          className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow group"
        >
          <h3 className="text-lg font-semibold text-gray-800 group-hover:text-primary">
            Leaderboard
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            See how you rank against other students
          </p>
        </Link>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  subtitle,
  color,
}: {
  label: string;
  value: string;
  subtitle: string;
  color: string;
}) {
  return (
    <div className={`rounded-xl p-4 ${color}`}>
      <p className="text-xs font-medium opacity-80">{label}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
      <p className="text-xs mt-0.5 opacity-70">{subtitle}</p>
    </div>
  );
}
