import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import type { SquadMember } from '../types';
import { SQUAD_INFO } from '../data/campData';
import { MemberAvatar } from './MemberAvatar';

interface Props {
  member: SquadMember;
  memberCount: number;
  onFinish: () => void;
}

export const WelcomeSplash: React.FC<Props> = ({ member, memberCount, onFinish }) => {
  const [progress, setProgress] = useState<number>(0);
  const [exiting, setExiting] = useState<boolean>(false);
  const finishedRef = useRef<boolean>(false);

  const triggerExit = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setExiting(true);
    window.setTimeout(() => {
      onFinish();
    }, 420);
  };

  useEffect(() => {
    const duration = 2050; // smooth ~2.05s load sequence
    const start = performance.now();
    let rafId = 0;
    let holdTimer = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      // Smooth ease-out-cubic with slight tactical tempo
      const eased = 1 - Math.pow(1 - t, 3);
      const pct = Math.min(100, Math.round(eased * 100));
      setProgress(pct);

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        holdTimer = window.setTimeout(() => {
          triggerExit();
        }, 320);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (holdTimer) window.clearTimeout(holdTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stageLabel =
    progress < 34
      ? '专属 KEY 核验通过 · 战友身份已锁定'
      : progress < 72
      ? `正在同步 2027 作战日历与全班 ${memberCount} 人实时战况...`
      : progress < 100
      ? `正在载入【${SQUAD_INFO.className}】特种兵作战工作台...`
      : '作战工作台已就绪 · 欢迎归队！';

  // SVG progress circle metrics (r = 62 -> C = 389.56)
  const radius = 62;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress / 100);

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center p-6 overflow-hidden transition-all duration-400 ${
        exiting ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
      style={{
        background: 'var(--bg-canvas)',
        transitionDuration: '420ms',
      }}
    >
      {/* Subtle architectural grid & spotlight */}
      <div className="absolute inset-0 welcome-grid pointer-events-none opacity-70" />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(216, 174, 82, 0.16) 0%, rgba(216, 174, 82, 0.04) 36%, transparent 70%)',
        }}
      />

      {/* Top Skip Button */}
      <button
        type="button"
        onClick={triggerExit}
        className="absolute top-5 right-5 z-20 px-3 py-1.5 rounded-full text-[11px] font-bold border transition-opacity hover:opacity-100 opacity-65"
        style={{
          background: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-muted)',
        }}
      >
        直接进入 →
      </button>

      {/* Main Content */}
      <div className="relative z-10 w-full max-w-md flex flex-col items-center text-center">
        {/* Top Verified Pill */}
        <div
          className="welcome-fade-up inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-[11px] font-extrabold tracking-[0.18em] uppercase mb-8"
          style={{
            background: 'var(--gold-bg)',
            borderColor: 'var(--border-strong)',
            color: 'var(--gold-hi)',
            animationDelay: '40ms',
          }}
        >
          <span
            className="w-2 h-2 rounded-full animate-pulse"
            style={{ background: 'var(--plus)' }}
          />
          <span>IDENTITY VERIFIED · 身份核验通过</span>
        </div>

        {/* Avatar Hero Medallion with Rotating Tactical Ring & Live Arc */}
        <div className="relative w-40 h-40 flex items-center justify-center mb-6 welcome-pop">
          {/* Soft Ambient Halo */}
          <div
            className="absolute inset-3 rounded-full blur-2xl welcome-pulse-glow pointer-events-none"
            style={{ background: 'rgba(216, 174, 82, 0.32)' }}
          />

          {/* Outer Rotating Dashed Compass Ring */}
          <svg
            viewBox="0 0 160 160"
            className="absolute inset-0 w-full h-full welcome-spin-slow pointer-events-none"
          >
            <circle
              cx="80"
              cy="80"
              r="74"
              fill="none"
              stroke="var(--border-strong)"
              strokeWidth="1"
              strokeDasharray="4 6"
              opacity="0.7"
            />
            <circle cx="80" cy="6" r="2.2" fill="var(--gold-hi)" />
            <circle cx="80" cy="154" r="2.2" fill="var(--gold)" opacity="0.6" />
          </svg>

          {/* Live Progress Arc */}
          <svg
            viewBox="0 0 144 144"
            className="absolute inset-2 w-36 h-36 -rotate-90 pointer-events-none"
          >
            <defs>
              <linearGradient id="welcomeGoldArc" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FCE4A6" />
                <stop offset="55%" stopColor="#D8AE52" />
                <stop offset="100%" stopColor="#52D488" />
              </linearGradient>
            </defs>
            <circle
              cx="72"
              cy="72"
              r={radius}
              fill="none"
              stroke="var(--border-subtle)"
              strokeWidth="2.5"
            />
            <circle
              cx="72"
              cy="72"
              r={radius}
              fill="none"
              stroke="url(#welcomeGoldArc)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>

          {/* Centerpiece Member Avatar */}
          <div className="relative">
            <MemberAvatar
              member={member}
              size="2xl"
              className="ring-2 ring-[var(--gold)] shadow-[0_8px_28px_rgba(216,174,82,0.38)]"
            />
            <span
              className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center border-2"
              style={{
                background: 'linear-gradient(135deg, #F0CE7D, #C69332)',
                borderColor: 'var(--bg-canvas)',
                color: '#0D1410',
              }}
            >
              <ShieldCheck className="w-4 h-4" />
            </span>
          </div>
        </div>

        {/* Name & Squad Role Reveal */}
        <div className="welcome-fade-up space-y-2 mb-8" style={{ animationDelay: '140ms' }}>
          <div className="text-xs font-bold tracking-[0.24em] uppercase" style={{ color: 'var(--text-muted)' }}>
            WELCOME BACK, SPECIAL FORCE
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-wide gold-gradient-text">
            {member.name}
          </h1>
          <div className="flex items-center justify-center gap-2 pt-1">
            <span
              className="px-2.5 py-0.5 rounded-full text-xs font-extrabold border"
              style={{
                background: 'var(--gold-bg)',
                borderColor: 'var(--border-strong)',
                color: 'var(--gold-hi)',
              }}
            >
              {member.role_label}
            </span>
            <span className="text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
              {SQUAD_INFO.unit} · {SQUAD_INFO.className}（{SQUAD_INFO.fullName}）
            </span>
          </div>
        </div>

        {/* Workbench Loading Progress Bar */}
        <div
          className="welcome-fade-up w-full card-luxury rounded-2xl p-4 sm:p-5 space-y-3"
          style={{ animationDelay: '240ms' }}
        >
          <div className="flex items-center justify-between gap-2 text-xs font-bold">
            <span className="flex items-center gap-1.5 truncate" style={{ color: 'var(--text-secondary)' }}>
              {progress >= 100 && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--plus)' }} />}
              <span className="truncate">{stageLabel}</span>
            </span>
            <span className="font-mono font-black shrink-0" style={{ color: 'var(--gold-hi)' }}>
              {String(progress).padStart(2, '0')}%
            </span>
          </div>

          <div
            className="w-full h-2 rounded-full overflow-hidden"
            style={{ background: 'var(--bg-surface-3)' }}
          >
            <div
              className="h-full rounded-full transition-[width] duration-75"
              style={{
                width: `${progress}%`,
                background:
                  progress >= 100
                    ? 'linear-gradient(90deg, #D8AE52 0%, #FCE4A6 55%, #52D488 100%)'
                    : 'linear-gradient(90deg, #B38126 0%, #D8AE52 55%, #FCE4A6 100%)',
                boxShadow: '0 0 12px rgba(216, 174, 82, 0.55)',
              }}
            />
          </div>
        </div>

        {/* Brand Watermark */}
        <div
          className="welcome-fade-up mt-7 flex items-center gap-2 opacity-70"
          style={{ animationDelay: '340ms' }}
        >
          <img src={SQUAD_INFO.logoPath} alt={SQUAD_INFO.className} className="w-5 h-5 object-contain" />
          <span className="text-[11px] font-bold tracking-[0.2em] uppercase" style={{ color: 'var(--text-muted)' }}>
            {SQUAD_INFO.campName} · 2027 作战工作台
          </span>
        </div>
      </div>
    </div>
  );
};
