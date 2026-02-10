export interface User {
  id: string;
  username: string;
  display_name: string;
  role: "admin" | "student";
  tier: "foundation" | "higher";
  is_active: boolean;
  total_xp: number;
  level: number;
  avatar_url: string | null;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface Domain {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  sort_order: number;
  topics: Topic[];
}

export interface Topic {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  tier: "foundation" | "higher" | "both";
  sort_order: number;
  icon: string | null;
  subtopics: Subtopic[];
}

export interface Subtopic {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  tier: "foundation" | "higher" | "both";
  sort_order: number;
}

export interface QuestionOut {
  question_number: number;
  rendered_prompt: string;
  question_type: "mcq" | "numeric" | "expression";
  difficulty: number;
  options: { id: string; text: string }[] | null;
}

export interface QuizStartResponse {
  session_id: string;
  questions: QuestionOut[];
  topic_name: string | null;
}

export interface AnswerResponse {
  is_correct: boolean;
  correct_answer: string;
  xp_earned: number;
  solution: string | null;
  streak_count: number;
  streak_bonus: number;
}

export interface QuizCompleteResponse {
  score: number;
  total: number;
  percentage: number;
  xp_earned: number;
  new_level: number | null;
  level_up: boolean;
  badges_earned: { name: string; icon: string }[];
  streak_update: { current: number; best: number } | null;
}

export interface GamificationProfile {
  total_xp: number;
  level: number;
  level_title: string;
  xp_for_current_level: number;
  xp_for_next_level: number;
  xp_progress: number;
  current_streak: number;
  best_streak: number;
}

export interface Badge {
  id: string;
  code: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  xp_reward: number;
  earned: boolean;
  earned_at: string | null;
}

export interface LeaderboardEntry {
  rank: number;
  user_id: string;
  display_name: string;
  total_xp: number;
  level: number;
  avatar_url: string | null;
}

export interface LeaderboardResponse {
  period: string;
  entries: LeaderboardEntry[];
  user_rank: number | null;
  user_entry: LeaderboardEntry | null;
}
