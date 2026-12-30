import type { MonthlyPlan, ScheduleDay, SquadMember } from '../types';

/**
 * ============================================================================
 * 班级唯一核心配置文件（其他班级 Fork 后只需修改此文件 + 替换 public/logo.svg）
 * ============================================================================
 */
export const SQUAD_INFO = {
  campName: '特种兵训练营',
  unit: '示例连 · 示例排 · 示例班',
  className: '先锋小队',
  fullName: '行动拿下大结果',
  instructor: '排教官',
  commander: '主讲导师',
  chiefCommander: '总督导',
  /** 生成随机个人登录 KEY 时的前缀，例如 CAMP-7K4M9Q（建议改为你班简称大写字母） */
  keyPrefix: 'CAMP',
  /** 本地存储命名空间前缀（多个班部署在同一域名子路径时防止缓存冲突） */
  storagePrefix: 'sf_camp',
  /** 班标图片路径（默认使用 public/logo.svg，可替换为 public/logo.png） */
  logoPath: '/logo.svg',
};

/**
 * 本地离线体验模式的默认示例成员（真实线上数据由 Supabase 云端接管）
 * 正式部署请使用 `node scripts/generate-keys.mjs` 生成全班真实名单与随机 KEY，
 * 并粘贴到 Supabase SQL Editor 执行初始化。
 */
export const INITIAL_MEMBERS: SquadMember[] = [
  { id: 'm_monitor', name: '班长（示例）', role: 'monitor', role_label: '班长', pin: 'CAMP-DEMO01', avatar_color: '#E5B44A', sort_order: 1 },
  { id: 'm_deputy', name: '副班长（示例）', role: 'deputy', role_label: '副班长', pin: 'CAMP-DEMO02', avatar_color: '#D89648', sort_order: 2 },
  { id: 'm_01', name: '战友一号', role: 'member', role_label: '特种兵', pin: 'CAMP-DEMO03', avatar_color: '#58D189', sort_order: 3 },
  { id: 'm_02', name: '战友二号', role: 'member', role_label: '特种兵', pin: 'CAMP-DEMO04', avatar_color: '#67B8DE', sort_order: 4 },
  { id: 'm_03', name: '战友三号', role: 'member', role_label: '特种兵', pin: 'CAMP-DEMO05', avatar_color: '#E3886B', sort_order: 5 },
  { id: 'm_04', name: '战友四号', role: 'member', role_label: '特种兵', pin: 'CAMP-DEMO06', avatar_color: '#A78BFA', sort_order: 6 },
];

/**
 * 示例月度计划（正式使用时，班长可直接在网页端「作战月历 → 更新月度日程」一键导入官方 JSON）
 */
export const INITIAL_MONTHLY_PLANS: MonthlyPlan[] = [
  {
    month_key: '2027-01',
    title: '一月',
    subtitle: '示例月度作战计划：班长可在右上角「更新月度日程」一键粘贴 JSON 导入本班真实日程，全班云端秒级同步。',
    objective_title: '适应性训练（示例）',
    objective_tags: '建立节奏 | 培养习惯 | 跑通 > 质量 | 出勤 > 进度',
    weeks: [
      { code: 'W01', name: '启动', range: '01.04 - 01.10', desc: '建立每日打卡节律 · 跑通 SOP 闭环' },
      { code: 'W02', name: '深入', range: '01.11 - 01.17', desc: '在「更新月度日程」中自由导入后续周次' },
    ],
  },
];

/**
 * 示例 7 天日程（涵盖全部任务类型，供开箱体验与 JSON 导入格式参考）
 */
export const INITIAL_SCHEDULE_DAYS: ScheduleDay[] = [
  { date_key: '2027-01-04', month_key: '2027-01', week_code: 'W01', weekday: '周一', type: '休整', title: '小队破冰启动', topic: '自我介绍与目标立项', detail: '熟悉全班战友与作战台使用方式，写下本月核心目标', time_range: '20:00 - 21:00', homework: '特种兵日记', reviewer: '班长点评', special_tag: 'OPEN DAY', is_big_class: false },
  { date_key: '2027-01-05', month_key: '2027-01', week_code: 'W01', weekday: '周二', type: '直播', title: '主讲直播课', topic: '刻意练习与方法论', detail: '学习核心模型：正确模型 × 极致重复 × 及时反馈', time_range: '20:00 - 22:00', homework: '特种兵日记', reviewer: '教官点评', special_tag: '', is_big_class: false },
  { date_key: '2027-01-06', month_key: '2027-01', week_code: 'W01', weekday: '周三', type: '阅读', title: '把书读薄', topic: '本月精选共读书籍', detail: '提炼本周核心议题与 1 条可直接落地的行动点', time_range: '20:00 - 21:00', homework: '读书笔记', reviewer: '教官点评', special_tag: '', is_big_class: false },
  { date_key: '2027-01-07', month_key: '2027-01', week_code: 'W01', weekday: '周四', type: '模型', title: '思维模型训练', topic: '结构化拆解实战', detail: '结合自身真实场景套用当周思维模型输出分析', time_range: '20:00 - 21:00', homework: '模型作业', reviewer: '教官点评', special_tag: '', is_big_class: false },
  { date_key: '2027-01-08', month_key: '2027-01', week_code: 'W01', weekday: '周五', type: '表达', title: '表达训练', topic: '3 分钟结构化主题演讲', detail: '聚焦逻辑、语速、重音与眼神交流，面对镜头输出', time_range: '20:00 - 21:00', homework: '脱稿背诵 / 录屏', reviewer: '班长点评', special_tag: '', is_big_class: false },
  { date_key: '2027-01-09', month_key: '2027-01', week_code: 'W01', weekday: '周六', type: '写作', title: '月度大课作业（示例）', topic: '年度行动规划与复盘', detail: '基于当月所学模型输出深度长文交付（标记为大课高压日示例）', time_range: '20:00 - 21:00', homework: '大课作业', reviewer: '教官点评', special_tag: '大课红线 -10', is_big_class: true },
  { date_key: '2027-01-10', month_key: '2027-01', week_code: 'W01', weekday: '周日', type: '直播', title: '周度直播 PK', topic: '主题演讲与复盘', detail: '班级推选代表参加排内/全营 PK，全班互相点赞复盘', time_range: '20:00 - 22:00', homework: '特种兵日记', reviewer: '教官点评', special_tag: 'WEEK PK', is_big_class: false },
];

export const DECLARATION_INTRO = {
  title: '自证预言 · 晨读与背诵模块（示例模板）',
  en: 'Self-fulfilling prophecy',
  summary: '人会不自觉地按自己深信的信念去行动，最终让信念变成现实。',
  core: '你相信什么，就能成就什么！',
  note: '请在本文件 src/config/squad.config.ts 的 DECLARATION_LINES 中替换为你所在训练营或班级的正式宣言文本。',
};

export interface DeclarationLine {
  id: number;
  text: string;
  blanks: string[];
  emphasis?: boolean;
}

/**
 * 示例宣言文本（已剥离营内内部文案，各班可在此处自由替换为自己的班训或宣言）
 */
export const DECLARATION_LINES: DeclarationLine[] = [
  { id: 1, text: '从今天起，我决定重新掌控自己的注意力与时间节奏。', blanks: ['注意力', '时间节奏'] },
  { id: 2, text: '把复杂的事情简单做，把简单的事情重复做，把重复的事情用心做。', blanks: ['简单做', '重复做', '用心做'], emphasis: true },
  { id: 3, text: '先跑通，再打磨；出勤大于进度，完成大于完美。', blanks: ['先跑通', '完成大于完美'] },
  { id: 4, text: '面对卡点不逃避，主动复盘、主动求助、主动给战友正向反馈。', blanks: ['主动复盘', '正向反馈'] },
  { id: 5, text: '用一年的刻意练习，换取看得见的真实复利与底气。', blanks: ['刻意练习', '真实复利'], emphasis: true },
  { id: 6, text: '全班携手，一个都不掉队，用行动拿下大结果！', blanks: ['一个都不掉队', '行动拿下大结果'], emphasis: true },
];
