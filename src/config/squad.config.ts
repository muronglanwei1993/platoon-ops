import type {
  HomeworkReview,
  MonthlyPlan,
  PlatoonNotice,
  ScheduleDay,
  SquadDef,
  SquadMember,
} from '../types';

/**
 * ============================================================================
 * 1连5排 · 特种兵作战工作台核心配置（排级 7 班协同版）
 * ============================================================================
 */
export const SQUAD_INFO = {
  campName: '特种兵训练营',
  unit: '1连5排',
  className: '一连五排作战台',
  fullName: '用一年艰苦训练，换十年勇往无前',
  instructor: '团子',
  commander: '主讲导师',
  chiefCommander: '总督导',
  /** 生成随机个人登录 KEY 时的前缀 */
  keyPrefix: '1L5P',
  /** 本地存储命名空间前缀 */
  storagePrefix: 'platoon_1_5_ops',
  /** 班标图片路径 */
  logoPath: '/logo.png',
};

/**
 * 1连5排 下辖 7 个班（花名为正式名称，阿拉伯数字 1~7班 写在括号里）
 */
export const PLATOON_SQUADS: SquadDef[] = [
  { id: 's1', number: 1, nickname: '同行者联盟', label: '同行者联盟（1班）', shortLabel: '同行者联盟(1)', color: '#E5B44A' },
  { id: 's2', number: 2, nickname: '125向前进', label: '125向前进（2班）', shortLabel: '125向前进(2)', color: '#58D189' },
  { id: 's3', number: 3, nickname: '满级人类研究所', label: '满级人类研究所（3班）', shortLabel: '满级人类研究所(3)', color: '#67B8DE' },
  { id: 's4', number: 4, nickname: '前程肆锦', label: '前程肆锦（4班）', shortLabel: '前程肆锦(4)', color: '#F472B6' },
  { id: 's5', number: 5, nickname: '东北虎班', label: '东北虎班（5班）', shortLabel: '东北虎班(5)', color: '#FB923C' },
  { id: 's6', number: 6, nickname: '一陆同行', label: '一陆同行（6班）', shortLabel: '一陆同行(6)', color: '#A78BFA' },
  { id: 's7', number: 7, nickname: '北斗七行', label: '北斗七行（7班）', shortLabel: '北斗七行(7)', color: '#2DD4BF' },
];

export function getSquadDef(squadId?: string | null): SquadDef | undefined {
  if (!squadId) return undefined;
  return PLATOON_SQUADS.find((s) => s.id === squadId);
}

export function getSquadLabel(squadId?: string | null): string {
  if (!squadId || squadId === 'all' || squadId === 'platoon') return `${SQUAD_INFO.unit}（全排7班）`;
  return getSquadDef(squadId)?.label || squadId;
}

/**
 * 本地离线体验模式的默认示例成员（覆盖教官团子 + 7个班示例班委与战友）
 * 正式部署请使用 `node scripts/generate-keys.mjs` 生成全排真实名单与随机 KEY，
 * 并粘贴到 Supabase SQL Editor 执行初始化。
 */
export const INITIAL_MEMBERS: SquadMember[] = [
  { id: 'm_instructor', name: '团子', role: 'instructor', role_label: '排教官', squad_id: 'platoon', pin: '1L5P-BOSS01', avatar_color: '#E5B44A', sort_order: 0 },
  { id: 's1_monitor', name: '北京-夏白', role: 'monitor', role_label: '班长', squad_id: 's1', pin: '1L5P-S1M01', avatar_color: '#E5B44A', sort_order: 101 },
  { id: 's1_deputy', name: '北京-旭', role: 'deputy', role_label: '副班长', squad_id: 's1', pin: '1L5P-S1D01', avatar_color: '#D89648', sort_order: 102 },
  { id: 's1_m01', name: '北京-左姑娘', role: 'member', role_label: '特种兵', squad_id: 's1', pin: '1L5P-S1U01', avatar_color: '#58D189', sort_order: 103 },
  { id: 's1_m02', name: '北京-传停', role: 'member', role_label: '特种兵', squad_id: 's1', pin: '1L5P-S1U02', avatar_color: '#67B8DE', sort_order: 104 },
  { id: 's1_m03', name: '北京-小诺', role: 'member', role_label: '特种兵', squad_id: 's1', pin: '1L5P-S1U03', avatar_color: '#E3886B', sort_order: 105 },
  { id: 's1_m04', name: '北京-追风', role: 'member', role_label: '特种兵', squad_id: 's1', pin: '1L5P-S1U04', avatar_color: '#A78BFA', sort_order: 106 },
  { id: 's1_m05', name: '北京-小耿', role: 'member', role_label: '特种兵', squad_id: 's1', pin: '1L5P-S1U05', avatar_color: '#4FD1C5', sort_order: 107 },
  { id: 's1_m06', name: '北京-若离', role: 'member', role_label: '特种兵', squad_id: 's1', pin: '1L5P-S1U06', avatar_color: '#F6AD55', sort_order: 108 },
  { id: 's1_m07', name: '北京-Johnny', role: 'member', role_label: '特种兵', squad_id: 's1', pin: '1L5P-S1U07', avatar_color: '#F472B6', sort_order: 109 },
  { id: 's1_m08', name: '秦皇岛-马...(-＿-＿)ノ', role: 'member', role_label: '特种兵', squad_id: 's1', pin: '1L5P-S1U08', avatar_color: '#9AE6B4', sort_order: 110 },
  { id: 's2_monitor', name: '北京-三声', role: 'monitor', role_label: '班长', squad_id: 's2', pin: '1L5P-S2M01', avatar_color: '#D89648', sort_order: 201 },
  { id: 's2_deputy', name: '北京-果果', role: 'deputy', role_label: '副班长', squad_id: 's2', pin: '1L5P-S2D01', avatar_color: '#58D189', sort_order: 202 },
  { id: 's2_m01', name: '天津-明峻', role: 'member', role_label: '特种兵', squad_id: 's2', pin: '1L5P-S2U01', avatar_color: '#67B8DE', sort_order: 203 },
  { id: 's2_m02', name: '天津-莫洛翼', role: 'member', role_label: '特种兵', squad_id: 's2', pin: '1L5P-S2U02', avatar_color: '#E3886B', sort_order: 204 },
  { id: 's2_m03', name: '天津-乐乐', role: 'member', role_label: '特种兵', squad_id: 's2', pin: '1L5P-S2U03', avatar_color: '#A78BFA', sort_order: 205 },
  { id: 's2_m04', name: '天津-小虾米', role: 'member', role_label: '特种兵', squad_id: 's2', pin: '1L5P-S2U04', avatar_color: '#4FD1C5', sort_order: 206 },
  { id: 's2_m05', name: '天津-吃药', role: 'member', role_label: '特种兵', squad_id: 's2', pin: '1L5P-S2U05', avatar_color: '#F6AD55', sort_order: 207 },
  { id: 's2_m06', name: '天津-天下第二', role: 'member', role_label: '特种兵', squad_id: 's2', pin: '1L5P-S2U06', avatar_color: '#F472B6', sort_order: 208 },
  { id: 's2_m07', name: '北京-可心', role: 'member', role_label: '特种兵', squad_id: 's2', pin: '1L5P-S2U07', avatar_color: '#9AE6B4', sort_order: 209 },
  { id: 's2_m08', name: '北京-楠楠', role: 'member', role_label: '特种兵', squad_id: 's2', pin: '1L5P-S2U08', avatar_color: '#F59E0B', sort_order: 210 },
  { id: 's2_m09', name: '唐山-Stephen', role: 'member', role_label: '特种兵', squad_id: 's2', pin: '1L5P-S2U09', avatar_color: '#E5B44A', sort_order: 211 },
  { id: 's3_monitor', name: '西安-OK', role: 'monitor', role_label: '班长', squad_id: 's3', pin: '1L5P-S3M01', avatar_color: '#58D189', sort_order: 301 },
  { id: 's3_deputy', name: '西安-MiNg', role: 'deputy', role_label: '副班长', squad_id: 's3', pin: '1L5P-S3D01', avatar_color: '#67B8DE', sort_order: 302 },
  { id: 's3_m01', name: '西安-时光机', role: 'member', role_label: '特种兵', squad_id: 's3', pin: '1L5P-S3U01', avatar_color: '#E3886B', sort_order: 303 },
  { id: 's3_m02', name: '西安-木子', role: 'member', role_label: '特种兵', squad_id: 's3', pin: '1L5P-S3U02', avatar_color: '#A78BFA', sort_order: 304 },
  { id: 's3_m03', name: '西安-桃浦兔', role: 'member', role_label: '特种兵', squad_id: 's3', pin: '1L5P-S3U03', avatar_color: '#4FD1C5', sort_order: 305 },
  { id: 's3_m04', name: '西安-小苗', role: 'member', role_label: '特种兵', squad_id: 's3', pin: '1L5P-S3U04', avatar_color: '#F6AD55', sort_order: 306 },
  { id: 's3_m05', name: '西安-花生老板', role: 'member', role_label: '特种兵', squad_id: 's3', pin: '1L5P-S3U05', avatar_color: '#F472B6', sort_order: 307 },
  { id: 's3_m06', name: '西安-林轩', role: 'member', role_label: '特种兵', squad_id: 's3', pin: '1L5P-S3U06', avatar_color: '#9AE6B4', sort_order: 308 },
  { id: 's3_m07', name: '西安-国乔', role: 'member', role_label: '特种兵', squad_id: 's3', pin: '1L5P-S3U07', avatar_color: '#F59E0B', sort_order: 309 },
  { id: 's3_m08', name: '西安-满眼星辰', role: 'member', role_label: '特种兵', squad_id: 's3', pin: '1L5P-S3U08', avatar_color: '#E5B44A', sort_order: 310 },
  { id: 's3_m09', name: '陕西-孟金波', role: 'member', role_label: '特种兵', squad_id: 's3', pin: '1L5P-S3U09', avatar_color: '#D89648', sort_order: 311 },
  { id: 's4_monitor', name: '洛阳-K', role: 'monitor', role_label: '班长', squad_id: 's4', pin: '1L5P-S4M01', avatar_color: '#67B8DE', sort_order: 401 },
  { id: 's4_deputy', name: '平顶山-being', role: 'deputy', role_label: '副班长', squad_id: 's4', pin: '1L5P-S4D01', avatar_color: '#E3886B', sort_order: 402 },
  { id: 's4_m01', name: '郑州-燕子', role: 'member', role_label: '特种兵', squad_id: 's4', pin: '1L5P-S4U01', avatar_color: '#A78BFA', sort_order: 403 },
  { id: 's4_m02', name: '郑州-小予', role: 'member', role_label: '特种兵', squad_id: 's4', pin: '1L5P-S4U02', avatar_color: '#4FD1C5', sort_order: 404 },
  { id: 's4_m03', name: '郑州-不是吧啊sir～', role: 'member', role_label: '特种兵', squad_id: 's4', pin: '1L5P-S4U03', avatar_color: '#F6AD55', sort_order: 405 },
  { id: 's4_m04', name: '洛阳-大千', role: 'member', role_label: '特种兵', squad_id: 's4', pin: '1L5P-S4U04', avatar_color: '#F472B6', sort_order: 406 },
  { id: 's4_m05', name: '亳州-可胖可胖啦', role: 'member', role_label: '特种兵', squad_id: 's4', pin: '1L5P-S4U05', avatar_color: '#9AE6B4', sort_order: 407 },
  { id: 's4_m06', name: '亳州-蜻蜓', role: 'member', role_label: '特种兵', squad_id: 's4', pin: '1L5P-S4U06', avatar_color: '#F59E0B', sort_order: 408 },
  { id: 's4_m07', name: '漯河-典庆', role: 'member', role_label: '特种兵', squad_id: 's4', pin: '1L5P-S4U07', avatar_color: '#E5B44A', sort_order: 409 },
  { id: 's4_m08', name: '晋城-派蒙', role: 'member', role_label: '特种兵', squad_id: 's4', pin: '1L5P-S4U08', avatar_color: '#D89648', sort_order: 410 },
  { id: 's5_monitor', name: '大连-小曾', role: 'monitor', role_label: '班长', squad_id: 's5', pin: '1L5P-S5M01', avatar_color: '#E3886B', sort_order: 501 },
  { id: 's5_deputy', name: '吉林-逐光悠梦', role: 'deputy', role_label: '副班长', squad_id: 's5', pin: '1L5P-S5D01', avatar_color: '#A78BFA', sort_order: 502 },
  { id: 's5_m01', name: '大连-雪理', role: 'member', role_label: '特种兵', squad_id: 's5', pin: '1L5P-S5U01', avatar_color: '#4FD1C5', sort_order: 503 },
  { id: 's5_m02', name: '大连-逸轩', role: 'member', role_label: '特种兵', squad_id: 's5', pin: '1L5P-S5U02', avatar_color: '#F6AD55', sort_order: 504 },
  { id: 's5_m03', name: '大连-GOD然', role: 'member', role_label: '特种兵', squad_id: 's5', pin: '1L5P-S5U03', avatar_color: '#F472B6', sort_order: 505 },
  { id: 's5_m04', name: '沈阳-阿图', role: 'member', role_label: '特种兵', squad_id: 's5', pin: '1L5P-S5U04', avatar_color: '#9AE6B4', sort_order: 506 },
  { id: 's5_m05', name: '沈阳-寻灯', role: 'member', role_label: '特种兵', squad_id: 's5', pin: '1L5P-S5U05', avatar_color: '#F59E0B', sort_order: 507 },
  { id: 's5_m06', name: '长春-王二小', role: 'member', role_label: '特种兵', squad_id: 's5', pin: '1L5P-S5U06', avatar_color: '#E5B44A', sort_order: 508 },
  { id: 's5_m07', name: '鞍山-阿辛', role: 'member', role_label: '特种兵', squad_id: 's5', pin: '1L5P-S5U07', avatar_color: '#D89648', sort_order: 509 },
  { id: 's5_m08', name: '辽阳-梓翎', role: 'member', role_label: '特种兵', squad_id: 's5', pin: '1L5P-S5U08', avatar_color: '#58D189', sort_order: 510 },
  { id: 's6_monitor', name: '开封-高源', role: 'monitor', role_label: '班长', squad_id: 's6', pin: '1L5P-S6M01', avatar_color: '#A78BFA', sort_order: 601 },
  { id: 's6_deputy', name: '晋中-心岑', role: 'deputy', role_label: '副班长', squad_id: 's6', pin: '1L5P-S6D01', avatar_color: '#4FD1C5', sort_order: 602 },
  { id: 's6_m01', name: '包头-芃', role: 'member', role_label: '特种兵', squad_id: 's6', pin: '1L5P-S6U01', avatar_color: '#F6AD55', sort_order: 603 },
  { id: 's6_m02', name: '包头-小爪', role: 'member', role_label: '特种兵', squad_id: 's6', pin: '1L5P-S6U02', avatar_color: '#F472B6', sort_order: 604 },
  { id: 's6_m03', name: '邯郸-童熹微', role: 'member', role_label: '特种兵', squad_id: 's6', pin: '1L5P-S6U03', avatar_color: '#9AE6B4', sort_order: 605 },
  { id: 's6_m04', name: '长治-·Q·', role: 'member', role_label: '特种兵', squad_id: 's6', pin: '1L5P-S6U04', avatar_color: '#F59E0B', sort_order: 606 },
  { id: 's6_m05', name: '邢台-星期六', role: 'member', role_label: '特种兵', squad_id: 's6', pin: '1L5P-S6U05', avatar_color: '#E5B44A', sort_order: 607 },
  { id: 's6_m06', name: '石家庄-小梁', role: 'member', role_label: '特种兵', squad_id: 's6', pin: '1L5P-S6U06', avatar_color: '#D89648', sort_order: 608 },
  { id: 's6_m07', name: '河北-小叶', role: 'member', role_label: '特种兵', squad_id: 's6', pin: '1L5P-S6U07', avatar_color: '#58D189', sort_order: 609 },
  { id: 's6_m08', name: '临汾-老年人', role: 'member', role_label: '特种兵', squad_id: 's6', pin: '1L5P-S6U08', avatar_color: '#67B8DE', sort_order: 610 },
  { id: 's6_m09', name: '太原-小田', role: 'member', role_label: '特种兵', squad_id: 's6', pin: '1L5P-S6U09', avatar_color: '#E3886B', sort_order: 611 },
  { id: 's7_monitor', name: '北京-星痕', role: 'monitor', role_label: '班长', squad_id: 's7', pin: '1L5P-S7M01', avatar_color: '#4FD1C5', sort_order: 701 },
  { id: 's7_deputy', name: '哈尔滨-Kyrie', role: 'deputy', role_label: '副班长', squad_id: 's7', pin: '1L5P-S7D01', avatar_color: '#F6AD55', sort_order: 702 },
  { id: 's7_m01', name: '大庆-安好', role: 'member', role_label: '特种兵', squad_id: 's7', pin: '1L5P-S7U01', avatar_color: '#F472B6', sort_order: 703 },
  { id: 's7_m02', name: '大庆-Survive', role: 'member', role_label: '特种兵', squad_id: 's7', pin: '1L5P-S7U02', avatar_color: '#9AE6B4', sort_order: 704 },
  { id: 's7_m03', name: '哈尔滨-業晓安', role: 'member', role_label: '特种兵', squad_id: 's7', pin: '1L5P-S7U03', avatar_color: '#F59E0B', sort_order: 705 },
  { id: 's7_m04', name: '西宁-黑猫', role: 'member', role_label: '特种兵', squad_id: 's7', pin: '1L5P-S7U04', avatar_color: '#E5B44A', sort_order: 706 },
  { id: 's7_m05', name: '武威-小王', role: 'member', role_label: '特种兵', squad_id: 's7', pin: '1L5P-S7U05', avatar_color: '#D89648', sort_order: 707 },
  { id: 's7_m06', name: '松原-麟', role: 'member', role_label: '特种兵', squad_id: 's7', pin: '1L5P-S7U06', avatar_color: '#58D189', sort_order: 708 },
  { id: 's7_m07', name: '新疆-粼月', role: 'member', role_label: '特种兵', squad_id: 's7', pin: '1L5P-S7U07', avatar_color: '#67B8DE', sort_order: 709 },
  { id: 's7_m08', name: '陇南-默漠', role: 'member', role_label: '特种兵', squad_id: 's7', pin: '1L5P-S7U08', avatar_color: '#E3886B', sort_order: 710 },
  { id: 's7_m09', name: '西安-微微笑', role: 'member', role_label: '特种兵', squad_id: 's7', pin: '1L5P-S7U09', avatar_color: '#A78BFA', sort_order: 711 },
];

/**
 * 示例月度计划（教官或班长可直接在网页端「作战月历 → 更新月度日程」一键导入官方 JSON）
 */
export const INITIAL_MONTHLY_PLANS: MonthlyPlan[] = [
  {
    month_key: '2027-01',
    title: '一月',
    subtitle: '1连5排示例月度作战计划：教官可在右上角「更新月度日程」一键粘贴 JSON 导入真实课表，全排 7 班云端秒级同步。',
    objective_title: '适应性训练（示例）',
    objective_tags: '建立节奏 | 培养习惯 | 跑通 > 质量 | 出勤 > 进度',
    weeks: [
      { code: 'W01', name: '启动', range: '01.04 - 01.10', desc: '建立每日打卡节律 · 跑通 SOP 闭环' },
      { code: 'W02', name: '深入', range: '01.11 - 01.17', desc: '在「更新月度日程」中自由导入后续周次' },
    ],
  },
];

/**
 * 示例 7 天日程
 */
export const INITIAL_SCHEDULE_DAYS: ScheduleDay[] = [
  { date_key: '2027-01-04', month_key: '2027-01', week_code: 'W01', weekday: '周一', type: '休整', title: '小队破冰启动', topic: '自我介绍与目标立项', detail: '熟悉全班战友与作战台使用方式，写下本月核心目标', time_range: '20:00 - 21:00', homework: '特种兵日记', reviewer: '班长点评', special_tag: 'OPEN DAY', is_big_class: false },
  { date_key: '2027-01-05', month_key: '2027-01', week_code: 'W01', weekday: '周二', type: '直播', title: '主讲直播课', topic: '刻意练习与方法论', detail: '学习核心模型：正确模型 × 极致重复 × 及时反馈', time_range: '20:00 - 22:00', homework: '特种兵日记', reviewer: '团子教官点评', special_tag: '', is_big_class: false },
  { date_key: '2027-01-06', month_key: '2027-01', week_code: 'W01', weekday: '周三', type: '阅读', title: '把书读薄', topic: '本月精选共读书籍', detail: '提炼本周核心议题与 1 条可直接落地的行动点', time_range: '20:00 - 21:00', homework: '读书笔记', reviewer: '团子教官点评', special_tag: '', is_big_class: false },
  { date_key: '2027-01-07', month_key: '2027-01', week_code: 'W01', weekday: '周四', type: '模型', title: '思维模型训练', topic: '结构化拆解实战', detail: '结合自身真实场景套用当周思维模型输出分析', time_range: '20:00 - 21:00', homework: '模型作业', reviewer: '团子教官点评', special_tag: '', is_big_class: false },
  { date_key: '2027-01-08', month_key: '2027-01', week_code: 'W01', weekday: '周五', type: '表达', title: '表达训练', topic: '3 分钟结构化主题演讲', detail: '聚焦逻辑、语速、重音与眼神交流，面对镜头输出', time_range: '20:00 - 21:00', homework: '脱稿背诵 / 录屏', reviewer: '班长点评', special_tag: '', is_big_class: false },
  { date_key: '2027-01-09', month_key: '2027-01', week_code: 'W01', weekday: '周六', type: '写作', title: '月度大课作业（示例）', topic: '年度行动规划与复盘', detail: '基于当月所学模型输出深度长文交付（标记为大课高压日示例）', time_range: '20:00 - 21:00', homework: '大课作业', reviewer: '团子教官点评', special_tag: '大课红线 -10', is_big_class: true },
  { date_key: '2027-01-10', month_key: '2027-01', week_code: 'W01', weekday: '周日', type: '直播', title: '周度直播 PK', topic: '主题演讲与复盘', detail: '班级推选代表参加排内/全营 PK，全班互相点赞复盘', time_range: '20:00 - 22:00', homework: '特种兵日记', reviewer: '团子教官点评', special_tag: 'WEEK PK', is_big_class: false },
];

export const DECLARATION_INTRO = {
  title: '特种兵宣言 · 晨读与背诵模块',
  en: 'Self-fulfilling prophecy',
  summary: '人会不自觉地按自己深信的信念去行动，最终让信念变成现实。',
  core: '用一年的艰苦训练，换十年的勇往无前！',
  note: '1连5排正式特种兵宣言：支持全文晨读、三档挖空背诵与视频提词器录制。',
};

export interface DeclarationLine {
  id: number;
  text: string;
  blanks: string[];
  emphasis?: boolean;
}

export const DECLARATION_LINES: DeclarationLine[] = [
  { id: 1, text: '从今天起，我决定——重新规划我的未来！', blanks: ['重新规划', '我的未来'] },
  { id: 2, text: '从今天起，我选择——精心塑造我的价值！', blanks: ['精心塑造', '我的价值'] },
  { id: 3, text: '从今天起，我必须——高度珍惜我的时间！', blanks: ['高度珍惜', '我的时间'] },
  { id: 4, text: '因为，我要疯狂掠夺一切美好的东西：', blanks: ['疯狂掠夺', '美好的东西'] },
  { id: 5, text: '能力、事业、财富、声誉、健康、胆识、认知、爱情，等等等等。', blanks: ['能力、事业、财富', '胆识、认知'] },
  { id: 6, text: '我毫不避讳我的野心，我就是要赢！', blanks: ['毫不避讳', '我就是要赢'], emphasis: true },
  { id: 7, text: '当然，我知道这一切不会从天而降，所以，在未来的一年里，我将不断学习，持续精进，不惜一切代价投资自己。', blanks: ['不断学习', '持续精进', '投资自己'] },
  { id: 8, text: '用一年的艰苦训练，换十年的勇往无前！', blanks: ['一年的艰苦训练', '十年的勇往无前'], emphasis: true },
  { id: 9, text: '我坚信，当我做到这一切，我将不可阻挡！', blanks: ['不可阻挡'], emphasis: true },
  { id: 10, text: '在这个过程中，我庄重承诺：', blanks: ['庄重承诺'] },
  { id: 11, text: '没有谁的言语，可以让我动摇。', blanks: ['谁的言语', '动摇'] },
  { id: 12, text: '没有哪种情绪，可以困住我心。', blanks: ['哪种情绪', '困住我心'] },
  { id: 13, text: '没有什么关系，可以替我做主。', blanks: ['什么关系', '替我做主'] },
  { id: 14, text: '没有什么困难，可以把我打倒。', blanks: ['什么困难', '把我打倒'] },
  { id: 15, text: '过去的我，谢谢你，再见！', blanks: ['过去的我', '再见'], emphasis: true },
  { id: 16, text: '从今天起，我将成为一名，铁打的特种兵！', blanks: ['铁打的特种兵'], emphasis: true },
];

/**
 * 教官初始公告与交作业规则（教官团子可在网页端随时增删改，全排 7 班实时同步）
 */
export const INITIAL_NOTICES: PlatoonNotice[] = [
  {
    id: 'notice_demo_1',
    kind: 'announcement',
    title: '【排级通知】1连5排作战台正式启用，请各班战友每日完成 SOP 打卡',
    content: '各位 1连5排 战友：作战台已按 7 个班分区上线。作业照旧交在微信群/知识星球，交完后顺手来作战台勾选打卡，团子教官会在工作台直接点评并同步评优加分！',
    pinned: true,
    target_squad: 'all',
    ack_member_ids: ['s1_monitor', 's2_monitor'],
    created_by: '团子',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'rule_demo_1',
    kind: 'rule',
    title: '日常作业提交截止时间',
    content: '每日作业须在当晚 23:59 前提交至本班群/知识星球，并在作战台完成勾选。次日 10:00 前团子教官完成集中点评与优秀作业评优。',
    pinned: true,
    target_squad: 'all',
    ack_member_ids: [],
    created_by: '团子',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'rule_demo_2',
    kind: 'rule',
    title: '优秀作业评选标准（+2 战术分）',
    content: '1. 结构清晰、结合自身真实业务/生活案例；2. 有可执行的具体行动点，而非空泛摘抄；3. 排版易读，方便同排战友借鉴复盘。',
    pinned: false,
    target_squad: 'all',
    ack_member_ids: [],
    created_by: '团子',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 'rule_demo_3',
    kind: 'rule',
    title: '请假与大课红线规则',
    content: '大课作业为高压红线（未交 -10 分），如遇特殊情况需提前 24 小时向本班班长报备并同步团子教官，48 小时内补交可免红线扣分。',
    pinned: false,
    target_squad: 'all',
    ack_member_ids: [],
    created_by: '团子',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

/**
 * 示例教官作业点评记录（方案 B：群里/星球交作业，作战台集中记点评与评优）
 */
export const INITIAL_HOMEWORK_REVIEWS: HomeworkReview[] = [
  {
    id: 's1_m01_2027-01-05',
    member_id: 's1_m01',
    squad_id: 's1',
    date_key: '2027-01-05',
    grade: 'excellent',
    comment: '拆解非常扎实！把刻意练习三个要素直接套到了自己的客户跟进场景里，行动点具体可落地，评为今日优秀作业！',
    points_awarded: 2,
    reviewer_name: '团子',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: 's2_monitor_2027-01-05',
    member_id: 's2_monitor',
    squad_id: 's2',
    date_key: '2027-01-05',
    grade: 'good',
    comment: '节奏稳、复盘结构完整，建议下次补充一条“明天立刻要改的 1 个具体动作”。',
    points_awarded: 0,
    reviewer_name: '团子',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];
