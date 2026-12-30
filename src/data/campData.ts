import type {
  AttendanceState,
  DailyCheckin,
  ScheduleType,
  SquadMember,
  SquadReflection,
  TacticalEvent,
} from '../types';
import {
  DECLARATION_INTRO,
  DECLARATION_LINES,
  getSquadDef,
  getSquadLabel,
  INITIAL_HOMEWORK_REVIEWS,
  INITIAL_MEMBERS,
  INITIAL_MONTHLY_PLANS,
  INITIAL_NOTICES,
  INITIAL_SCHEDULE_DAYS,
  PLATOON_SQUADS,
  SQUAD_INFO,
  type DeclarationLine,
} from '../config/squad.config';

export {
  DECLARATION_INTRO,
  DECLARATION_LINES,
  getSquadDef,
  getSquadLabel,
  INITIAL_HOMEWORK_REVIEWS,
  INITIAL_MEMBERS,
  INITIAL_MONTHLY_PLANS,
  INITIAL_NOTICES,
  INITIAL_SCHEDULE_DAYS as INITIAL_JANUARY_SCHEDULE,
  PLATOON_SQUADS,
  SQUAD_INFO,
  type DeclarationLine,
};

export const ATTENDANCE_META: Record<
  AttendanceState,
  { label: string; short: string; color: string; bg: string; border: string; countsAsNormal: boolean }
> = {
  ontime: {
    label: '准点完成',
    short: '准点',
    color: '#22C55E',
    bg: 'rgba(34,197,94,0.16)',
    border: 'rgba(34,197,94,0.45)',
    countsAsNormal: true,
  },
  standing_done: {
    label: '固定延交',
    short: '固延',
    color: '#38BDF8',
    bg: 'rgba(56,189,248,0.16)',
    border: 'rgba(56,189,248,0.45)',
    countsAsNormal: true,
  },
  temp_done: {
    label: '临时延交',
    short: '临延',
    color: '#F59E0B',
    bg: 'rgba(245,158,11,0.16)',
    border: 'rgba(245,158,11,0.45)',
    countsAsNormal: true,
  },
  pending_24h: {
    label: '待补交',
    short: '待补',
    color: '#FBBF24',
    bg: 'rgba(251,191,36,0.10)',
    border: 'rgba(251,191,36,0.55)',
    countsAsNormal: false,
  },
  absent: {
    label: '缺勤',
    short: '缺勤',
    color: '#EF4444',
    bg: 'rgba(239,68,68,0.16)',
    border: 'rgba(239,68,68,0.45)',
    countsAsNormal: false,
  },
};

/**
 * 统一解析某成员在指定日期的 5 态出勤状态（含 24h 延交窗口自动判定：次日 20:00 截单）
 */
export function resolveAttendanceState(
  member: Pick<SquadMember, 'standing_exempt'>,
  ck: Pick<DailyCheckin, 'attended' | 'homework_done' | 'exempt_mode'>,
  dateKey: string,
  nowDate: Date = new Date()
): AttendanceState {
  const mode = ck.exempt_mode && ck.exempt_mode !== 'none'
    ? ck.exempt_mode
    : member.standing_exempt
    ? 'standing'
    : 'none';

  // 已完成作业/出勤
  if (ck.homework_done || ck.attended) {
    if (mode === 'temp') return 'temp_done';
    if (mode === 'standing') return 'standing_done';
    return 'ontime';
  }

  // 未完成时，若有固定备案或临时延交申请，检查是否仍在 +24h 宽限窗口内（次日 20:00 前）
  if (mode === 'standing' || mode === 'temp') {
    const parts = dateKey.split('-').map(Number);
    if (parts.length === 3 && !parts.some(Number.isNaN)) {
      const deadline = new Date(parts[0], parts[1] - 1, parts[2] + 1, 20, 0, 0);
      if (nowDate <= deadline) {
        return 'pending_24h';
      }
    }
  }

  return 'absent';
}

export const SCHEDULE_TYPE_META: Record<
  ScheduleType,
  { color: string; bgDark: string; bgLight: string; border: string }
> = {
  阅读: { color: '#4ADE80', bgDark: 'rgba(74,222,128,0.14)', bgLight: 'rgba(22,163,74,0.11)', border: 'rgba(74,222,128,0.38)' },
  直播: { color: '#60A5FA', bgDark: 'rgba(96,165,250,0.15)', bgLight: 'rgba(37,99,235,0.10)', border: 'rgba(96,165,250,0.40)' },
  写作: { color: '#FBBF24', bgDark: 'rgba(251,191,36,0.15)', bgLight: 'rgba(217,119,6,0.11)', border: 'rgba(251,191,36,0.42)' },
  表达: { color: '#F87171', bgDark: 'rgba(248,113,113,0.15)', bgLight: 'rgba(220,38,38,0.10)', border: 'rgba(248,113,113,0.40)' },
  模型: { color: '#C084FC', bgDark: 'rgba(192,132,252,0.15)', bgLight: 'rgba(147,51,234,0.10)', border: 'rgba(192,132,252,0.40)' },
  录制: { color: '#2DD4BF', bgDark: 'rgba(45,212,191,0.15)', bgLight: 'rgba(13,148,136,0.10)', border: 'rgba(45,212,191,0.40)' },
  假期: { color: '#94A3B8', bgDark: 'rgba(148,163,184,0.14)', bgLight: 'rgba(100,116,139,0.11)', border: 'rgba(148,163,184,0.35)' },
  休整: { color: '#D8AE52', bgDark: 'rgba(216,174,82,0.15)', bgLight: 'rgba(180,126,28,0.12)', border: 'rgba(216,174,82,0.40)' },
};

export const YEAR_MONTHS = [
  { key: '2027-01', short: '1月', en: 'JANUARY' },
  { key: '2027-02', short: '2月', en: 'FEBRUARY' },
  { key: '2027-03', short: '3月', en: 'MARCH' },
  { key: '2027-04', short: '4月', en: 'APRIL' },
  { key: '2027-05', short: '5月', en: 'MAY' },
  { key: '2027-06', short: '6月', en: 'JUNE' },
  { key: '2027-07', short: '7月', en: 'JULY' },
  { key: '2027-08', short: '8月', en: 'AUGUST' },
  { key: '2027-09', short: '9月', en: 'SEPTEMBER' },
  { key: '2027-10', short: '10月', en: 'OCTOBER' },
  { key: '2027-11', short: '11月', en: 'NOVEMBER' },
  { key: '2027-12', short: '12月', en: 'DECEMBER' },
];

export const TACTICAL_PRESETS: Array<{
  label: string;
  points: number;
  scope: 'personal' | 'cadre' | 'class';
  category: string;
}> = [
  { label: '周PK第一名', points: 10, scope: 'personal', category: '加分' },
  { label: '周PK第二名', points: 8, scope: 'personal', category: '加分' },
  { label: '周PK第三名', points: 6, scope: 'personal', category: '加分' },
  { label: '月PK第一名', points: 20, scope: 'personal', category: '加分' },
  { label: '月PK第二名', points: 16, scope: 'personal', category: '加分' },
  { label: '月PK第三名', points: 12, scope: 'personal', category: '加分' },
  { label: '优秀作业', points: 2, scope: 'personal', category: '加分' },
  { label: '优秀大课作业', points: 5, scope: 'personal', category: '加分' },
  { label: '月出勤>20天', points: 5, scope: 'personal', category: '加分' },
  { label: '参加线下活动', points: 5, scope: 'personal', category: '加分' },
  { label: '组织举办线下活动（班委）', points: 10, scope: 'cadre', category: '班委' },
  { label: '班长缺席班副补位', points: 2, scope: 'cadre', category: '班委' },
  { label: '当日未出勤', points: -1, scope: 'personal', category: '扣分' },
  { label: '作业敷衍不合格', points: -1, scope: 'personal', category: '扣分' },
  { label: '当日未递交作业', points: -2, scope: 'personal', category: '扣分' },
  { label: '月出勤<15天', points: -5, scope: 'personal', category: '扣分' },
  { label: '大课作业未提交（高压红线）', points: -10, scope: 'personal', category: '扣分' },
  { label: '情绪失控起冲突（高压红线）', points: -10, scope: 'personal', category: '扣分' },
];

// 本地离线体验模式的示例打卡数据（接入 Supabase 云端后会以云端真实数据为准）
export function buildInitialDemoCheckins(): DailyCheckin[] {
  const rows: DailyCheckin[] = [];
  const dates = ['2027-01-04', '2027-01-05'];
  const trainees = INITIAL_MEMBERS.filter((m) => m.role !== 'instructor');
  trainees.forEach((m, idx) => {
    dates.forEach((d, dIdx) => {
      const done = idx % 3 !== 2 || dIdx === 0;
      rows.push({
        id: `${m.id}_${d}`,
        member_id: m.id,
        date_key: d,
        attended: done,
        input_done: done,
        homework_done: idx % 2 === 0 || dIdx === 0,
        feedback_done: dIdx === 0 && done,
        declaration_done: done,
        journal_note:
          dIdx === 1 && idx < 3
            ? '示例打卡复盘：已完成今日 25 分钟番茄钟刻意练习，先跑通再打磨！'
            : '',
        focus_minutes: done ? 25 : 0,
        updated_at: new Date().toISOString(),
      });
    });
  });
  return rows;
}

export function buildInitialDemoReflections(): SquadReflection[] {
  const monitor = INITIAL_MEMBERS.find((m) => m.role === 'monitor') || INITIAL_MEMBERS[0];
  const deputy = INITIAL_MEMBERS.find((m) => m.role === 'deputy') || monitor;
  const member = INITIAL_MEMBERS.find((m) => m.role === 'member') || monitor;
  return [
    {
      id: 'ref_demo_1',
      member_id: monitor.id,
      date_key: '2027-01-04',
      category: 'reflection',
      title: '开营第一周心法：先跑通，再打磨',
      content: '建议大家把出勤放在第一位，哪怕再忙也先交一版最小可用作业保住不断链，遇到卡点直接发到这里，全班一起拆！',
      status: 'resolved',
      likes: 3,
      replies: [
        {
          id: 'rep_demo_1',
          member_id: deputy.id,
          member_name: deputy.name,
          content: '收到！副班长随时在线补位，一起拿下大结果。',
          created_at: new Date().toISOString(),
        },
      ],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: 'ref_demo_2',
      member_id: member.id,
      date_key: '2027-01-05',
      category: 'blocker',
      title: '（示例卡点）面对镜头录 3 分钟演讲容易忘词',
      content: '平时默读很顺，一开录像就容易卡壳，大家一般用什么方法练习脱稿表达？',
      status: 'open',
      likes: 2,
      replies: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  ];
}

export function buildInitialDemoEvents(): TacticalEvent[] {
  const firstMember = INITIAL_MEMBERS.find((m) => m.role === 'member') || INITIAL_MEMBERS[0];
  return [
    {
      id: 'evt_demo_1',
      member_id: firstMember.id,
      date_key: '2027-01-05',
      rule_label: '优秀作业',
      points: 2,
      scope: 'personal',
      note: '团子教官点评评优',
      created_by: SQUAD_INFO.instructor,
      created_at: new Date().toISOString(),
    },
  ];
}
