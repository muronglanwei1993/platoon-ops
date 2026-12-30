import React, { useMemo, useState } from 'react';
import { Award, Flame, Plus, Trash2, Trophy } from 'lucide-react';
import { useCamp } from '../lib/store';
import { TACTICAL_PRESETS, SQUAD_INFO } from '../data/campData';
import { MemberAvatar } from '../components/MemberAvatar';

export const StatsView: React.FC = () => {
  const {
    members,
    currentMember,
    checkins,
    tacticalEvents,
    addTacticalEvent,
    deleteTacticalEvent,
    selectedDate,
    isCadre,
  } = useCamp();

  const [targetMemberId, setTargetMemberId] = useState<string>(currentMember?.id || 'm_mubugu');
  const [presetIdx, setPresetIdx] = useState<number>(6); // 优秀作业 +2
  const [note, setNote] = useState<string>('');

  // Generate 70-day resilience heatmap window starting 2026-12-28
  const heatmapDays = useMemo(() => {
    const out: string[] = [];
    const start = new Date(2026, 11, 28); // 2026-12-28
    for (let i = 0; i < 84; i++) {
      const dt = new Date(start.getTime() + i * 86400000);
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, '0');
      const d = String(dt.getDate()).padStart(2, '0');
      out.push(`${y}-${m}-${d}`);
    }
    return out;
  }, []);

  const myStats = useMemo(() => {
    if (!currentMember) return { attendedDays: 0, hwDays: 0, focusMins: 0, score: 0 };
    const mine = checkins.filter((c) => c.member_id === currentMember.id);
    const attendedDays = mine.filter((c) => c.attended).length;
    const hwDays = mine.filter((c) => c.homework_done).length;
    const focusMins = mine.reduce((a, b) => a + (b.focus_minutes || 0), 0);
    const score = tacticalEvents
      .filter((e) => e.member_id === currentMember.id)
      .reduce((a, b) => a + b.points, 0);
    return { attendedDays, hwDays, focusMins, score };
  }, [currentMember, checkins, tacticalEvents]);

  const classLeaderboard = useMemo(() => {
    return members
      .map((m) => {
        const rows = checkins.filter((c) => c.member_id === m.id);
        const attend = rows.filter((r) => r.attended).length;
        const hw = rows.filter((r) => r.homework_done).length;
        const focus = rows.reduce((a, b) => a + (b.focus_minutes || 0), 0);
        const score = tacticalEvents
          .filter((e) => e.member_id === m.id)
          .reduce((a, b) => a + b.points, 0);
        return { member: m, attend, hw, focus, score };
      })
      .sort((a, b) => b.score - a.score || b.attend - a.attend || b.focus - a.focus);
  }, [members, checkins, tacticalEvents]);

  const avgAttendance = useMemo(() => {
    const sum = classLeaderboard.reduce((a, b) => a + b.attend, 0);
    return (sum / Math.max(1, members.length)).toFixed(1);
  }, [classLeaderboard, members.length]);

  const handleAddEvent = async () => {
    const preset = TACTICAL_PRESETS[presetIdx];
    if (!preset) return;
    await addTacticalEvent({
      member_id: targetMemberId,
      date_key: selectedDate,
      rule_label: preset.label,
      points: preset.points,
      scope: preset.scope,
      note: note.trim(),
      created_by: currentMember?.name || '班长',
    });
    setNote('');
  };

  const attendGoal = isCadre ? 25 : 20;
  const pct200 = Math.min(100, Math.round((myStats.attendedDays / 200) * 100));

  return (
    <div className="space-y-5">
      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="card-luxury rounded-2xl p-4">
          <div className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>全年 200 天韧性打卡</div>
          <div className="text-2xl sm:text-3xl font-black mt-1" style={{ color: 'var(--gold-hi)' }}>
            {myStats.attendedDays} <span className="text-sm font-semibold" style={{ color: 'var(--text-muted)' }}>/ 200 天</span>
          </div>
          <div className="h-1.5 rounded-full mt-2 overflow-hidden" style={{ background: 'var(--bg-surface-3)' }}>
            <div className="h-full rounded-full" style={{ width: `${Math.max(2, pct200)}%`, background: 'var(--gold)' }} />
          </div>
        </div>

        <div className="card-luxury rounded-2xl p-4">
          <div className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
            本月出勤目标（{isCadre ? '班委 >25天' : '学员 >20天'}）
          </div>
          <div className="text-2xl sm:text-3xl font-black mt-1" style={{ color: 'var(--plus)' }}>
            {myStats.attendedDays} <span className="text-sm font-semibold" style={{ color: 'var(--text-muted)' }}>/ {attendGoal} 天</span>
          </div>
          <div className="text-[11px] mt-1.5" style={{ color: 'var(--text-secondary)' }}>
            达标个人 +5 · 全班月均&gt;20天班级 +10
          </div>
        </div>

        <div className="card-luxury rounded-2xl p-4">
          <div className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>我的累计战术分</div>
          <div className="text-2xl sm:text-3xl font-black mt-1" style={{ color: myStats.score >= 0 ? 'var(--gold-hi)' : 'var(--minus)' }}>
            {myStats.score >= 0 ? `+${myStats.score}` : myStats.score}
          </div>
          <div className="text-[11px] mt-1.5" style={{ color: 'var(--text-secondary)' }}>
            累计专注 {myStats.focusMins} 分钟 · 作业 {myStats.hwDays} 次
          </div>
        </div>

        <div className="card-luxury rounded-2xl p-4">
          <div className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>全班 100% 毕业守护</div>
          <div className="text-2xl sm:text-3xl font-black mt-1" style={{ color: 'var(--plus)' }}>
            {members.length} / {members.length} <span className="text-sm font-bold" style={{ color: 'var(--gold-hi)' }}>+50分</span>
          </div>
          <div className="text-[11px] mt-1.5" style={{ color: 'var(--text-secondary)' }}>
            全班人均出勤 {avgAttendance} 天 · 零放弃
          </div>
        </div>
      </div>

      {/* Resilience Heatmap */}
      <div className="card-luxury rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-extrabold flex items-center gap-2">
              <Flame className="w-4 h-4" style={{ color: 'var(--gold)' }} />
              个人韧性打卡热力图（开营 12.28 起 · 84 天滚动视图）
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              颜色越亮代表当日出勤 + 作业 + 宣言完整闭环
            </p>
          </div>
          <div className="flex items-center gap-2 text-[11px]" style={{ color: 'var(--text-muted)' }}>
            <span>未打卡</span>
            <span className="w-3 h-3 rounded-sm" style={{ background: 'var(--bg-surface-3)', border: '1px solid var(--border-subtle)' }} />
            <span className="w-3 h-3 rounded-sm" style={{ background: 'rgba(82,212,136,0.35)' }} />
            <span className="w-3 h-3 rounded-sm" style={{ background: 'var(--plus)' }} />
            <span className="w-3 h-3 rounded-sm" style={{ background: 'var(--gold)' }} />
            <span>全满贯</span>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-1.5">
          {heatmapDays.map((dk) => {
            const row = checkins.find((c) => c.member_id === currentMember?.id && c.date_key === dk);
            const score =
              (row?.attended ? 1 : 0) +
              (row?.homework_done ? 1 : 0) +
              (row?.declaration_done ? 1 : 0) +
              (row?.feedback_done ? 1 : 0);
            const bg =
              score === 0
                ? 'var(--bg-surface-3)'
                : score === 1
                ? 'rgba(82,212,136,0.32)'
                : score <= 3
                ? 'var(--plus)'
                : 'var(--gold)';
            return (
              <div
                key={dk}
                title={`${dk} · 完成 ${score}/4 项`}
                className="aspect-square rounded-[4px] border transition-transform hover:scale-110"
                style={{ background: bg, borderColor: 'var(--border-subtle)' }}
              />
            );
          })}
        </div>
      </div>

      {/* Bottom 2-Col: Squad Scoreboard (Mobile Cards + Desktop Table) + Tactical Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 card-luxury p-4 sm:p-5">
          <h3 className="text-base font-extrabold flex items-center gap-2 mb-4">
            <Trophy className="w-4 h-4 shrink-0" style={{ color: 'var(--gold)' }} />
            <span>{SQUAD_INFO.className}全班综合战力榜</span>
          </h3>

          {/* Mobile Leaderboard Cards (< md): Zero crushed table columns! */}
          <div className="md:hidden space-y-2">
            {classLeaderboard.map((row, i) => (
              <div key={row.member.id} className="card-inset rounded-xl p-3">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-5 text-center text-xs font-black shrink-0"
                      style={{ color: i < 3 ? 'var(--gold-hi)' : 'var(--text-muted)' }}
                    >
                      #{i + 1}
                    </span>
                    <MemberAvatar member={row.member} size="xs" />
                    <span className="text-sm font-extrabold truncate">{row.member.name}</span>
                    {row.member.role !== 'member' && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded whitespace-nowrap shrink-0" style={{ background: 'var(--gold-bg)', color: 'var(--gold-hi)' }}>
                        {row.member.role_label}
                      </span>
                    )}
                  </div>
                  <span
                    className="text-sm font-black whitespace-nowrap shrink-0"
                    style={{ color: row.score >= 0 ? 'var(--plus)' : 'var(--minus)' }}
                  >
                    {row.score >= 0 ? `+${row.score}` : row.score} 分
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-[11px] text-center">
                  <div className="rounded-lg py-1 px-1.5" style={{ background: 'var(--bg-surface)' }}>
                    <span style={{ color: 'var(--text-muted)' }}>出勤 </span>
                    <strong className="whitespace-nowrap">{row.attend} 天</strong>
                  </div>
                  <div className="rounded-lg py-1 px-1.5" style={{ background: 'var(--bg-surface)' }}>
                    <span style={{ color: 'var(--text-muted)' }}>作业 </span>
                    <strong className="whitespace-nowrap">{row.hw} 次</strong>
                  </div>
                  <div className="rounded-lg py-1 px-1.5" style={{ background: 'var(--bg-surface)' }}>
                    <span style={{ color: 'var(--text-muted)' }}>专注 </span>
                    <strong className="whitespace-nowrap">{row.focus}m</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Precision Table (>= md) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b text-left whitespace-nowrap" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
                  <th className="py-2 pr-2">#</th>
                  <th className="py-2 pr-2">战友</th>
                  <th className="py-2 pr-2 text-right">累计出勤</th>
                  <th className="py-2 pr-2 text-right">作业交付</th>
                  <th className="py-2 pr-2 text-right">专注时长</th>
                  <th className="py-2 text-right">战术分</th>
                </tr>
              </thead>
              <tbody>
                {classLeaderboard.map((row, i) => (
                  <tr key={row.member.id} className="border-b whitespace-nowrap" style={{ borderColor: 'var(--border-subtle)' }}>
                    <td className="py-2.5 pr-2 font-black" style={{ color: i < 3 ? 'var(--gold-hi)' : 'var(--text-muted)' }}>
                      {i + 1}
                    </td>
                    <td className="py-2.5 pr-2 font-bold">
                      <div className="flex items-center gap-2">
                        <MemberAvatar member={row.member} size="xs" />
                        <span>{row.member.name}</span>
                        {row.member.role !== 'member' && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded whitespace-nowrap" style={{ background: 'var(--gold-bg)', color: 'var(--gold-hi)' }}>
                            {row.member.role_label}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 pr-2 text-right font-bold">{row.attend} 天</td>
                    <td className="py-2.5 pr-2 text-right">{row.hw} 次</td>
                    <td className="py-2.5 pr-2 text-right">{row.focus}m</td>
                    <td
                      className="py-2.5 text-right font-black"
                      style={{ color: row.score >= 0 ? 'var(--plus)' : 'var(--minus)' }}
                    >
                      {row.score >= 0 ? `+${row.score}` : row.score}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Tactical Score Logger */}
        <div className="lg:col-span-5 card-luxury p-4 sm:p-5 space-y-4">
          <h3 className="text-base font-extrabold flex items-center gap-2">
            <Award className="w-4 h-4 shrink-0" style={{ color: 'var(--gold)' }} />
            59 条战术分明细登记
          </h3>

          <div className="space-y-2.5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={targetMemberId}
                onChange={(e) => setTargetMemberId(e.target.value)}
                className="w-full rounded-xl px-3 py-2.5 border outline-none"
                style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}（{m.role_label}）</option>
                ))}
              </select>
              <select
                value={presetIdx}
                onChange={(e) => setPresetIdx(Number(e.target.value))}
                className="w-full rounded-xl px-3 py-2.5 border outline-none"
                style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
              >
                {TACTICAL_PRESETS.map((p, idx) => (
                  <option key={p.label} value={idx}>
                    [{p.points > 0 ? `+${p.points}` : p.points}] {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="备注说明（如：W01演讲第1名）"
                className="flex-1 min-w-0 rounded-xl px-3 py-2.5 border outline-none"
                style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
              />
              <button
                onClick={handleAddEvent}
                className="px-4 py-2.5 rounded-xl font-extrabold flex items-center gap-1 shrink-0 whitespace-nowrap btn-skin-primary"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" /> 记分
              </button>
            </div>
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            {tacticalEvents.length === 0 ? (
              <p className="text-xs text-center py-6" style={{ color: 'var(--text-muted)' }}>暂无战术分流水</p>
            ) : (
              tacticalEvents.slice(0, 20).map((ev) => {
                const who = members.find((m) => m.id === ev.member_id)?.name || ev.member_id;
                return (
                  <div key={ev.id} className="card-inset rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-bold truncate">
                        {who} · {ev.rule_label}
                      </div>
                      <div className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                        {ev.date_key} {ev.note ? `· ${ev.note}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className="font-black"
                        style={{ color: ev.points >= 0 ? 'var(--plus)' : 'var(--minus)' }}
                      >
                        {ev.points > 0 ? `+${ev.points}` : ev.points}
                      </span>
                      <button
                        onClick={() => deleteTacticalEvent(ev.id)}
                        className="opacity-50 hover:opacity-100"
                        title="删除记录"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
