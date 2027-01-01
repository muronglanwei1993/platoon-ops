import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Trash2,
  Volume2,
  VolumeX,
  Trophy,
  Sparkles,
  X,
} from 'lucide-react';
import { useCamp } from '../lib/store';
import { SQUAD_INFO } from '../data/campData';
import { soundEngine, type AmbientKind } from '../lib/audio';
import { MemberAvatar } from '../components/MemberAvatar';
import type { FocusMode } from '../types';

const PRESETS: Record<
  FocusMode,
  { label: string; focusMin: number; breakMin: number; desc: string }
> = {
  pomodoro: { label: '标准番茄', focusMin: 25, breakMin: 5, desc: '读书笔记 / 日常日记 / 思维模型' },
  deep: { label: '大课深潜', focusMin: 45, breakMin: 10, desc: '大课作业 / 演讲文稿深度打磨' },
  speech: { label: '3分钟演讲', focusMin: 3, breakMin: 1, desc: '脱稿背诵 / 视频录制限时冲刺' },
  custom: { label: '自定义', focusMin: 15, breakMin: 3, desc: '按个人节奏自由设定时长' },
};

const AMBIENTS: Array<{ id: AmbientKind; label: string }> = [
  { id: 'off', label: '静音' },
  { id: 'rain', label: '细雨声' },
  { id: 'fireplace', label: '暖炉木火' },
  { id: 'forest', label: '深林微风' },
  { id: 'tick', label: '机械滴答' },
];

export const PomodoroView: React.FC = () => {
  const {
    pomodoroTaskTitle,
    setPomodoroTaskTitle,
    pomodoroRequestedMode,
    clearPomodoroRequestedMode,
    logFocusSession,
    updateFocusSession,
    deleteFocusSession,
    focusSessions,
    members,
    currentMember,
    selectedDate,
    checkins,
  } = useCamp();

  const LS_POMO_KEY = `${SQUAD_INFO.storagePrefix}_pomo_running_v1`;

  const [mode, setMode] = useState<FocusMode>('pomodoro');
  const [phase, setPhase] = useState<'focus' | 'break'>('focus');
  const [customMin, setCustomMin] = useState<number>(15);
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [running, setRunning] = useState<boolean>(false);
  const [ambient, setAmbient] = useState<AmbientKind>('off');
  const [volume, setVolume] = useState<number>(0.25);
  const [justFinishedMsg, setJustFinishedMsg] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [roundSubmitted, setRoundSubmitted] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editMinutes, setEditMinutes] = useState<number>(25);
  const [editTitle, setEditTitle] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const endAtRef = useRef<number | null>(null);

  // Restore running timer if user switched tabs or mobile browser reloaded background tab
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_POMO_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as {
        endAt: number;
        mode: FocusMode;
        phase: 'focus' | 'break';
        customMin: number;
      };
      if (!saved.endAt) return;
      const rem = Math.max(0, Math.ceil((saved.endAt - Date.now()) / 1000));
      setMode(saved.mode || 'pomodoro');
      setPhase(saved.phase || 'focus');
      if (saved.customMin) setCustomMin(saved.customMin);
      endAtRef.current = saved.endAt;
      setSecondsLeft(rem);
      setRunning(true);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalSeconds = useMemo(() => {
    if (phase === 'break') return PRESETS[mode].breakMin * 60;
    return (mode === 'custom' ? customMin : PRESETS[mode].focusMin) * 60;
  }, [mode, phase, customMin]);

  // Honor external request (e.g. clicking "Bind Today's Mission" from TodayView)
  useEffect(() => {
    if (pomodoroRequestedMode) {
      setRunning(false);
      setPhase('focus');
      setMode(pomodoroRequestedMode);
      setSecondsLeft(
        (pomodoroRequestedMode === 'custom' ? customMin : PRESETS[pomodoroRequestedMode].focusMin) * 60
      );
      clearPomodoroRequestedMode();
    }
  }, [pomodoroRequestedMode, customMin, clearPomodoroRequestedMode]);

  // Cleanup ambient sound on unmount
  useEffect(() => {
    return () => {
      soundEngine.stopAmbient();
    };
  }, []);

  useEffect(() => {
    if (running && ambient !== 'off') {
      soundEngine.setAmbient(ambient, volume);
    } else {
      soundEngine.stopAmbient();
    }
  }, [running, ambient, volume]);

  const completedRef = useRef(false);

  // Wall-clock timestamp countdown: accurate even when minimized, backgrounded, or phone screen locked
  useEffect(() => {
    if (!running) {
      endAtRef.current = null;
      try {
        localStorage.removeItem(LS_POMO_KEY);
      } catch {}
      return;
    }

    completedRef.current = false;
    if (!endAtRef.current) {
      endAtRef.current = Date.now() + secondsLeft * 1000;
    }
    try {
      localStorage.setItem(
        LS_POMO_KEY,
        JSON.stringify({ endAt: endAtRef.current, mode, phase, customMin })
      );
    } catch {}

    const syncClock = () => {
      if (!endAtRef.current) return;
      const rem = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      if (rem <= 0) {
        if (!completedRef.current) {
          completedRef.current = true;
          endAtRef.current = null;
          try {
            localStorage.removeItem(LS_POMO_KEY);
          } catch {}
          setSecondsLeft(0);
          setRunning(false);
          setRoundSubmitted(true);
          soundEngine.stopAmbient();
          soundEngine.playCompletionChime();
          if (phase === 'focus') {
            const mins = Math.max(1, Math.round(totalSeconds / 60));
            logFocusSession(mode, pomodoroTaskTitle || '特种兵刻意练习', mins, selectedDate);
            setJustFinishedMsg(`恭喜完成 ${mins} 分钟「${pomodoroTaskTitle || '刻意练习'}」！已自动计入今日专注与出勤。`);
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification(`${SQUAD_INFO.className} · 专注完成！`, {
                body: `已完成 ${mins} 分钟「${pomodoroTaskTitle}」，休息一下准备下一轮！`,
              });
            }
          } else {
            setJustFinishedMsg('休息结束，随时开启下一轮刻意练习！');
          }
        }
      } else {
        setSecondsLeft(rem);
      }
    };

    syncClock();
    const id = window.setInterval(syncClock, 500);
    const onResume = () => {
      if (document.visibilityState === 'visible') syncClock();
    };
    document.addEventListener('visibilitychange', onResume);
    window.addEventListener('focus', syncClock);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onResume);
      window.removeEventListener('focus', syncClock);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, phase, mode, customMin, totalSeconds, pomodoroTaskTitle, logFocusSession, selectedDate]);

  const switchMode = (nextMode: FocusMode) => {
    endAtRef.current = null;
    setRunning(false);
    setRoundSubmitted(false);
    setPhase('focus');
    setMode(nextMode);
    setJustFinishedMsg('');
    setSecondsLeft((nextMode === 'custom' ? customMin : PRESETS[nextMode].focusMin) * 60);
  };

  const handleToggleRun = () => {
    if (!running && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
    if (!running) {
      const baseSec = secondsLeft === 0 ? totalSeconds : secondsLeft;
      if (secondsLeft === 0) setSecondsLeft(totalSeconds);
      endAtRef.current = Date.now() + baseSec * 1000;
      setRoundSubmitted(false);
    } else {
      endAtRef.current = null;
    }
    setJustFinishedMsg('');
    setRunning((r) => !r);
  };

  const handleReset = () => {
    endAtRef.current = null;
    setRunning(false);
    setRoundSubmitted(false);
    setJustFinishedMsg('');
    setSecondsLeft(totalSeconds);
  };

  const elapsedSeconds = Math.max(0, totalSeconds - secondsLeft);
  const canManualComplete = phase === 'focus' && elapsedSeconds > 0 && !roundSubmitted && !submitting;

  const handleManualComplete = async () => {
    if (!canManualComplete) return;
    setSubmitting(true);
    setRoundSubmitted(true);
    endAtRef.current = null;
    try {
      localStorage.removeItem(LS_POMO_KEY);
    } catch {}
    setRunning(false);
    soundEngine.stopAmbient();
    const elapsedMin = Math.max(1, Math.round(elapsedSeconds / 60));
    try {
      await logFocusSession(mode, pomodoroTaskTitle || '特种兵刻意练习', elapsedMin, selectedDate);
      soundEngine.playCompletionChime();
      setJustFinishedMsg(`已记入 ${elapsedMin} 分钟专注记录（已同步至今日作战打卡与榜单）！`);
      setSecondsLeft(totalSeconds);
    } finally {
      setSubmitting(false);
    }
  };

  const startEditSession = (id: string, mins: number, title: string) => {
    setConfirmDeleteId(null);
    setEditingId(id);
    setEditMinutes(mins);
    setEditTitle(title);
  };

  const saveEditSession = async (id: string) => {
    const safeMins = Math.max(1, Math.min(300, Number(editMinutes) || 1));
    await updateFocusSession(id, { minutes: safeMins, task_title: editTitle });
    setEditingId(null);
  };

  const handleDeleteSession = async (id: string) => {
    await deleteFocusSession(id);
    setConfirmDeleteId(null);
    if (editingId === id) setEditingId(null);
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const progress = totalSeconds > 0 ? 1 - secondsLeft / totalSeconds : 0;
  const radius = 122;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);
  const isFinal30s = mode === 'speech' && phase === 'focus' && secondsLeft <= 30 && secondsLeft > 0;

  // Live Focus Leaderboard across squad for selectedDate
  const focusRanking = useMemo(() => {
    return members
      .map((m) => {
        const mins = checkins
          .filter((c) => c.member_id === m.id && c.date_key === selectedDate)
          .reduce((acc, c) => acc + (c.focus_minutes || 0), 0);
        return { member: m, mins };
      })
      .sort((a, b) => b.mins - a.mins);
  }, [members, checkins, selectedDate]);

  const myRecent = useMemo(
    () => focusSessions.filter((f) => f.member_id === currentMember?.id).slice(0, 15),
    [focusSessions, currentMember]
  );

  const myTodayStats = useMemo(() => {
    const todayRows = focusSessions.filter(
      (f) => f.member_id === currentMember?.id && f.date_key === selectedDate
    );
    return {
      count: todayRows.length,
      minutes: todayRows.reduce((acc, f) => acc + Number(f.minutes || 0), 0),
    };
  }, [focusSessions, currentMember, selectedDate]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left 7 cols: Precision Black-Gold Timer */}
      <div className="lg:col-span-7 card-luxury rounded-2xl p-6 flex flex-col items-center">
        {/* Preset Modes */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full mb-5">
          {(Object.keys(PRESETS) as FocusMode[]).map((k) => {
            const active = mode === k;
            return (
              <button
                key={k}
                onClick={() => switchMode(k)}
                className="rounded-xl p-2.5 text-left border transition-all"
                style={{
                  background: active ? 'var(--gold-bg)' : 'var(--bg-surface-3)',
                  borderColor: active ? 'var(--gold)' : 'var(--border-subtle)',
                }}
              >
                <div className="text-xs font-extrabold" style={{ color: active ? 'var(--gold-hi)' : 'var(--text-primary)' }}>
                  {PRESETS[k].label}
                </div>
                <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {k === 'custom' ? `${customMin}m` : `${PRESETS[k].focusMin}m / ${PRESETS[k].breakMin}m`}
                </div>
              </button>
            );
          })}
        </div>

        {/* Bind Task & Phase */}
        <div className="w-full flex flex-col sm:flex-row gap-2.5 mb-6">
          <input
            value={pomodoroTaskTitle}
            onChange={(e) => setPomodoroTaskTitle(e.target.value)}
            placeholder="输入本次刻意练习任务（例如：《被讨厌的勇气》读书笔记）"
            className="flex-1 rounded-xl px-3.5 py-2.5 text-sm border outline-none"
            style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
          />
          {mode === 'custom' && (
            <div className="flex items-center gap-1.5 px-3 rounded-xl border" style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)' }}>
              <input
                type="number"
                min={1}
                max={120}
                value={customMin}
                onChange={(e) => {
                  const v = Math.max(1, Math.min(120, Number(e.target.value) || 15));
                  setCustomMin(v);
                  if (!running && phase === 'focus') setSecondsLeft(v * 60);
                }}
                className="w-14 bg-transparent text-sm font-bold outline-none text-center"
              />
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>分钟</span>
            </div>
          )}
          <div className="flex rounded-xl p-1 border shrink-0 w-full sm:w-auto" style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)' }}>
            <button
              onClick={() => {
                setRunning(false);
                setPhase('focus');
                setSecondsLeft((mode === 'custom' ? customMin : PRESETS[mode].focusMin) * 60);
              }}
              className="flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap"
              style={{
                background: phase === 'focus' ? 'var(--gold-bg)' : 'transparent',
                color: phase === 'focus' ? 'var(--gold-hi)' : 'var(--text-muted)',
              }}
            >
              专注模式
            </button>
            <button
              onClick={() => {
                setRunning(false);
                setPhase('break');
                setSecondsLeft(PRESETS[mode].breakMin * 60);
              }}
              className="flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap"
              style={{
                background: phase === 'break' ? 'var(--plus-bg)' : 'transparent',
                color: phase === 'break' ? 'var(--plus)' : 'var(--text-muted)',
              }}
            >
              休息模式
            </button>
          </div>
        </div>

        {/* Precision SVG Circular Dial */}
        <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center mb-5 sm:mb-6">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 280 280">
            <circle cx="140" cy="140" r={radius} fill="none" stroke="var(--border-subtle)" strokeWidth="8" />
            <circle
              cx="140"
              cy="140"
              r={radius}
              fill="none"
              stroke={isFinal30s ? 'var(--minus)' : phase === 'break' ? 'var(--plus)' : 'var(--gold)'}
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 0.5s linear' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
            <div className="text-[11px] font-bold tracking-[0.22em] uppercase mb-1" style={{ color: 'var(--gold)' }}>
              {phase === 'focus' ? PRESETS[mode].label : 'SHORT BREAK'}
            </div>
            <div
              className="text-5xl sm:text-6xl font-black tracking-wider font-mono"
              style={{ color: isFinal30s ? 'var(--minus)' : 'var(--text-primary)' }}
            >
              {mm}:{ss}
            </div>
            <div className="text-xs mt-2 line-clamp-1 max-w-[180px]" style={{ color: 'var(--text-muted)' }}>
              {pomodoroTaskTitle || PRESETS[mode].desc}
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 mb-6">
          <button
            onClick={handleToggleRun}
            className="w-full sm:w-auto px-7 py-3 rounded-2xl text-sm font-black flex items-center justify-center gap-2 transition-transform active:scale-95 btn-skin-primary whitespace-nowrap"
          >
            {running ? <Pause className="w-4 h-4 shrink-0" /> : <Play className="w-4 h-4 shrink-0" />}
            {running ? '暂停专注' : '开始计时'}
          </button>
          <div className="grid grid-cols-2 sm:flex gap-2">
            <button
              onClick={handleReset}
              className="px-4 py-3 rounded-2xl text-xs font-bold border flex items-center justify-center gap-1.5 whitespace-nowrap"
              style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-surface-3)' }}
            >
              <RotateCcw className="w-4 h-4 shrink-0" /> 重置
            </button>
            <button
              onClick={handleManualComplete}
              disabled={!canManualComplete}
              title={
                phase === 'break'
                  ? '休息模式不计入专注时长'
                  : roundSubmitted
                    ? '本轮已记入完成，请重新开始计时后再提交'
                    : elapsedSeconds === 0
                      ? '请先开始计时后再提交，每轮仅可记入一次'
                      : '将当前已专注时长记入今日专注记录'
              }
              className="px-4 py-3 rounded-2xl text-xs font-bold border flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--plus)', background: 'var(--plus-bg)' }}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {submitting ? '正在记入...' : roundSubmitted ? '本轮已记入' : '立即记入完成'}
            </button>
          </div>
        </div>

        {justFinishedMsg && (
          <div className="w-full rounded-xl px-4 py-3 mb-5 text-xs font-bold flex items-center gap-2" style={{ background: 'var(--plus-bg)', color: 'var(--plus)' }}>
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>{justFinishedMsg}</span>
          </div>
        )}

        {/* Ambient Sound Synth Mixer */}
        <div className="w-full card-inset rounded-xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: 'var(--gold-hi)' }}>
              {ambient === 'off' ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              离线白噪音（开始计时后自动播放）
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>音量</span>
              <input
                type="range"
                min={0.05}
                max={0.6}
                step={0.05}
                value={volume}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setVolume(v);
                  soundEngine.setVolume(v);
                }}
                className="w-24 accent-[#D8AE52]"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {AMBIENTS.map((a) => (
              <button
                key={a.id}
                onClick={() => setAmbient(a.id)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold border"
                style={{
                  background: ambient === a.id ? 'var(--gold-bg)' : 'var(--bg-surface)',
                  borderColor: ambient === a.id ? 'var(--gold)' : 'var(--border-subtle)',
                  color: ambient === a.id ? 'var(--gold-hi)' : 'var(--text-secondary)',
                }}
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right 5 cols: Squad Focus Ranking & Recent Log */}
      <div className="lg:col-span-5 space-y-5">
        <div className="card-luxury rounded-2xl p-5">
          <h3 className="text-base font-extrabold flex items-center gap-2 mb-1">
            <Trophy className="w-4 h-4" style={{ color: 'var(--gold)' }} />
            全班今日专注排行榜（{selectedDate}）
          </h3>
          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            每完成 1 轮番茄钟自动累计并实时同步全班
          </p>
          <div className="space-y-2">
            {focusRanking.slice(0, 6).map((item, idx) => (
              <div
                key={item.member.id}
                className="card-inset rounded-xl px-3.5 py-2.5 flex items-center justify-between"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-6 h-6 rounded-md flex items-center justify-center text-xs font-black shrink-0"
                    style={{
                      background: idx === 0 ? 'var(--gold-bg)' : 'var(--bg-surface)',
                      color: idx === 0 ? 'var(--gold-hi)' : 'var(--text-muted)',
                    }}
                  >
                    {idx + 1}
                  </span>
                  <MemberAvatar member={item.member} size="xs" />
                  <span className="text-sm font-bold truncate">{item.member.name}</span>
                </div>
                <span className="text-sm font-black whitespace-nowrap shrink-0" style={{ color: item.mins > 0 ? 'var(--gold-hi)' : 'var(--text-muted)' }}>
                  {item.mins} 分钟
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card-luxury rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-base font-extrabold">我的最近专注记录</h3>
            <span
              className="text-[11px] font-bold px-2.5 py-1 rounded-lg whitespace-nowrap"
              style={{ background: 'var(--gold-bg)', color: 'var(--gold-hi)' }}
            >
              {selectedDate} · {myTodayStats.count} 次 / {myTodayStats.minutes}m
            </span>
          </div>
          {myRecent.length === 0 ? (
            <p className="text-xs py-6 text-center" style={{ color: 'var(--text-muted)' }}>
              还没有专注记录，启动你的第一个番茄钟拿下今日任务吧！
            </p>
          ) : (
            <div className="space-y-2 max-h-[360px] overflow-y-auto pr-0.5">
              {myRecent.map((s) => {
                const isEditing = editingId === s.id;
                const isConfirmDelete = confirmDeleteId === s.id;
                return (
                  <div key={s.id} className="card-inset rounded-xl px-3.5 py-2.5 text-xs">
                    {isEditing ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <input
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="flex-1 min-w-0 rounded-lg px-2.5 py-1 text-xs border outline-none"
                            style={{
                              background: 'var(--bg-surface)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-primary)',
                            }}
                          />
                          <div className="flex items-center gap-1 shrink-0">
                            <input
                              type="number"
                              min={1}
                              max={300}
                              value={editMinutes}
                              onChange={(e) => setEditMinutes(Number(e.target.value))}
                              className="w-14 rounded-lg px-2 py-1 text-xs font-bold text-center border outline-none"
                              style={{
                                background: 'var(--bg-surface)',
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--text-primary)',
                              }}
                            />
                            <span style={{ color: 'var(--text-muted)' }}>分钟</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setEditingId(null)}
                            className="px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1"
                            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
                          >
                            <X className="w-3 h-3" /> 取消
                          </button>
                          <button
                            onClick={() => saveEditSession(s.id)}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1"
                            style={{ background: 'var(--plus-bg)', color: 'var(--plus)' }}
                          >
                            <Check className="w-3 h-3" /> 保存
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="font-bold truncate">{s.task_title}</div>
                          <div className="mt-0.5 flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
                            <span>{s.date_key}</span>
                            {s.date_key === selectedDate && (
                              <span
                                className="px-1.5 py-0.2 rounded text-[10px] font-bold"
                                style={{ background: 'var(--gold-bg)', color: 'var(--gold-hi)' }}
                              >
                                当日
                              </span>
                            )}
                            <span>· {PRESETS[s.mode]?.label || s.mode}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-black mr-1" style={{ color: 'var(--plus)' }}>
                            +{s.minutes}m
                          </span>
                          {isConfirmDelete ? (
                            <>
                              <button
                                onClick={() => handleDeleteSession(s.id)}
                                className="px-2 py-1 rounded-md text-[11px] font-bold"
                                style={{ background: 'var(--minus-bg)', color: 'var(--minus)' }}
                              >
                                确认删除
                              </button>
                              <button
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-1.5 py-1 rounded-md text-[11px]"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                取消
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => startEditSession(s.id, s.minutes, s.task_title)}
                                title="修改时长或任务名"
                                className="p-1.5 rounded-lg hover:opacity-80"
                                style={{ background: 'var(--bg-surface)', color: 'var(--text-secondary)' }}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  setEditingId(null);
                                  setConfirmDeleteId(s.id);
                                }}
                                title="删除该条记录"
                                className="p-1.5 rounded-lg hover:opacity-80"
                                style={{ background: 'var(--bg-surface)', color: 'var(--minus)' }}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
