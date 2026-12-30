import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  BookMarked,
  BookOpenCheck,
  CalendarDays,
  Cloud,
  CloudOff,
  Compass,
  Download,
  LogOut,
  MessageSquareHeart,
  Palette,
  Shield,
  Timer,
  UserCog,
} from 'lucide-react';
import { CampProvider, useCamp } from './lib/store';
import { getSquadLabel, PLATOON_SQUADS, SQUAD_INFO } from './data/campData';
import { SKIN_MAP } from './data/skins';
import { LoginModal } from './components/LoginModal';
import { WelcomeSplash } from './components/WelcomeSplash';
import { CloudSettingsModal } from './components/CloudSettingsModal';
import { ProfileModal } from './components/ProfileModal';
import { ThemeStudioModal } from './components/ThemeStudioModal';
import { InstallAppModal, type BeforeInstallPromptEvent } from './components/InstallAppModal';
import { RulesNoticeModal } from './components/RulesNoticeModal';
import { MemberAvatar } from './components/MemberAvatar';
import { TodayView } from './views/TodayView';
import { CalendarView } from './views/CalendarView';
import { PomodoroView } from './views/PomodoroView';
import { DeclarationView } from './views/DeclarationView';
import { ReflectionsView } from './views/ReflectionsView';
import { StatsView } from './views/StatsView';
import { MonitorView } from './views/MonitorView';
import type { AppTab } from './types';

const NAV_ITEMS: Array<{ id: AppTab; label: string; short: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'today', label: '今日作战台', short: '今日', icon: Compass },
  { id: 'calendar', label: '2027 月历', short: '月历', icon: CalendarDays },
  { id: 'pomodoro', label: '番茄钟', short: '番茄', icon: Timer },
  { id: 'declaration', label: '特种兵宣言', short: '宣言', icon: BookMarked },
  { id: 'reflections', label: '感想与卡点', short: '卡点', icon: MessageSquareHeart },
  { id: 'stats', label: '战绩与韧性', short: '战绩', icon: BarChart3 },
  { id: 'monitor', label: '班长督导', short: '督导', icon: Shield },
];

const Shell: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    skin,
    currentMember,
    members,
    isInstructor,
    activeSquadScope,
    setActiveSquadScope,
    welcomePending,
    dismissWelcome,
    logout,
    cloudStatus,
    reflections,
  } = useCamp();

  const [cloudModalOpen, setCloudModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [rulesModalOpen, setRulesModalOpen] = useState(false);

  const navItems = NAV_ITEMS.map((item) =>
    item.id === 'monitor' && isInstructor
      ? { ...item, label: '教官总台', short: '教官' }
      : item
  );
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(display-mode: standalone)').matches ||
      Boolean((window.navigator as unknown as { standalone?: boolean }).standalone)
    );
  });

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const openBlockersCount = reflections.filter((r) => r.category === 'blocker' && r.status === 'open').length;
  const activeSkinSpec = SKIN_MAP[skin];
  const layout = activeSkinSpec.layout; // 'rail' | 'topnav' | 'sidebar'

  if (!currentMember) {
    return (
      <>
        <LoginModal onOpenThemes={() => setThemeModalOpen(true)} />
        <ThemeStudioModal open={themeModalOpen} onClose={() => setThemeModalOpen(false)} />
      </>
    );
  }

  return (
    <div className={`min-h-screen flex flex-col ${layout !== 'topnav' ? 'lg:flex-row' : ''}`}>
      {/* ===================== DESKTOP NAVIGATION (ADAPTS BY SKIN) ===================== */}
      {layout === 'rail' && (
        <aside
          className="hidden lg:flex lg:w-[76px] lg:flex-col lg:fixed lg:inset-y-0 border-r py-4 px-2.5 items-center justify-between z-30"
          style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex flex-col items-center w-full">
            <button
              onClick={() => setActiveTab('today')}
              className="mb-5 p-1 rounded-xl hover:opacity-90"
              title={`${SQUAD_INFO.className} · ${SQUAD_INFO.unit}`}
            >
              <img src={SQUAD_INFO.logoPath} alt={SQUAD_INFO.className} className="w-10 h-10 object-contain" />
            </button>
            <nav className="flex flex-col items-center gap-1.5 w-full">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    title={item.label}
                    className="relative w-full py-2 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-all border"
                    style={{
                      background: active ? 'var(--gold-bg)' : 'transparent',
                      borderColor: active ? 'var(--border-strong)' : 'transparent',
                      color: active ? 'var(--gold-hi)' : 'var(--text-muted)',
                    }}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.short}</span>
                    {item.id === 'reflections' && openBlockersCount > 0 && (
                      <span
                        className="absolute top-1 right-2 w-2 h-2 rounded-full"
                        style={{ background: 'var(--minus)' }}
                      />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-col items-center gap-2 w-full pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <button
              onClick={() => setThemeModalOpen(true)}
              title={`切换风格皮肤（当前：${activeSkinSpec.name}）`}
              className="w-11 h-10 rounded-xl border flex items-center justify-center transition-all hover:opacity-90"
              style={{ background: 'var(--gold-bg)', borderColor: 'var(--border-strong)', color: 'var(--gold-hi)' }}
            >
              <Palette className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCloudModalOpen(true)}
              title={cloudStatus === 'connected' ? '云端实时同步中' : '配置云端同步'}
              className="w-11 h-10 rounded-xl border flex items-center justify-center"
              style={{
                background: cloudStatus === 'connected' ? 'var(--plus-bg)' : 'var(--bg-surface-3)',
                borderColor: cloudStatus === 'connected' ? 'var(--plus)' : 'var(--border-subtle)',
                color: cloudStatus === 'connected' ? 'var(--plus)' : 'var(--gold)',
              }}
            >
              {cloudStatus === 'connected' ? <Cloud className="w-4 h-4" /> : <CloudOff className="w-4 h-4" />}
            </button>
            <button
              onClick={logout}
              title="切换战友身份"
              className="w-11 h-9 rounded-xl border flex items-center justify-center"
              style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setProfileModalOpen(true)}
              title={`${currentMember.name} · 点击改名/头像/KEY`}
              className="mt-1 rounded-full p-0.5 border-2 transition-transform hover:scale-105"
              style={{ borderColor: 'var(--gold)' }}
            >
              <MemberAvatar member={currentMember} size="md" />
            </button>
          </div>
        </aside>
      )}

      {layout === 'sidebar' && (
        <aside
          className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r p-4 justify-between z-30"
          style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <div className="flex items-center gap-3 px-2 py-2 mb-6">
              <img src={SQUAD_INFO.logoPath} alt={SQUAD_INFO.className} className="w-11 h-11 object-contain" />
              <div>
                <div className="text-base font-black tracking-wide gold-gradient-text font-skin-heading">
                  {SQUAD_INFO.className}
                </div>
                <div className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  {SQUAD_INFO.unit} · {SQUAD_INFO.fullName}
                </div>
              </div>
            </div>

            <nav className="space-y-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all border"
                    style={{
                      background: active ? 'var(--gold-bg)' : 'transparent',
                      borderColor: active ? 'var(--border-strong)' : 'transparent',
                      color: active ? 'var(--gold-hi)' : 'var(--text-secondary)',
                    }}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="flex-1 text-left">{item.label}</span>
                    {item.id === 'reflections' && openBlockersCount > 0 && (
                      <span
                        className="text-[10px] font-black px-1.5 py-0.5 rounded-full"
                        style={{ background: 'var(--minus-bg)', color: 'var(--minus)' }}
                      >
                        {openBlockersCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="space-y-2.5 pt-4 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <button
              onClick={() => setThemeModalOpen(true)}
              className="w-full rounded-xl px-3 py-2 text-xs font-extrabold border flex items-center justify-between"
              style={{
                background: 'var(--gold-bg)',
                borderColor: 'var(--border-strong)',
                color: 'var(--gold-hi)',
              }}
            >
              <span className="flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5" />
                风格：{activeSkinSpec.name}
              </span>
              <span className="text-[10px] opacity-80">8 款 ▾</span>
            </button>

            <div className="flex gap-2">
              <button
                onClick={() => setCloudModalOpen(true)}
                className="flex-1 rounded-xl px-3 py-2 text-xs font-bold border flex items-center justify-center gap-1.5"
                style={{
                  background: cloudStatus === 'connected' ? 'var(--plus-bg)' : 'var(--bg-surface-3)',
                  borderColor: cloudStatus === 'connected' ? 'var(--plus)' : 'var(--border-subtle)',
                  color: cloudStatus === 'connected' ? 'var(--plus)' : 'var(--gold-hi)',
                }}
              >
                {cloudStatus === 'connected' ? <Cloud className="w-3.5 h-3.5" /> : <CloudOff className="w-3.5 h-3.5" />}
                {cloudStatus === 'connected' ? '云端同步' : '云端配置'}
              </button>
              <button
                onClick={logout}
                className="rounded-xl px-3 py-2 text-xs font-bold border flex items-center gap-1"
                title="切换战友身份"
                style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
              >
                <LogOut className="w-3.5 h-3.5" /> 切换
              </button>
            </div>

            <button
              onClick={() => setProfileModalOpen(true)}
              className="w-full card-inset rounded-xl px-3 py-2.5 flex items-center justify-between gap-2 text-left transition-all hover:border-[var(--gold)]"
              title="点击修改昵称、头像与专属 KEY"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <MemberAvatar member={currentMember} size="md" />
                <div className="min-w-0">
                  <div className="text-xs font-extrabold truncate">{currentMember.name}</div>
                  <div className="text-[10px]" style={{ color: 'var(--gold)' }}>
                    {currentMember.role_label} · 点击改名/换头像
                  </div>
                </div>
              </div>
              <UserCog className="w-4 h-4 shrink-0 opacity-70" style={{ color: 'var(--gold)' }} />
            </button>
          </div>
        </aside>
      )}

      {layout === 'topnav' && (
        <header
          className="hidden lg:block sticky top-0 z-30 border-b backdrop-blur-md"
          style={{ background: 'var(--bg-glass)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
            {/* Left Brand */}
            <button
              onClick={() => setActiveTab('today')}
              className="flex items-center gap-2.5 text-left shrink-0"
            >
              <img src={SQUAD_INFO.logoPath} alt={SQUAD_INFO.className} className="w-9 h-9 object-contain" />
              <div>
                <div className="text-base font-black tracking-wide font-skin-heading leading-tight">
                  {SQUAD_INFO.className}
                  <span className="ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: 'var(--gold-bg)', color: 'var(--gold-hi)' }}>
                    {SQUAD_INFO.unit}
                  </span>
                </div>
                <div className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  {SQUAD_INFO.fullName}
                </div>
              </div>
            </button>

            {/* Center Nav Pill Dock */}
            <nav
              className="flex items-center gap-1 p-1 rounded-2xl border"
              style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)' }}
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`relative px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all whitespace-nowrap ${
                      active ? 'btn-skin-primary shadow-sm' : ''
                    }`}
                    style={!active ? { color: 'var(--text-secondary)' } : undefined}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.short}</span>
                    {item.id === 'reflections' && openBlockersCount > 0 && (
                      <span
                        className="text-[9px] font-black px-1.5 py-0.2 rounded-full"
                        style={{
                          background: active ? 'rgba(0,0,0,0.22)' : 'var(--minus-bg)',
                          color: active ? 'inherit' : 'var(--minus)',
                        }}
                      >
                        {openBlockersCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Right Actions */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setThemeModalOpen(true)}
                className="px-3 py-1.5 rounded-xl text-xs font-extrabold border flex items-center gap-1.5 transition-all hover:opacity-90"
                style={{
                  background: 'var(--gold-bg)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--gold-hi)',
                }}
                title="切换 8 套界面风格皮肤"
              >
                <Palette className="w-3.5 h-3.5" />
                <span>{activeSkinSpec.name}</span>
              </button>

              <button
                onClick={() => setCloudModalOpen(true)}
                className="p-2 rounded-xl border"
                title={cloudStatus === 'connected' ? '云端实时同步中' : '云端配置'}
                style={{
                  background: cloudStatus === 'connected' ? 'var(--plus-bg)' : 'var(--bg-surface-3)',
                  borderColor: cloudStatus === 'connected' ? 'var(--plus)' : 'var(--border-subtle)',
                  color: cloudStatus === 'connected' ? 'var(--plus)' : 'var(--gold)',
                }}
              >
                {cloudStatus === 'connected' ? <Cloud className="w-4 h-4" /> : <CloudOff className="w-4 h-4" />}
              </button>

              <button
                onClick={() => setProfileModalOpen(true)}
                className="pl-1.5 pr-3 py-1 rounded-full border flex items-center gap-2 transition-all hover:border-[var(--gold)]"
                style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                title="点击修改昵称、头像与专属 KEY"
              >
                <MemberAvatar member={currentMember} size="sm" />
                <span className="text-xs font-extrabold max-w-[84px] truncate">{currentMember.name}</span>
              </button>

              <button
                onClick={logout}
                className="p-2 rounded-xl border"
                title="切换战友身份"
                style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>
      )}

      {/* ===================== MOBILE TOP HEADER ===================== */}
      <header
        className="lg:hidden sticky top-0 z-30 px-4 py-3 border-b flex items-center justify-between backdrop-blur-md"
        style={{ background: 'var(--bg-glass)', borderColor: 'var(--border-subtle)' }}
      >
        <button
          onClick={() => setProfileModalOpen(true)}
          className="flex items-center gap-2.5 text-left min-w-0"
          title="点击修改昵称与头像"
        >
          <MemberAvatar member={currentMember} size="md" />
          <div className="min-w-0">
            <div className="text-sm font-black gold-gradient-text leading-tight font-skin-heading truncate">
              {SQUAD_INFO.className}
            </div>
            <div className="text-[10px] flex items-center gap-1 truncate" style={{ color: 'var(--text-muted)' }}>
              <span className="truncate">
                {currentMember.name}（{currentMember.role_label}）
              </span>
              <span style={{ color: 'var(--gold)' }}>✎</span>
            </div>
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isStandalone && (
            <button
              onClick={() => setInstallModalOpen(true)}
              className="p-2 rounded-xl border"
              title="添加到手机桌面（变身 App）"
              style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--gold)' }}
            >
              <Download className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => setThemeModalOpen(true)}
            className="px-2.5 py-1.5 rounded-xl border text-[11px] font-extrabold flex items-center gap-1 whitespace-nowrap"
            title="切换 8 套风格皮肤"
            style={{ background: 'var(--gold-bg)', borderColor: 'var(--border-strong)', color: 'var(--gold-hi)' }}
          >
            <Palette className="w-3.5 h-3.5 shrink-0" />
            <span>换肤</span>
          </button>
          <button
            onClick={() => setCloudModalOpen(true)}
            className="p-2 rounded-xl border"
            title="云端同步设置"
            style={{
              background: cloudStatus === 'connected' ? 'var(--plus-bg)' : 'var(--bg-surface-3)',
              borderColor: 'var(--border-subtle)',
              color: cloudStatus === 'connected' ? 'var(--plus)' : 'var(--gold)',
            }}
          >
            {cloudStatus === 'connected' ? <Cloud className="w-4 h-4" /> : <CloudOff className="w-4 h-4" />}
          </button>
          <button
            onClick={logout}
            className="p-2 rounded-xl border"
            title="切换战友"
            style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)' }}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* ===================== MAIN CONTENT ===================== */}
      <main
        className={`flex-1 pb-28 lg:pb-10 ${
          layout === 'sidebar' ? 'lg:pl-64' : layout === 'rail' ? 'lg:pl-[76px]' : ''
        }`}
      >
        <div className="max-w-7xl mx-auto p-3.5 sm:p-6 lg:p-8 space-y-4">
          {/* Platoon / Class Scope Bar */}
          <div
            className="rounded-2xl px-3.5 py-2.5 border flex flex-wrap items-center justify-between gap-2.5"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center gap-2 min-w-0 flex-wrap">
              <span
                className="px-2 py-0.5 rounded-lg text-[11px] font-black shrink-0"
                style={{ background: 'var(--gold-bg)', color: 'var(--gold-hi)' }}
              >
                {SQUAD_INFO.unit}
              </span>
              {isInstructor ? (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <button
                    onClick={() => setActiveSquadScope('all')}
                    className="px-2.5 py-1 rounded-lg text-xs font-extrabold border whitespace-nowrap transition-all"
                    style={{
                      background: activeSquadScope === 'all' ? 'var(--gold-bg)' : 'var(--bg-surface-3)',
                      borderColor: activeSquadScope === 'all' ? 'var(--gold)' : 'var(--border-subtle)',
                      color: activeSquadScope === 'all' ? 'var(--gold-hi)' : 'var(--text-secondary)',
                    }}
                  >
                    全排 7 班
                  </button>
                  {PLATOON_SQUADS.map((sq) => {
                    const active = activeSquadScope === sq.id;
                    return (
                      <button
                        key={sq.id}
                        onClick={() => setActiveSquadScope(sq.id)}
                        className="px-2.5 py-1 rounded-lg text-xs font-bold border whitespace-nowrap transition-all"
                        style={{
                          background: active ? 'var(--gold-bg)' : 'transparent',
                          borderColor: active ? 'var(--gold)' : 'var(--border-subtle)',
                          color: active ? 'var(--gold-hi)' : 'var(--text-muted)',
                        }}
                      >
                        {sq.label}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <span className="text-xs font-extrabold" style={{ color: 'var(--text-primary)' }}>
                  {getSquadLabel(currentMember.squad_id)}
                </span>
              )}
            </div>

            <button
              onClick={() => setRulesModalOpen(true)}
              className="px-3 py-1 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 shrink-0 hover:opacity-90"
              style={{
                background: 'var(--gold-bg)',
                borderColor: 'var(--border-strong)',
                color: 'var(--gold-hi)',
              }}
            >
              <BookOpenCheck className="w-3.5 h-3.5" />
              <span>排规与作业标准</span>
            </button>
          </div>

          {activeTab === 'today' && <TodayView onOpenRules={() => setRulesModalOpen(true)} />}
          {activeTab === 'calendar' && <CalendarView />}
          {activeTab === 'pomodoro' && <PomodoroView />}
          {activeTab === 'declaration' && <DeclarationView />}
          {activeTab === 'reflections' && <ReflectionsView />}
          {activeTab === 'stats' && <StatsView />}
          {activeTab === 'monitor' && <MonitorView />}
        </div>
      </main>

      {/* ===================== MOBILE BOTTOM TAB BAR ===================== */}
      <nav
        className={`lg:hidden fixed z-30 grid grid-cols-7 backdrop-blur-md ${
          skin === 'bento'
            ? 'bottom-3 inset-x-3 rounded-2xl px-1.5 py-2 shadow-xl border'
            : 'bottom-0 inset-x-0 border-t px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]'
        }`}
        style={
          skin === 'bento'
            ? { background: '#112A22', borderColor: 'rgba(229,180,74,0.28)' }
            : { background: 'var(--bg-glass)', borderColor: 'var(--border-subtle)' }
        }
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const bentoColor = active ? '#F5DA95' : 'rgba(255,255,255,0.58)';
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className="relative flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-bold"
              style={{
                color: skin === 'bento' ? bentoColor : active ? 'var(--gold-hi)' : 'var(--text-muted)',
              }}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span>{item.short}</span>
              {item.id === 'reflections' && openBlockersCount > 0 && (
                <span className="absolute top-0.5 right-2 w-2 h-2 rounded-full" style={{ background: 'var(--minus)' }} />
              )}
            </button>
          );
        })}
      </nav>

      <CloudSettingsModal open={cloudModalOpen} onClose={() => setCloudModalOpen(false)} />
      <ProfileModal open={profileModalOpen} onClose={() => setProfileModalOpen(false)} />
      <ThemeStudioModal open={themeModalOpen} onClose={() => setThemeModalOpen(false)} />
      <RulesNoticeModal
        open={rulesModalOpen}
        onClose={() => setRulesModalOpen(false)}
        onGoManage={() => setActiveTab('monitor')}
      />
      <InstallAppModal
        open={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
        deferredPrompt={deferredPrompt}
        onInstalled={() => {
          setDeferredPrompt(null);
          setIsStandalone(true);
        }}
      />
      {welcomePending && (
        <WelcomeSplash member={currentMember} memberCount={members.length} onFinish={dismissWelcome} />
      )}
    </div>
  );
};

export default function App() {
  return (
    <CampProvider>
      <Shell />
    </CampProvider>
  );
}
