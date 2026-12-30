export type MemberRole = 'monitor' | 'deputy' | 'member';

export interface SquadMember {
  id: string;
  name: string;
  role: MemberRole;
  role_label: string;
  pin: string;
  avatar_color: string;
  avatar_url?: string;
  sort_order: number;
}

export type ScheduleType =
  | '阅读'
  | '直播'
  | '写作'
  | '表达'
  | '模型'
  | '录制'
  | '假期'
  | '休整';

export interface WeekPhase {
  code: string;
  name: string;
  range: string;
  desc: string;
}

export interface MonthlyPlan {
  month_key: string; // '2027-01'..'2027-12'
  title: string;
  subtitle: string;
  objective_title: string;
  objective_tags: string;
  weeks: WeekPhase[];
}

export interface ScheduleDay {
  date_key: string; // '2026-12-28'..'2027-12-31'
  month_key: string; // '2027-01'
  week_code: string; // 'W00'..'W04'
  weekday: string; // '周一'..'周日'
  type: ScheduleType;
  title: string;
  topic: string;
  detail: string;
  time_range: string;
  homework: string;
  reviewer: string;
  special_tag: string;
  is_big_class: boolean;
}

export interface DailyCheckin {
  id: string; // `${member_id}_${date_key}`
  member_id: string;
  date_key: string;
  attended: boolean;
  input_done: boolean;
  homework_done: boolean;
  feedback_done: boolean;
  declaration_done: boolean;
  journal_note: string;
  focus_minutes: number;
  updated_at: string;
}

export type FocusMode = 'pomodoro' | 'deep' | 'speech' | 'custom';

export interface FocusSession {
  id: string;
  member_id: string;
  date_key: string;
  mode: FocusMode;
  task_title: string;
  minutes: number;
  completed_at: string;
}

export interface TacticalEvent {
  id: string;
  member_id: string;
  date_key: string;
  rule_label: string;
  points: number;
  scope: 'personal' | 'cadre' | 'class';
  note: string;
  created_by: string;
  created_at: string;
}

export type ReflectionCategory = 'reflection' | 'blocker' | 'breakthrough';

export interface ReflectionReply {
  id: string;
  member_id: string;
  member_name: string;
  content: string;
  created_at: string;
}

export interface SquadReflection {
  id: string;
  member_id: string;
  date_key: string;
  category: ReflectionCategory;
  title: string;
  content: string;
  status: 'open' | 'resolved';
  likes: number;
  replies: ReflectionReply[];
  created_at: string;
  updated_at: string;
}

export type AppTab =
  | 'today'
  | 'calendar'
  | 'pomodoro'
  | 'declaration'
  | 'reflections'
  | 'stats'
  | 'monitor';

export type ThemeMode = 'dark' | 'light';

export type SkinId =
  | 'obsidian'
  | 'editorial'
  | 'cyberops'
  | 'bento'
  | 'guofeng'
  | 'sapphire'
  | 'espresso'
  | 'swiss';

export interface CloudConfig {
  url: string;
  anonKey: string;
}
