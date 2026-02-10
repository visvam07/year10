import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import type { GamificationProfile } from "../../types";

export function XPBar() {
  const { data } = useQuery({
    queryKey: ["gamification-profile"],
    queryFn: () => api.get<GamificationProfile>("/gamification/profile"),
  });

  if (!data) return null;

  const progressPct =
    data.xp_for_next_level > data.xp_for_current_level
      ? ((data.xp_progress) /
          (data.xp_for_next_level - data.xp_for_current_level)) *
        100
      : 0;

  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-1.5">
        <span className="text-xs font-bold bg-primary text-white rounded-full w-7 h-7 flex items-center justify-center">
          {data.level}
        </span>
        <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all duration-500"
            style={{ width: `${Math.min(progressPct, 100)}%` }}
          />
        </div>
        <span className="text-xs text-gray-500 font-medium">
          {data.total_xp} XP
        </span>
      </div>
      {data.current_streak > 0 && (
        <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full font-medium">
          {data.current_streak} day streak
        </span>
      )}
    </div>
  );
}
