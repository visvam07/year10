import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import { useAuthStore } from "../stores/authStore";
import type { Badge, GamificationProfile } from "../types";

export function ProfilePage() {
  const user = useAuthStore((s) => s.user);

  const { data: profile } = useQuery({
    queryKey: ["gamification-profile"],
    queryFn: () => api.get<GamificationProfile>("/gamification/profile"),
  });

  const { data: badges } = useQuery({
    queryKey: ["badges"],
    queryFn: () => api.get<Badge[]>("/gamification/badges"),
  });

  const earnedBadges = badges?.filter((b) => b.earned) ?? [];
  const lockedBadges = badges?.filter((b) => !b.earned) ?? [];

  return (
    <div className="space-y-6">
      {/* Profile header */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white text-2xl font-bold">
            {user?.display_name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              {user?.display_name}
            </h1>
            <p className="text-sm text-gray-500">
              {user?.tier === "higher" ? "Higher" : "Foundation"} Tier
            </p>
            {profile && (
              <p className="text-sm font-medium text-primary">
                Level {profile.level} - {profile.level_title}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      {profile && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="Total XP" value={profile.total_xp.toLocaleString()} />
          <StatCard label="Level" value={profile.level.toString()} />
          <StatCard
            label="Current Streak"
            value={`${profile.current_streak} days`}
          />
          <StatCard
            label="Best Streak"
            value={`${profile.best_streak} days`}
          />
        </div>
      )}

      {/* Earned Badges */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h2 className="font-semibold text-gray-800 mb-4">
          Earned Badges ({earnedBadges.length})
        </h2>
        {earnedBadges.length === 0 ? (
          <p className="text-sm text-gray-500">
            Complete quizzes to earn your first badge!
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {earnedBadges.map((badge) => (
              <BadgeCard key={badge.id} badge={badge} earned />
            ))}
          </div>
        )}
      </div>

      {/* Locked Badges */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h2 className="font-semibold text-gray-800 mb-4">
          Badges to Earn ({lockedBadges.length})
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {lockedBadges.map((badge) => (
            <BadgeCard key={badge.id} badge={badge} earned={false} />
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
      <p className="text-xs text-gray-500 font-medium">{label}</p>
      <p className="text-xl font-bold text-gray-900 mt-1">{value}</p>
    </div>
  );
}

function BadgeCard({ badge, earned }: { badge: Badge; earned: boolean }) {
  return (
    <div
      className={`rounded-lg p-3 text-center ${
        earned
          ? "bg-yellow-50 border border-yellow-200"
          : "bg-gray-50 border border-gray-200 opacity-60"
      }`}
    >
      <p className="text-2xl mb-1">{earned ? "🏅" : "🔒"}</p>
      <p className="text-xs font-semibold text-gray-800">{badge.name}</p>
      <p className="text-[10px] text-gray-500 mt-0.5">{badge.description}</p>
      {earned && badge.earned_at && (
        <p className="text-[10px] text-gray-400 mt-1">
          {new Date(badge.earned_at).toLocaleDateString()}
        </p>
      )}
    </div>
  );
}
