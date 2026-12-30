import React, { useMemo, useState } from 'react';
import { CalendarDays, Clock, Eye, Filter, ShieldAlert, X } from 'lucide-react';
import { useCamp } from '../lib/store';
import {
  ATTENDANCE_META,
  getSquadDef,
  getSquadLabel,
  resolveAttendanceState,
  YEAR_MONTHS,
} from '../data/campData';
import type { AttendanceState, SquadMember } from '../types';

function getDaysInMonth(monthKey: string): string[] {
  const [y, m] = monthKey.split('-').map(Number);
  const count = new Date(y, m, 0).getDate();
  const out: string[] = [];
  for (let d = 1; d <= count; d++) {
    out.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  return out;
}

function getFullYearDays(year: number): string[] {
  const out: string[] = [];
  const start = new Date(year, 0, 1);
  const end = new Date(year, 11, 31);
  for (let t = start.getTime(); t <= end.getTime(); t += 86400000) {
    const dt = new Date(t);
    out.push(
      `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
    );
  }
  return out;
}

export const AttendanceMatrixPanel: React.FC = () => {
  const {
    members,
    activeSquadScope,
    selectedDate,
    getCheckin,
    upsertCheckin,
    updateMemberExempt,
    isCadre,
  } = useCamp();

  const defaultMonth = selectedDate.startsWith('2027-') ? selectedDate.slice(0, 7) : '2027-01';
  const [monthKey, setMonthKey] = useState<string>(defaultMonth);
  const [highlightAbnormalOnly, setHighlightAbnormalOnly] = useState<boolean>(false);
  const [onlyRiskMembers, setOnlyRiskMembers] = useState<boolean>(false);
  const [yearModalMember, setYearModalMember] = useState<SquadMember | null>(null);
  const [activeCell, setActiveCell] = useState<{ member: SquadMember; dateKey: string } | null>(null);

  const monthDays = useMemo(() => getDaysInMonth(monthKey), [monthKey]);
  const fullYear2027 = useMemo(() => getFullYearDays(2027), []);

  const matrixRows = useMemo(() => {
    return members.map((member) => {
      let ontime = 0;
      let standingDone = 0;
      let tempDone = 0;
      let pending = 0;
      let absent = 0;

      const cells = monthDays.map((dk) => {
        const ck = getCheckin(member.id, dk);
        const state = resolveAttendanceState(member, ck, dk);
        if (state === 'ontime') ontime++;
        else if (state === 'standing_done') standingDone++;
        else if (state === 'temp_done') tempDone++;
        else if (state === 'pending_24h') pending++;
        else absent++;
        return { dateKey: dk, ck, state };
      });

      return {
        member,
        cells,
        ontime,
        standingDone,
        tempDone,
        pending,
        absent,
        normalTotal: ontime + standingDone + tempDone,
      };
    });
  }, [members, monthDays, getCheckin]);

  const visibleRows = useMemo(() => {
    if (!onlyRiskMembers) return matrixRows;
    return matrixRows
      .filter((r) => r.absent > 0 || r.tempDone > 0 || r.pending > 0)
      .sort((a, b) => b.absent - a.absent || b.tempDone - a.tempDone);
  }, [matrixRows, onlyRiskMembers]);

  // Top abnormal risk leaderboard (sorted by absent + temp frequency)
  const riskTop = useMemo(() => {
    return [...matrixRows]
      .filter((r) => r.absent > 0 || r.tempDone >= 2)
      .sort((a, b) => b.absent - a.absent || b.tempDone - a.tempDone)
      .slice(0, 8);
  }, [matrixRows]);

  const yearStats = useMemo(() => {
    if (!yearModalMember) return null;
    let ontime = 0;
    let standingDone = 0;
    let tempDone = 0;
    let pending = 0;
    let absent = 0;
    const days = fullYear2027.map((dk) => {
      const ck = getCheckin(yearModalMember.id, dk);
      const state = resolveAttendanceState(yearModalMember, ck, dk);
      if (state === 'ontime') ontime++;
      else if (state === 'standing_done') standingDone++;
      else if (state === 'temp_done') tempDone++;
      else if (state === 'pending_24h') pending++;
      else absent++;
      return { dateKey: dk, state };
    });
    return { days, ontime, standingDone, tempDone, pending, absent };
  }, [yearModalMember, fullYear2027, getCheckin]);

  const stateOrder: AttendanceState[] = ['ontime', 'standing_done', 'temp_done', 'pending_24h', 'absent'];

  return (
    <div className="space-y-4">
      {/* Control Bar */}
      <div className="card-luxury p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h3 className="text-base font-black flex items-center gap-2">
              <CalendarDays className="w-5 h-5" style={{ color: 'var(--gold)' }} />
              <span>月度出勤矩阵与 24h 延交管理（{getSquadLabel(activeSquadScope)} · {members.length}人）</span>
            </h3>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              点战友姓名可看<strong>全年 365 天热力图</strong> · 点「24h备案」设置固定延交 · 点任意色块可快捷标记当日状态
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={monthKey}
              onChange={(e) => setMonthKey(e.target.value)}
              className="rounded-xl px-3 py-1.5 text-xs font-extrabold border outline-none"
              style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-strong)', color: 'var(--gold-hi)' }}
            >
              {YEAR_MONTHS.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.key}（{m.short}）
                </option>
              ))}
            </select>

            <button
              onClick={() => setHighlightAbnormalOnly((v) => !v)}
              className="px-3 py-1.5 rounded-xl border text-xs font-extrabold flex items-center gap-1.5"
              style={{
                background: highlightAbnormalOnly ? 'var(--minus-bg)' : 'var(--bg-surface-3)',
                borderColor: highlightAbnormalOnly ? 'var(--minus)' : 'var(--border-subtle)',
                color: highlightAbnormalOnly ? 'var(--minus)' : 'var(--text-secondary)',
              }}
            >
              <Eye className="w-3.5 h-3.5" />
              {highlightAbnormalOnly ? '已开启：仅高亮异常' : '仅高亮异常'}
            </button>

            <button
              onClick={() => setOnlyRiskMembers((v) => !v)}
              className="px-3 py-1.5 rounded-xl border text-xs font-extrabold flex items-center gap-1.5"
              style={{
                background: onlyRiskMembers ? 'var(--gold-bg)' : 'var(--bg-surface-3)',
                borderColor: onlyRiskMembers ? 'var(--gold)' : 'var(--border-subtle)',
                color: onlyRiskMembers ? 'var(--gold-hi)' : 'var(--text-secondary)',
              }}
            >
              <Filter className="w-3.5 h-3.5" />
              {onlyRiskMembers ? '仅看有异常战友' : '筛选异常战友'}
            </button>
          </div>
        </div>

        {/* 5-State Legend */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-bold">
          {stateOrder.map((st) => {
            const meta = ATTENDANCE_META[st];
            return (
              <span
                key={st}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border"
                style={{
                  background: meta.bg,
                  borderColor: meta.border,
                  borderStyle: st === 'pending_24h' ? 'dashed' : 'solid',
                  color: meta.color,
                }}
              >
                <span
                  className="w-2.5 h-2.5 rounded-[3px] inline-block"
                  style={{
                    background: st === 'pending_24h' ? 'transparent' : meta.color,
                    border: st === 'pending_24h' ? `1.5px dashed ${meta.color}` : 'none',
                  }}
                />
                <span>{meta.label}</span>
              </span>
            );
          })}
        </div>
      </div>

      {/* Risk Focus Strip */}
      {riskTop.length > 0 && (
        <div className="card-luxury p-3.5 sm:p-4 space-y-2">
          <div className="text-xs font-black flex items-center gap-1.5" style={{ color: 'var(--minus)' }}>
            <ShieldAlert className="w-4 h-4" />
            <span>本月风控关注（按缺勤 / 临时延交频次排序，点姓名看 365 天全年图）</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {riskTop.map((r) => {
              const sq = getSquadDef(r.member.squad_id);
              return (
                <button
                  key={r.member.id}
                  onClick={() => setYearModalMember(r.member)}
                  className="px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 hover:opacity-90"
                  style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)' }}
                >
                  <span style={{ color: sq?.color || 'var(--gold)' }}>{sq?.number}班</span>
                  <span>{r.member.name}</span>
                  <span style={{ color: ATTENDANCE_META.absent.color }}>缺{r.absent}</span>
                  {r.tempDone > 0 && <span style={{ color: ATTENDANCE_META.temp_done.color }}>临延{r.tempDone}</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Monthly Matrix Grid */}
      <div className="card-luxury p-3 sm:p-4 overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="border-b" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
              <th className="sticky left-0 z-10 text-left py-2 pr-3 font-extrabold min-w-[175px]" style={{ background: 'var(--bg-surface)' }}>
                战友（点名字看365天）
              </th>
              <th className="text-center py-2 px-1.5 font-extrabold whitespace-nowrap">24h备案</th>
              <th className="text-center py-2 px-1.5 font-extrabold whitespace-nowrap">正常/缺勤</th>
              {monthDays.map((dk) => (
                <th key={dk} className="text-center py-2 px-0.5 font-mono text-[10px] min-w-[20px]">
                  {dk.slice(8)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map(({ member, cells, normalTotal, absent, tempDone }) => {
              const sq = getSquadDef(member.squad_id);
              return (
                <tr key={member.id} className="border-b hover:bg-white/[0.02]" style={{ borderColor: 'var(--border-subtle)' }}>
                  <td className="sticky left-0 z-10 py-1.5 pr-3" style={{ background: 'var(--bg-surface)' }}>
                    <button
                      onClick={() => setYearModalMember(member)}
                      className="flex items-center gap-1.5 text-left hover:underline max-w-[170px]"
                    >
                      <span
                        className="text-[10px] font-black px-1 py-0.5 rounded shrink-0"
                        style={{ background: 'var(--bg-surface-3)', color: sq?.color || 'var(--gold)' }}
                      >
                        {sq?.number}班
                      </span>
                      <span className="font-bold truncate">{member.name}</span>
                    </button>
                  </td>
                  <td className="text-center py-1.5 px-1.5">
                    <button
                      disabled={!isCadre}
                      onClick={() => updateMemberExempt(member.id, !member.standing_exempt, member.exempt_note || '')}
                      title={member.standing_exempt ? '已开启固定 24h 延交备案（点击取消）' : '点击设为固定 24h 延交备案'}
                      className="px-1.5 py-0.5 rounded-md border text-[10px] font-black whitespace-nowrap disabled:opacity-60"
                      style={{
                        background: member.standing_exempt ? ATTENDANCE_META.standing_done.bg : 'transparent',
                        borderColor: member.standing_exempt ? ATTENDANCE_META.standing_done.border : 'var(--border-subtle)',
                        color: member.standing_exempt ? ATTENDANCE_META.standing_done.color : 'var(--text-muted)',
                      }}
                    >
                      {member.standing_exempt ? '24h备案' : '常规'}
                    </button>
                  </td>
                  <td className="text-center py-1.5 px-1.5 font-mono text-[11px] whitespace-nowrap">
                    <span style={{ color: ATTENDANCE_META.ontime.color }}>{normalTotal}</span>
                    <span style={{ color: 'var(--text-muted)' }}>/</span>
                    <span style={{ color: absent > 0 ? ATTENDANCE_META.absent.color : 'var(--text-muted)' }}>{absent}</span>
                    {tempDone > 0 && (
                      <span className="ml-1 text-[10px]" style={{ color: ATTENDANCE_META.temp_done.color }}>
                        (临{tempDone})
                      </span>
                    )}
                  </td>
                  {cells.map(({ dateKey, state }) => {
                    const meta = ATTENDANCE_META[state];
                    const dimmed = highlightAbnormalOnly && state === 'ontime';
                    return (
                      <td key={dateKey} className="text-center py-1 px-0.5">
                        <button
                          onClick={() => isCadre && setActiveCell({ member, dateKey })}
                          title={`${member.name} · ${dateKey} · ${meta.label}`}
                          className="w-4 h-4 rounded-[4px] mx-auto block transition-transform hover:scale-125"
                          style={{
                            background: state === 'pending_24h' ? meta.bg : meta.color,
                            border: state === 'pending_24h' ? `1.5px dashed ${meta.color}` : 'none',
                            opacity: dimmed ? 0.14 : 0.92,
                          }}
                        />
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Quick Cell Edit Modal (Cadre Only) */}
      {activeCell && isCadre && (() => {
        const ck = getCheckin(activeCell.member.id, activeCell.dateKey);
        const curState = resolveAttendanceState(activeCell.member, ck, activeCell.dateKey);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div
              className="w-full max-w-sm rounded-2xl border p-5 space-y-4 shadow-2xl"
              style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-black">{activeCell.member.name} · {activeCell.dateKey}</div>
                  <div className="text-xs mt-0.5" style={{ color: ATTENDANCE_META[curState].color }}>
                    当前状态：{ATTENDANCE_META[curState].label}
                    {ck.exempt_reason ? `（${ck.exempt_reason}）` : ''}
                  </div>
                </div>
                <button onClick={() => setActiveCell(null)} className="p-1.5 rounded-lg border" style={{ borderColor: 'var(--border-subtle)' }}>
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2">
                <button
                  onClick={async () => {
                    await upsertCheckin(activeCell.member.id, activeCell.dateKey, {
                      attended: true,
                      homework_done: true,
                      exempt_mode: 'none',
                      exempt_reason: '',
                    });
                    setActiveCell(null);
                  }}
                  className="py-2 px-3 rounded-xl border text-xs font-extrabold text-left"
                  style={{ background: ATTENDANCE_META.ontime.bg, borderColor: ATTENDANCE_META.ontime.border, color: ATTENDANCE_META.ontime.color }}
                >
                  🟢 标为「准点完成」
                </button>
                <button
                  onClick={async () => {
                    await upsertCheckin(activeCell.member.id, activeCell.dateKey, {
                      attended: true,
                      homework_done: true,
                      exempt_mode: 'temp',
                      exempt_reason: ck.exempt_reason || '班委/教官标记24h临时延交完成',
                    });
                    setActiveCell(null);
                  }}
                  className="py-2 px-3 rounded-xl border text-xs font-extrabold text-left"
                  style={{ background: ATTENDANCE_META.temp_done.bg, borderColor: ATTENDANCE_META.temp_done.border, color: ATTENDANCE_META.temp_done.color }}
                >
                  🟡 标为「临时延交」（24h 内已补交）
                </button>
                <button
                  onClick={async () => {
                    await upsertCheckin(activeCell.member.id, activeCell.dateKey, {
                      attended: false,
                      homework_done: false,
                      exempt_mode: 'temp',
                      exempt_reason: ck.exempt_reason || '临时报备24h宽限窗口',
                    });
                    setActiveCell(null);
                  }}
                  className="py-2 px-3 rounded-xl border text-xs font-extrabold text-left"
                  style={{ background: ATTENDANCE_META.pending_24h.bg, borderColor: ATTENDANCE_META.pending_24h.border, borderStyle: 'dashed', color: ATTENDANCE_META.pending_24h.color }}
                >
                  ⏳ 标为「待补交」（开启 +24h 窗口）
                </button>
                <button
                  onClick={async () => {
                    await upsertCheckin(activeCell.member.id, activeCell.dateKey, {
                      attended: false,
                      homework_done: false,
                      exempt_mode: 'none',
                      exempt_reason: '',
                    });
                    setActiveCell(null);
                  }}
                  className="py-2 px-3 rounded-xl border text-xs font-extrabold text-left"
                  style={{ background: ATTENDANCE_META.absent.bg, borderColor: ATTENDANCE_META.absent.border, color: ATTENDANCE_META.absent.color }}
                >
                  🔴 标为「缺勤」（清空当日完成）
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 365-Day Individual Annual Heatmap Modal */}
      {yearModalMember && yearStats && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm">
          <div
            className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden"
            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
          >
            <div className="px-5 py-4 border-b flex items-center justify-between gap-3" style={{ borderColor: 'var(--border-subtle)' }}>
              <div>
                <h3 className="text-base font-black flex items-center gap-2">
                  <Clock className="w-4 h-4" style={{ color: 'var(--gold)' }} />
                  <span>{yearModalMember.name} · 2027 全年 365 天打卡热力图</span>
                  {yearModalMember.standing_exempt && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: ATTENDANCE_META.standing_done.bg, color: ATTENDANCE_META.standing_done.color }}>
                      24h备案
                    </span>
                  )}
                </h3>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {getSquadLabel(yearModalMember.squad_id)} · 悬停任意格子查看具体日期与状态
                </p>
              </div>
              <button onClick={() => setYearModalMember(null)} className="p-2 rounded-xl border" style={{ borderColor: 'var(--border-subtle)' }}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {/* 4 Annual KPI Chips */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                <div className="rounded-xl p-3 border" style={{ background: ATTENDANCE_META.ontime.bg, borderColor: ATTENDANCE_META.ontime.border }}>
                  <div className="text-xl font-black" style={{ color: ATTENDANCE_META.ontime.color }}>{yearStats.ontime}</div>
                  <div className="text-[11px] font-bold">准点完成（天）</div>
                </div>
                <div className="rounded-xl p-3 border" style={{ background: ATTENDANCE_META.standing_done.bg, borderColor: ATTENDANCE_META.standing_done.border }}>
                  <div className="text-xl font-black" style={{ color: ATTENDANCE_META.standing_done.color }}>{yearStats.standingDone}</div>
                  <div className="text-[11px] font-bold">固定延交（天）</div>
                </div>
                <div className="rounded-xl p-3 border" style={{ background: ATTENDANCE_META.temp_done.bg, borderColor: ATTENDANCE_META.temp_done.border }}>
                  <div className="text-xl font-black" style={{ color: ATTENDANCE_META.temp_done.color }}>{yearStats.tempDone}</div>
                  <div className="text-[11px] font-bold">临时延交（天）</div>
                </div>
                <div className="rounded-xl p-3 border" style={{ background: ATTENDANCE_META.absent.bg, borderColor: ATTENDANCE_META.absent.border }}>
                  <div className="text-xl font-black" style={{ color: ATTENDANCE_META.absent.color }}>{yearStats.absent}</div>
                  <div className="text-[11px] font-bold">缺勤 / 未交（天）</div>
                </div>
              </div>

              {/* 52-Week × 7-Day Grid */}
              <div className="overflow-x-auto pb-2">
                <div className="inline-grid grid-rows-7 grid-flow-col gap-1">
                  {yearStats.days.map(({ dateKey, state }) => {
                    const meta = ATTENDANCE_META[state];
                    return (
                      <div
                        key={dateKey}
                        title={`${dateKey} · ${meta.label}`}
                        className="w-3 h-3 rounded-[2px]"
                        style={{
                          background: state === 'pending_24h' ? meta.bg : meta.color,
                          border: state === 'pending_24h' ? `1px dashed ${meta.color}` : 'none',
                          opacity: state === 'absent' ? 0.25 : 0.95,
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
