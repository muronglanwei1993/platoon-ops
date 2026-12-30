export type MemberRole = 'instructor' | 'monitor' | 'deputy' | 'member';

export interface SquadDef {
  id: string; // 's1'..'s7'
  number: number; // 1..7
  nickname: string; // 花名，如 '同行者联盟'
  label: string; // 正式展示名：'同行者联盟（1班）'
  shortLabel: string; // 紧凑名：'1班 · 同行者联盟'
  color: string;
}

export interface SquadMember {
  id: string;
  name: string;
  role: MemberRole;
  role_label: string;
  squad_id: string; // 'platoon' for instructor, 's1'..'s7' for classes
  pin: string;
  avatar_color: string;
  avatar_url?: string;
  sort_order: number;
  /** 常态化 24h 延交备案（固定晚班/时差等长期无法参训人员） */
  standing_exempt?: boolean;
  exempt_note?: string;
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

export type ExemptMode = 'none' | 'standing' | 'temp';

/**
 * 5 态出勤状态：
 * - ontime: 准点完成（绿）
 * - standing_done: 固定延交（蓝，24h备案成员在窗口内补交）
 * - temp_done: 临时延交（黄，临时报备并在24h内补交）
 * - pending_24h: 待补交（虚线黄，处于24h补交窗口内）
 * - absent: 缺勤（红，无备案未交或超24h逾期）
 */
export type AttendanceState = 'ontime' | 'standing_done' | 'temp_done' | 'pending_24h' | 'absent';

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
  exempt_mode?: ExemptMode;
  exempt_reason?: string;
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

export type NoticeKind = 'announcement' | 'rule';

export interface PlatoonNotice {
  id: string;
  kind: NoticeKind; // 'announcement' = 教官通知, 'rule' = 排规/交作业规则
  title: string;
  content: string;
  pinned: boolean;
  target_squad: string; // 'all' | 's1'..'s7'
  ack_member_ids: string[];
  created_by: string;
  created_at: string;
  updated_at: string;
}

export type ReviewGrade = 'excellent' | 'good' | 'improve';

export interface HomeworkReview {
  id: string; // `${member_id}_${date_key}`
  member_id: string;
  squad_id: string;
  date_key: string;
  grade: ReviewGrade;
  comment: string;
  points_awarded: number;
  reviewer_name: string;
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
