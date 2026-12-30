import React, { useState } from 'react';
import { Check, Moon, Palette, Sparkles, Sun, X } from 'lucide-react';
import { SKIN_LIST } from '../data/skins';
import { useCamp } from '../lib/store';
import type { SkinId } from '../types';

interface Props {
  open: boolean;
  onClose: () => void;
}

export const ThemeStudioModal: React.FC<Props> = ({ open, onClose }) => {
  const { skin, setSkin } = useCamp();
  const [filter, setFilter] = useState<'all' | 'dark' | 'light'>('all');

  if (!open) return null;

  const filtered = SKIN_LIST.filter((s) => (filter === 'all' ? true : s.mode === filter));

  const handleSelect = (id: SkinId) => {
    setSkin(id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-3xl card-luxury p-5 sm:p-6 max-h-[90vh] overflow-y-auto">
        <div
          className="flex items-start justify-between gap-3 pb-4 mb-4 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <Palette className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--gold)' }} />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold leading-snug">
                界面风格皮肤工坊（8 套）
              </h2>
              <p className="text-[11px] sm:text-xs mt-0.5 leading-snug" style={{ color: 'var(--text-muted)' }}>
                点击立即生效并记忆到本机，每位战友自由切换互不影响
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg border shrink-0"
            style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs font-bold">
            {[
              { id: 'all' as const, label: '全部 8 款', icon: Sparkles },
              { id: 'dark' as const, label: '暗色 (4)', icon: Moon },
              { id: 'light' as const, label: '亮色 (4)', icon: Sun },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setFilter(tab.id)}
                  className="px-3 py-1.5 rounded-xl border flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0"
                  style={{
                    background: active ? 'var(--gold-bg)' : 'var(--bg-surface-3)',
                    borderColor: active ? 'var(--gold)' : 'var(--border-subtle)',
                    color: active ? 'var(--gold-hi)' : 'var(--text-secondary)',
                  }}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
          <span className="text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
            含导航结构 + 圆角几何 + 字体气质完整切换
          </span>
        </div>

        {/* 8-Skin Visual Preview Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {filtered.map((item) => {
            const active = item.id === skin;
            const [cBg, cSurf, cAcc, cSec] = item.swatches;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className="text-left rounded-2xl p-3.5 border transition-all group hover:-translate-y-0.5"
                style={{
                  background: active ? 'var(--gold-bg)' : 'var(--bg-surface-3)',
                  borderColor: active ? 'var(--gold)' : 'var(--border-subtle)',
                  boxShadow: active ? '0 0 0 1px var(--gold)' : 'none',
                }}
              >
                {/* Live Mini UI Wireframe Preview */}
                <div
                  className="h-24 rounded-xl p-2.5 mb-3 overflow-hidden relative flex flex-col justify-between border"
                  style={{
                    background: cBg,
                    borderColor: item.mode === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)',
                  }}
                >
                  {/* Mini top chrome */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full" style={{ background: cAcc }} />
                      <span
                        className="text-[9px] font-black tracking-wider px-1.5 py-0.5 rounded"
                        style={{
                          background: cSurf,
                          color: item.mode === 'dark' ? '#F4F4F5' : '#18181B',
                        }}
                      >
                        方案 {item.code} · {item.layoutLabel}
                      </span>
                    </div>
                    <span
                      className="text-[9px] font-bold px-1.5 py-0.5 rounded"
                      style={{
                        background: item.mode === 'dark' ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.06)',
                        color: item.mode === 'dark' ? '#D4D4D8' : '#3F3F46',
                      }}
                    >
                      {item.mode === 'dark' ? '暗色' : '亮色'}
                    </span>
                  </div>

                  {/* Mini layout blocks */}
                  <div className="grid grid-cols-12 gap-1.5 items-stretch flex-1 mt-2">
                    <div
                      className="col-span-7 rounded-lg p-2 flex flex-col justify-between"
                      style={{ background: item.previewHero }}
                    >
                      <div className="w-12 h-1.5 rounded-full" style={{ background: item.previewHeroText, opacity: 0.9 }} />
                      <div className="flex items-center gap-1">
                        <span className="w-8 h-2.5 rounded" style={{ background: cAcc }} />
                        <span className="w-5 h-2.5 rounded" style={{ background: cSec, opacity: 0.75 }} />
                      </div>
                    </div>
                    <div
                      className="col-span-5 rounded-lg p-2 flex flex-col justify-between border"
                      style={{
                        background: cSurf,
                        borderColor: item.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
                      }}
                    >
                      <div className="w-9 h-1.5 rounded-full" style={{ background: cSec }} />
                      <div className="space-y-1">
                        <div className="w-full h-1 rounded-full" style={{ background: cAcc, opacity: 0.55 }} />
                        <div className="w-3/4 h-1 rounded-full" style={{ background: cSec, opacity: 0.45 }} />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Title & Swatches */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-black">{item.name}</span>
                      <span className="text-[10px] font-semibold opacity-65 truncate">{item.en}</span>
                    </div>
                    <p className="text-[11px] mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {item.tagline}
                    </p>
                  </div>

                  {active ? (
                    <span
                      className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 btn-skin-primary"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  ) : (
                    <div className="flex items-center gap-1 shrink-0 pt-1">
                      {item.swatches.map((hex, idx) => (
                        <span
                          key={idx}
                          className="w-3 h-3 rounded-full border border-black/20"
                          style={{ background: hex }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-5 pt-4 border-t flex items-center justify-between gap-3" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
            提示：切换皮肤实时生效，随时可回到这里换风格
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-extrabold btn-skin-primary"
          >
            完成并应用
          </button>
        </div>
      </div>
    </div>
  );
};
