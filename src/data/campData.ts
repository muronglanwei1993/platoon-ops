import type {
  DailyCheckin,
  ScheduleType,
  SquadReflection,
  TacticalEvent,
} from '../types';
import {
  DECLARATION_INTRO,
  DECLARATION_LINES,
  INITIAL_MEMBERS,
  INITIAL_MONTHLY_PLANS,
  INITIAL_SCHEDULE_DAYS,
  SQUAD_INFO,
  type DeclarationLine,
} from '../config/squad.config';

export {
  DECLARATION_INTRO,
  DECLARATION_LINES,
  INITIAL_MEMBERS,
  INITIAL_MONTHLY_PLANS,
  INITIAL_SCHEDULE_DAYS as INITIAL_JANUARY_SCHEDULE,
  SQUAD_INFO,
  type DeclarationLine,
};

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
  INITIAL_MEMBERS.forEach((m, idx) => {
    dates.forEach((d, dIdx) => {
      const done = idx < 4 || dIdx === 0;
      rows.push({
        id: `${m.id}_${d}`,
        member_id: m.id,
        date_key: d,
        attended: done,
        input_done: done,
        homework_done: idx < 3,
        feedback_done: dIdx === 0 && done,
        declaration_done: done,
        journal_note:
          dIdx === 1 && idx === 0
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
  const monitor = INITIAL_MEMBERS[0];
  const deputy = INITIAL_MEMBERS[1] || monitor;
  const member = INITIAL_MEMBERS[2] || monitor;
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
  const monitor = INITIAL_MEMBERS[0];
  return [
    {
      id: 'evt_demo_1',
      member_id: monitor.id,
      date_key: '2027-01-04',
      rule_label: '优秀作业',
      points: 2,
      scope: 'personal',
      note: '示例战术分记录',
      created_by: SQUAD_INFO.instructor,
      created_at: new Date().toISOString(),
    },
  ];
}
