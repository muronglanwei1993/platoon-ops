import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  FlipHorizontal,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Video,
} from 'lucide-react';
import { DECLARATION_INTRO, DECLARATION_LINES } from '../data/campData';
import { useCamp } from '../lib/store';

type PracticeMode = 'read' | 'memorize' | 'teleprompter';

export const DeclarationView: React.FC = () => {
  const { currentMember, selectedDate, getCheckin, upsertCheckin } = useCamp();
  const [mode, setMode] = useState<PracticeMode>('read');
  const [blankLevel, setBlankLevel] = useState<'light' | 'medium' | 'hard'>('medium');
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  // Teleprompter state
  const [scrolling, setScrolling] = useState(false);
  const [speed, setSpeed] = useState<number>(36); // px per sec
  const [fontSize, setFontSize] = useState<number>(30);
  const [mirrored, setMirrored] = useState<boolean>(false);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const prompterRef = useRef<HTMLDivElement | null>(null);

  const myCheckin = currentMember ? getCheckin(currentMember.id, selectedDate) : null;

  useEffect(() => {
    if (!scrolling || mode !== 'teleprompter') return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      if (prompterRef.current) {
        prompterRef.current.scrollTop += speed * dt;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const secId = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(secId);
    };
  }, [scrolling, speed, mode]);

  const toggleReveal = (key: string) => {
    setRevealed((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const renderMemorizeLine = (lineId: number, text: string, blanks: string[]) => {
    if (blankLevel === 'hard') {
      const key = `full_${lineId}`;
      const isShown = revealed[key];
      return (
        <button
          onClick={() => toggleReveal(key)}
          className="text-left w-full rounded-xl px-4 py-3 border transition-all"
          style={{
            background: isShown ? 'var(--gold-bg)' : 'var(--bg-surface-3)',
            borderColor: isShown ? 'var(--gold)' : 'var(--border-subtle)',
          }}
        >
          {isShown ? (
            <span className="text-base font-bold leading-relaxed">{text}</span>
          ) : (
            <span className="text-sm font-bold flex items-center justify-between" style={{ color: 'var(--text-muted)' }}>
              <span>第 {lineId} 句：{text.slice(0, 5)} ____________（点击核对整句）</span>
              <Eye className="w-4 h-4 shrink-0" />
            </span>
          )}
        </button>
      );
    }

    const activeBlanks = blankLevel === 'light' ? blanks.slice(0, Math.max(1, Math.ceil(blanks.length / 2))) : blanks;
    let parts: Array<string | { word: string; key: string }> = [text];
    activeBlanks.forEach((word, idx) => {
      const next: Array<string | { word: string; key: string }> = [];
      parts.forEach((p) => {
        if (typeof p !== 'string') {
          next.push(p);
          return;
        }
        const splits = p.split(word);
        splits.forEach((s, si) => {
          if (s) next.push(s);
          if (si < splits.length - 1) next.push({ word, key: `${lineId}_${idx}_${si}` });
        });
      });
      parts = next;
    });

    return (
      <p className="text-base sm:text-lg leading-loose">
        {parts.map((p, i) => {
          if (typeof p === 'string') return <span key={i}>{p}</span>;
          const open = revealed[p.key];
          return (
            <button
              key={p.key}
              onClick={() => toggleReveal(p.key)}
              className="inline-block mx-1 px-2.5 py-0.5 rounded-lg font-extrabold border transition-all align-baseline"
              style={{
                background: open ? 'var(--gold-bg)' : 'var(--bg-surface-3)',
                borderColor: open ? 'var(--gold)' : 'var(--border-strong)',
                color: open ? 'var(--gold-hi)' : 'transparent',
                textShadow: open ? 'none' : '0 0 10px rgba(216,174,82,0.55)',
              }}
              title="点击显示/隐藏关键词"
            >
              {p.word}
            </button>
          );
        })}
      </p>
    );
  };

  const handleCheckDeclaration = async () => {
    if (!currentMember || !myCheckin) return;
    await upsertCheckin(currentMember.id, selectedDate, {
      declaration_done: !myCheckin.declaration_done,
      attended: true,
    });
  };

  const elMin = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const elSec = String(elapsedSec % 60).padStart(2, '0');

  return (
    <div className="space-y-5">
      {/* Psychology Intro Card */}
      <div className="card-luxury p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3.5">
          <div className="flex-1 min-w-0">
            <div className="text-[11px] font-bold tracking-[0.18em] mb-1" style={{ color: 'var(--gold)' }}>
              {DECLARATION_INTRO.en.toUpperCase()}
            </div>
            <h2 className="text-xl sm:text-2xl font-black mb-2 font-skin-heading">
              《特种兵宣言》· {DECLARATION_INTRO.title}
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {DECLARATION_INTRO.summary}
              <strong className="mx-1" style={{ color: 'var(--gold-hi)' }}>
                {DECLARATION_INTRO.core}
              </strong>
              {DECLARATION_INTRO.note}
            </p>
          </div>

          <button
            onClick={handleCheckDeclaration}
            className={`w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shrink-0 border transition-all whitespace-nowrap ${
              myCheckin?.declaration_done ? '' : 'btn-skin-primary'
            }`}
            style={
              myCheckin?.declaration_done
                ? {
                    background: 'var(--plus-bg)',
                    borderColor: 'var(--plus)',
                    color: 'var(--plus)',
                  }
                : { borderColor: 'transparent' }
            }
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {myCheckin?.declaration_done ? '今日已完成宣言晨读 ✓' : '标记今日已宣读宣言'}
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap mt-4 pt-4 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          {[
            { id: 'read' as const, label: '沉浸晨读全文', icon: BookOpen },
            { id: 'memorize' as const, label: '脱稿背诵挖空（12.30 专练）', icon: EyeOff },
            { id: 'teleprompter' as const, label: '视频录制提词器（12.31 专练）', icon: Video },
          ].map((m) => {
            const Icon = m.icon;
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                onClick={() => {
                  setMode(m.id);
                  setScrolling(false);
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-extrabold border flex items-center gap-1.5 whitespace-nowrap shrink-0"
                style={{
                  background: active ? 'var(--gold-bg)' : 'var(--bg-surface-3)',
                  borderColor: active ? 'var(--gold)' : 'var(--border-subtle)',
                  color: active ? 'var(--gold-hi)' : 'var(--text-secondary)',
                }}
              >
                <Icon className="w-3.5 h-3.5" />
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mode 1: Immersive Morning Read */}
      {mode === 'read' && (
        <div className="card-luxury rounded-2xl p-6 sm:p-10 max-w-4xl mx-auto">
          <div className="text-center mb-7">
            <div className="text-xs font-bold tracking-[0.3em] mb-2" style={{ color: 'var(--gold)' }}>
              SPECIAL FORCES OATH
            </div>
            <h3 className="text-2xl sm:text-3xl font-black gold-gradient-text">《特种兵宣言》全文</h3>
          </div>
          <div className="space-y-4">
            {DECLARATION_LINES.map((line) => (
              <p
                key={line.id}
                className={`leading-relaxed transition-all ${
                  line.emphasis
                    ? 'text-lg sm:text-xl font-black px-4 py-3 rounded-xl border-l-4'
                    : 'text-base sm:text-lg font-medium px-2'
                }`}
                style={
                  line.emphasis
                    ? {
                        background: 'var(--gold-bg)',
                        borderColor: 'var(--gold)',
                        color: 'var(--gold-hi)',
                      }
                    : { color: 'var(--text-primary)' }
                }
              >
                {line.text}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* Mode 2: Cloze Memorization */}
      {mode === 'memorize' && (
        <div className="card-luxury rounded-2xl p-5 sm:p-8 max-w-4xl mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-2.5 mb-5 pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <span className="text-xs font-bold whitespace-nowrap shrink-0" style={{ color: 'var(--text-muted)' }}>难度：</span>
              {[
                { id: 'light' as const, lbl: '轻度挖空' },
                { id: 'medium' as const, lbl: '核心词挖空' },
                { id: 'hard' as const, lbl: '整句盲背' },
              ].map((lv) => (
                <button
                  key={lv.id}
                  onClick={() => {
                    setBlankLevel(lv.id);
                    setRevealed({});
                  }}
                  className="px-2.5 py-1 rounded-lg text-xs font-bold border whitespace-nowrap shrink-0"
                  style={{
                    background: blankLevel === lv.id ? 'var(--gold-bg)' : 'var(--bg-surface-3)',
                    borderColor: blankLevel === lv.id ? 'var(--gold)' : 'var(--border-subtle)',
                    color: blankLevel === lv.id ? 'var(--gold-hi)' : 'var(--text-secondary)',
                  }}
                >
                  {lv.lbl}
                </button>
              ))}
            </div>
            <button
              onClick={() => setRevealed({})}
              className="px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1"
              style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-surface-3)' }}
            >
              <RotateCcw className="w-3.5 h-3.5" /> 重新遮罩全部
            </button>
          </div>

          <div className="space-y-3.5">
            {DECLARATION_LINES.map((line) => (
              <div key={line.id}>{renderMemorizeLine(line.id, line.text, line.blanks)}</div>
            ))}
          </div>
        </div>
      )}

      {/* Mode 3: Video Recording Teleprompter */}
      {mode === 'teleprompter' && (
        <div className="card-luxury rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setScrolling((s) => !s)}
                className="px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap btn-skin-primary"
              >
                {scrolling ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {scrolling ? '暂停滚动' : '开始提词滚动'}
              </button>
              <button
                onClick={() => {
                  setScrolling(false);
                  setElapsedSec(0);
                  if (prompterRef.current) prompterRef.current.scrollTop = 0;
                }}
                className="px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1"
                style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-surface-3)' }}
              >
                <RotateCcw className="w-3.5 h-3.5" /> 回到顶部
              </button>
              <button
                onClick={() => setMirrored((m) => !m)}
                className="px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1"
                style={{
                  borderColor: mirrored ? 'var(--gold)' : 'var(--border-subtle)',
                  background: mirrored ? 'var(--gold-bg)' : 'var(--bg-surface-3)',
                  color: mirrored ? 'var(--gold-hi)' : 'var(--text-secondary)',
                }}
              >
                <FlipHorizontal className="w-3.5 h-3.5" /> 提词器镜像
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="flex items-center gap-2">
                <span style={{ color: 'var(--text-muted)' }}>语速 {speed}</span>
                <input type="range" min={14} max={90} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="w-20 accent-[#D8AE52]" />
              </label>
              <label className="flex items-center gap-2">
                <span style={{ color: 'var(--text-muted)' }}>字号 {fontSize}px</span>
                <input type="range" min={22} max={48} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-20 accent-[#D8AE52]" />
              </label>
              <div className="px-3 py-1 rounded-lg font-mono font-black" style={{ background: 'var(--gold-bg)', color: 'var(--gold-hi)' }}>
                计时 {elMin}:{elSec}
              </div>
            </div>
          </div>

          <div
            ref={prompterRef}
            className="h-[460px] overflow-y-auto rounded-2xl p-6 sm:p-10 relative border"
            style={{ background: '#070B08', borderColor: 'var(--border-strong)', color: '#FAF6EE' }}
          >
            {/* Visual eye-line indicator */}
            <div
              className="sticky top-28 left-0 right-0 h-px pointer-events-none mb-6"
              style={{ background: 'linear-gradient(90deg, rgba(216,174,82,0.5), transparent 20%, transparent 80%, rgba(216,174,82,0.5))' }}
            />
            <div
              className="max-w-3xl mx-auto space-y-8 pb-72 pt-16"
              style={{
                fontSize: `${fontSize}px`,
                lineHeight: 1.75,
                transform: mirrored ? 'scaleX(-1)' : 'none',
              }}
            >
              {DECLARATION_LINES.map((line) => (
                <p key={line.id} className={line.emphasis ? 'font-black text-[#FCE4A6]' : 'font-semibold'}>
                  {line.text}
                </p>
              ))}
              <div className="text-center text-base font-bold pt-8 flex items-center justify-center gap-2 text-[#D8AE52]">
                <Sparkles className="w-4 h-4" /> 录制结束 · 记得去「今日作战」勾选视频录制作业！
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
