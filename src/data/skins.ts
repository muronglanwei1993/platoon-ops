import type { SkinId, ThemeMode } from '../types';

export interface SkinSpec {
  id: SkinId;
  code: string;
  name: string;
  en: string;
  mode: ThemeMode;
  layout: 'rail' | 'topnav' | 'sidebar';
  layoutLabel: string;
  tagline: string;
  themeColor: string;
  swatches: [string, string, string, string]; // [canvas, surface, accent, secondary]
  previewHero: string;
  previewHeroText: string;
}

export const SKIN_LIST: SkinSpec[] = [
  {
    id: 'obsidian',
    code: 'A',
    name: '黑金指挥官',
    en: 'Obsidian Tactical',
    mode: 'dark',
    layout: 'rail',
    layoutLabel: '极简左导轨',
    tagline: '哑光碳黑 × 磨砂香槟金，保时捷座舱与 Linear 精工暗色',
    themeColor: '#090B0A',
    swatches: ['#090B0A', '#121714', '#E4BE6A', '#3ECF8E'],
    previewHero: 'linear-gradient(135deg, #1A1710, #101412)',
    previewHeroText: '#F5DA95',
  },
  {
    id: 'editorial',
    code: 'B',
    name: '极简白瓷书房',
    en: 'Daylight Editorial',
    mode: 'light',
    layout: 'topnav',
    layoutLabel: '顶栏胶囊',
    tagline: '暖白瓷纸 × 衬线排版 × 松林绿，全天阅读护眼手账感',
    themeColor: '#F7F4EE',
    swatches: ['#F7F4EE', '#FFFFFF', '#B47B1E', '#1D6F42'],
    previewHero: '#FFFFFF',
    previewHeroText: '#191B18',
  },
  {
    id: 'cyberops',
    code: 'C',
    name: '硬核军工仪表',
    en: 'Cyber-Ops HUD',
    mode: 'dark',
    layout: 'topnav',
    layoutLabel: '遥测顶栏',
    tagline: '航天深灰 × 信号翠绿 × 琥珀警戒，SpaceX 战术仪表盘',
    themeColor: '#0B0F14',
    swatches: ['#0B0F14', '#0F151C', '#2EE59D', '#F5A623'],
    previewHero: '#0F151C',
    previewHeroText: '#2EE59D',
  },
  {
    id: 'bento',
    code: 'D',
    name: '轻奢果舱 Bento',
    en: 'Warm Bento Studio',
    mode: 'light',
    layout: 'topnav',
    layoutLabel: '悬浮顶栏',
    tagline: '浅珠光灰 × 深墨绿黑金主锚卡 × 大圆角苹果 Bento，手机端最出彩',
    themeColor: '#F3F5F8',
    swatches: ['#F3F5F8', '#FFFFFF', '#112A22', '#E5B44A'],
    previewHero: 'linear-gradient(135deg, #0E241D, #173A2E)',
    previewHeroText: '#F5DA95',
  },
  {
    id: 'guofeng',
    code: 'E',
    name: '东方朱砂宣纸',
    en: 'Guofeng Ink & Seal',
    mode: 'light',
    layout: 'topnav',
    layoutLabel: '书院横栏',
    tagline: '宣纸米底 × 徽墨文字 × 故宫朱砂印泥红，新中式修身书院气韵',
    themeColor: '#F7F1E5',
    swatches: ['#F7F1E5', '#FCF9F2', '#B83B28', '#B68A35'],
    previewHero: '#1E1C19',
    previewHeroText: '#F7F1E5',
  },
  {
    id: 'sapphire',
    code: 'F',
    name: '深海极光领航',
    en: 'Midnight Sapphire',
    mode: 'dark',
    layout: 'sidebar',
    layoutLabel: '深海侧栏',
    tagline: '午夜深海蓝 × 冰川星际蓝 × 极光青，冷静深邃适合深夜专注',
    themeColor: '#081121',
    swatches: ['#081121', '#11203B', '#38BDF8', '#2DD4BF'],
    previewHero: 'linear-gradient(135deg, #132A4E, #0B1830)',
    previewHeroText: '#7DD3FC',
  },
  {
    id: 'espresso',
    code: 'G',
    name: '焦糖咖啡馆',
    en: 'Warm Espresso Lounge',
    mode: 'dark',
    layout: 'topnav',
    layoutLabel: '暖咖顶栏',
    tagline: '意式深焙暖咖 × 胡桃木大圆角 × 焦糖琥珀，温暖松弛零冰冷感',
    themeColor: '#17120E',
    swatches: ['#17120E', '#211A15', '#E89B54', '#86D39A'],
    previewHero: 'linear-gradient(135deg, #2D2016, #1E1712)',
    previewHeroText: '#F0B475',
  },
  {
    id: 'swiss',
    code: 'H',
    name: '瑞士极简主义',
    en: 'Swiss Bauhaus',
    mode: 'light',
    layout: 'topnav',
    layoutLabel: '网格顶栏',
    tagline: '画廊纯白 × 黑色结构线 × 瑞士国际红，零冗余刀锋级自律机器',
    themeColor: '#FFFFFF',
    swatches: ['#FFFFFF', '#FAFAFA', '#E1251B', '#111111'],
    previewHero: '#111111',
    previewHeroText: '#FFFFFF',
  },
];

export const SKIN_MAP: Record<SkinId, SkinSpec> = SKIN_LIST.reduce((acc, s) => {
  acc[s.id] = s;
  return acc;
}, {} as Record<SkinId, SkinSpec>);

export function isValidSkinId(v: string | null | undefined): v is SkinId {
  return Boolean(v && v in SKIN_MAP);
}
