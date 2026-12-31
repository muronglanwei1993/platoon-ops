import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Copy,
  Check,
  Flame,
  Megaphone,
  MessageSquareHeart,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Star,
  Timer,
  Trophy,
  Users,
} from 'lucide-react';
import { getTodayDateKey, useCamp } from '../lib/store';
import {
  ATTENDANCE_META,
  getSquadDef,
  getSquadLabel,
  PLATOON_SQUADS,
  resolveAttendanceState,
  SCHEDULE_TYPE_META,
  SQUAD_INFO,
} from '../data/campData';
import { MemberAvatar } from '../components/MemberAvatar';

function shiftDate(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export const TodayView: React.FC<{ onOpenRules?: () => void }> = ({ onOpenRules }) => {
  const {
    currentMember,
    members,
    isInstructor,
    activeSquadScope,
    setActiveSquadScope,
    scheduleDays,
    checkins,
    reflections,
    notices,
    homeworkReviews,
    ackNotice,
    selectedDate,
    setSelectedDate,
    getCheckin,
    upsertCheckin,
    logFocusSession,
    launchPomodoroForTask,
    setActiveTab,
    skin,
  } = useCamp();

  const [copiedReport, setCopiedReport] = useState(false);
  const [copiedNoticeId, setCopiedNoticeId] = useState('');
  const [exemptReasonInput, setExemptReasonInput] = useState('');
  const [showExemptBox, setShowExemptBox] = useState(false);

  const pinnedAnnouncements = useMemo(
    () => notices.filter((n) => n.kind === 'announcement' && n.pinned).slice(0, 2),
    [notices]
  );

  const myLatestReview = useMemo(() => {
    if (!currentMember || isInstructor) return null;
    const sameDay = homeworkReviews.find((r) => r.member_id === currentMember.id && r.date_key === selectedDate);
    if (sameDay) return sameDay;
    return homeworkReviews.find((r) => r.member_id === currentMember.id) || null;
  }, [currentMember, isInstructor, homeworkReviews, selectedDate]);

  // Inline Mini-Pomodoro right on TodayView (wall-clock timestamp accurate in background/minimized)
  const LS_MINI_POMO_KEY = `${SQUAD_INFO.storagePrefix}_mini_pomo_v1`;
  const [miniMins, setMiniMins] = useState<number>(25);
  const [miniLeft, setMiniLeft] = useState<number>(25 * 60);
  const [miniRunning, setMiniRunning] = useState<boolean>(false);
  const [miniToast, setMiniToast] = useState<string>('');
  const miniEndAtRef = useRef<number | null>(null);
  const miniDoneRef = useRef<boolean>(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_MINI_POMO_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as { endAt: number; mins: number };
      if (!saved.endAt) return;
      const rem = Math.max(0, Math.ceil((saved.endAt - Date.now()) / 1000));
      setMiniMins(saved.mins || 25);
      miniEndAtRef.current = saved.endAt;
      setMiniLeft(rem);
      setMiniRunning(true);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!miniRunning) {
      miniEndAtRef.current = null;
      try {
        localStorage.removeItem(LS_MINI_POMO_KEY);
      } catch {}
      return;
    }

    miniDoneRef.current = false;
    if (!miniEndAtRef.current) {
      miniEndAtRef.current = Date.now() + miniLeft * 1000;
    }
    try {
      localStorage.setItem(
        LS_MINI_POMO_KEY,
        JSON.stringify({ endAt: miniEndAtRef.current, mins: miniMins })
      );
    } catch {}

    const syncMini = () => {
      if (!miniEndAtRef.current) return;
      const rem = Math.max(0, Math.ceil((miniEndAtRef.current - Date.now()) / 1000));
      if (rem <= 0) {
        if (!miniDoneRef.current) {
          miniDoneRef.current = true;
          miniEndAtRef.current = null;
          try {
            localStorage.removeItem(LS_MINI_POMO_KEY);
          } catch {}
          setMiniRunning(false);
          setMiniLeft(miniMins * 60);
          const taskTitle = dayPlan ? `${dayPlan.title}：${dayPlan.topic}` : '今日刻意练习';
          const mode = miniMins === 45 ? 'deep' : miniMins === 3 ? 'speech' : 'pomodoro';
          logFocusSession(mode, taskTitle, miniMins, selectedDate).catch(() => {});
          setMiniToast(`完成 ${miniMins} 分钟专注，已自动记入今日云端榜单！`);
          window.setTimeout(() => setMiniToast(''), 4000);
        }
      } else {
        setMiniLeft(rem);
      }
    };

    syncMini();
    const timer = window.setInterval(syncMini, 500);
    const onResume = () => {
      if (document.visibilityState === 'visible') syncMini();
    };
    document.addEventListener('visibilitychange', onResume);
    window.addEventListener('focus', syncMini);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onResume);
      window.removeEventListener('focus', syncMini);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [miniRunning, miniMins, selectedDate]);

  const selectMiniPreset = (mins: number) => {
    miniEndAtRef.current = null;
    setMiniRunning(false);
    setMiniMins(mins);
    setMiniLeft(mins * 60);
  };

  const miniDisplay = `${String(Math.floor(miniLeft / 60)).padStart(2, '0')}:${String(miniLeft % 60).padStart(2, '0')}`;
  const openBlockers = useMemo(
    () => reflections.filter((r) => r.category === 'blocker' && r.status === 'open').slice(0, 2),
    [reflections]
  );

  const dayPlan = useMemo(
    () => scheduleDays.find((d) => d.date_key === selectedDate) || null,
    [scheduleDays, selectedDate]
  );

  const myCheckin = currentMember ? getCheckin(currentMember.id, selectedDate) : null;

  const sopItems = [
    {
      key: 'attended' as const,
      step: 'STEP 01',
      title: '晨间出勤打卡',
      desc: '守住未出勤 -1 底线，累计月出勤冲 20+ 天（班委 25+ 天）',
      badge: '个人 +5 / 班 +10',
    },
    {
      key: 'input_done' as const,
      step: 'STEP 02',
      title: '刻意输入与模型调用',
      desc: dayPlan ? `聚焦当周「${dayPlan.topic || dayPlan.title}」，先选对模型再行动` : '阅读当周章节或复盘当周思维模型 20 分钟',
      badge: '防敷衍 -1',
    },
    {
      key: 'homework_done' as const,
      step: 'STEP 03',
      title: `按质交付今日作业${dayPlan?.homework ? `：${dayPlan.homework}` : ''}`,
      desc: dayPlan?.is_big_class
        ? '⚠ 今日大课作业高压红线：漏交个人重扣 -10 / 班委 -20！'
        : '套结构完成输出并精修 3 分钟，截单前提交',
      badge: dayPlan?.is_big_class ? '大课 +5 / 漏交 -10' : '优秀 +2 / 未交 -2',
      danger: dayPlan?.is_big_class,
    },
    {
      key: 'feedback_done' as const,
      step: 'STEP 04',
      title: '及时反馈与正向互评',
      desc: '查看点评记 1 条明日改进点，正向鼓励 2 位战友，零冲突冲 100% 毕业',
      badge: '100% 毕业 +50',
    },
  ];

  const completedSteps = myCheckin
    ? [myCheckin.attended, myCheckin.input_done, myCheckin.homework_done, myCheckin.feedback_done].filter(Boolean).length
    : 0;

  // Live Squad Board for selectedDate (5-state attendance aware)
  const squadBoard = useMemo(() => {
    const monthPrefix = selectedDate.slice(0, 7);
    return members.map((m) => {
      const todayRow = getCheckin(m.id, selectedDate);
      const state = resolveAttendanceState(m, todayRow, selectedDate);
      const monthAttend = checkins.filter(
        (c) =>
          c.member_id === m.id &&
          (c.attended || c.homework_done) &&
          (c.date_key.startsWith(monthPrefix) ||
            (monthPrefix === '2026-12' && c.date_key.startsWith('2026-12')))
      ).length;
      return {
        member: m,
        today: todayRow,
        state,
        monthAttend,
      };
    });
  }, [members, checkins, selectedDate, getCheckin]);

  const normalDoneCount = squadBoard.filter((x) => ATTENDANCE_META[x.state].countsAsNormal).length;
  const pending24hCount = squadBoard.filter((x) => x.state === 'pending_24h').length;
  const absentCount = squadBoard.filter((x) => x.state === 'absent').length;

  const platoonMatrixCards = useMemo(() => {
    if (activeSquadScope !== 'all') return [];
    return PLATOON_SQUADS.map((sq) => {
      const rows = squadBoard.filter((x) => x.member.squad_id === sq.id);
      const normal = rows.filter((x) => ATTENDANCE_META[x.state].countsAsNormal).length;
      const pending = rows.filter((x) => x.state === 'pending_24h').length;
      const absent = rows.filter((x) => x.state === 'absent').length;
      const pct = rows.length > 0 ? Math.round((normal / rows.length) * 100) : 0;
      return { squad: sq, total: rows.length, normal, pending, absent, pct };
    });
  }, [activeSquadScope, squadBoard]);

  const abnormalBoard = useMemo(
    () => squadBoard.filter((x) => x.state === 'absent' || x.state === 'pending_24h'),
    [squadBoard]
  );

  const handleToggle = (field: 'attended' | 'input_done' | 'homework_done' | 'feedback_done' | 'declaration_done') => {
    if (!currentMember || !myCheckin) return;
    upsertCheckin(currentMember.id, selectedDate, { [field]: !myCheckin[field] });
  };

  const handleApplyTempExempt = async () => {
    if (!currentMember || !myCheckin) return;
    const isCurrentlyTemp = myCheckin.exempt_mode === 'temp';
    await upsertCheckin(currentMember.id, selectedDate, {
      exempt_mode: isCurrentlyTemp ? 'none' : 'temp',
      exempt_reason: isCurrentlyTemp ? '' : exemptReasonInput.trim() || '临时无法参训，24h内补交',
    });
    setShowExemptBox(false);
    setExemptReasonInput('');
  };

  const generatedWechatText = useMemo(() => {
    if (!currentMember || !myCheckin) return '';
    const note = myCheckin.journal_note.trim() || '已完成今日刻意练习，把懂的道理落地成具体行动！';
    return [
      `【${SQUAD_INFO.unit} · ${SQUAD_INFO.className}】${selectedDate} 作战打卡`,
      `战友：${currentMember.name}（${currentMember.role_label}）`,
      dayPlan ? `今日科目：${dayPlan.title}｜${dayPlan.topic}` : '今日科目：自主刻意练习',
      `打卡状态：出勤${myCheckin.attended ? '✅' : '⬜'}｜作业(${dayPlan?.homework || '特种兵日记'})${myCheckin.homework_done ? '✅' : '⬜'}｜宣言晨读${myCheckin.declaration_done ? '✅' : '⬜'}｜今日专注 ${myCheckin.focus_minutes} 分钟`,
      `今日复盘与心得：`,
      note,
      `—— ${SQUAD_INFO.fullName}！`,
    ].join('\n');
  }, [currentMember, myCheckin, selectedDate, dayPlan]);

  const handleCopyReport = async () => {
    await navigator.clipboard.writeText(generatedWechatText);
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2200);
  };

  const typeMeta = dayPlan ? SCHEDULE_TYPE_META[dayPlan.type] : null;

  return (
    <div className="space-y-5">
      {/* Date Selector Bar */}
      <div className="card-luxury p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 sm:gap-3">
        <div className="flex items-center gap-1.5 w-full lg:w-auto">
          <button
            onClick={() => setSelectedDate(shiftDate(selectedDate, -1))}
            className="p-2 rounded-xl border hover:opacity-80 shrink-0"
            style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)' }}
            aria-label="前一天"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            className="flex-1 min-w-0 lg:flex-none rounded-xl px-3 py-2 text-sm font-bold border outline-none text-center"
            style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
          />
          <button
            onClick={() => setSelectedDate(shiftDate(selectedDate, 1))}
            className="p-2 rounded-xl border hover:opacity-80 shrink-0"
            style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)' }}
            aria-label="后一天"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            onClick={() => setSelectedDate(getTodayDateKey())}
            className="px-3 py-2 rounded-xl text-xs font-extrabold border whitespace-nowrap shrink-0"
            style={{ background: 'var(--gold-bg)', borderColor: 'var(--border-strong)', color: 'var(--gold-hi)' }}
          >
            今天
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs -mx-0.5 px-0.5">
          <span className="whitespace-nowrap shrink-0 text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
            快捷：
          </span>
          {[
            { d: '2027-01-04', lbl: '01.04 破冰' },
            { d: '2027-01-05', lbl: '01.05 直播' },
            { d: '2027-01-09', lbl: '01.09 大课红线' },
            { d: '2027-01-10', lbl: '01.10 周度PK' },
          ].map((q) => (
            <button
              key={q.d}
              onClick={() => setSelectedDate(q.d)}
              className="px-2.5 py-1 rounded-lg font-semibold border transition-colors whitespace-nowrap shrink-0"
              style={{
                background: selectedDate === q.d ? 'var(--gold-bg)' : 'var(--bg-surface-3)',
                borderColor: selectedDate === q.d ? 'var(--gold)' : 'var(--border-subtle)',
                color: selectedDate === q.d ? 'var(--gold-hi)' : 'var(--text-secondary)',
              }}
            >
              {q.lbl}
            </button>
          ))}
        </div>
      </div>

      {/* Pinned Instructor Announcements */}
      {pinnedAnnouncements.length > 0 && (
        <div className="space-y-2">
          {pinnedAnnouncements.map((notice) => {
            const acked = currentMember ? notice.ack_member_ids.includes(currentMember.id) : false;
            return (
              <div
                key={notice.id}
                className="rounded-2xl px-4 py-3 border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                style={{ background: 'var(--gold-bg)', borderColor: 'var(--border-strong)' }}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <Megaphone className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--gold-hi)' }} />
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-black" style={{ color: 'var(--gold-hi)' }}>
                      {notice.title}
                    </div>
                    <p className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {notice.content}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {currentMember && !isInstructor && (
                    <button
                      onClick={() => ackNotice(notice.id)}
                      disabled={acked}
                      className="px-2.5 py-1 rounded-xl text-[11px] font-extrabold border whitespace-nowrap disabled:opacity-70"
                      style={{
                        background: acked ? 'var(--plus-bg)' : 'var(--bg-surface)',
                        borderColor: acked ? 'var(--plus)' : 'var(--border-strong)',
                        color: acked ? 'var(--plus)' : 'var(--gold-hi)',
                      }}
                    >
                      {acked ? '✓ 已收到' : '收到'}
                    </button>
                  )}
                  <button
                    onClick={async () => {
                      const scopeText = notice.target_squad === 'all' ? `${SQUAD_INFO.unit}全排` : getSquadLabel(notice.target_squad);
                      await navigator.clipboard.writeText(`【${scopeText} · ${notice.created_by}教官】${notice.title}\n${notice.content}`);
                      setCopiedNoticeId(notice.id);
                      setTimeout(() => setCopiedNoticeId(''), 1800);
                    }}
                    className="px-2.5 py-1 rounded-xl text-[11px] font-bold border whitespace-nowrap"
                    style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                  >
                    {copiedNoticeId === notice.id ? '已复制' : '复制发群'}
                  </button>
                  {onOpenRules && (
                    <button
                      onClick={onOpenRules}
                      className="px-2.5 py-1 rounded-xl text-[11px] font-bold border whitespace-nowrap"
                      style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--gold-hi)' }}
                    >
                      看排规
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Instructor Homework Review Feedback Card for Trainee */}
      {myLatestReview && (
        <div
          className="rounded-2xl px-4 py-3.5 border flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          style={{
            background: myLatestReview.grade === 'excellent' ? 'var(--gold-bg)' : 'var(--bg-surface)',
            borderColor: myLatestReview.grade === 'excellent' ? 'var(--gold)' : 'var(--border-strong)',
          }}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <Star className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--gold-hi)' }} />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-black" style={{ color: 'var(--gold-hi)' }}>
                  {myLatestReview.reviewer_name}教官作业点评（{myLatestReview.date_key}）
                </span>
                <span
                  className="text-[10px] font-black px-2 py-0.5 rounded-full"
                  style={{
                    background:
                      myLatestReview.grade === 'excellent'
                        ? 'var(--plus-bg)'
                        : myLatestReview.grade === 'improve'
                        ? 'var(--minus-bg)'
                        : 'var(--bg-surface-3)',
                    color:
                      myLatestReview.grade === 'excellent'
                        ? 'var(--plus)'
                        : myLatestReview.grade === 'improve'
                        ? 'var(--minus)'
                        : 'var(--text-secondary)',
                  }}
                >
                  {myLatestReview.grade === 'excellent'
                    ? `⭐ 优秀作业${myLatestReview.points_awarded > 0 ? ` +${myLatestReview.points_awarded}分` : ''}`
                    : myLatestReview.grade === 'improve'
                    ? '⚠️ 需打磨'
                    : '✅ 已阅达标'}
                </span>
              </div>
              <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                {myLatestReview.comment}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main 2-column Command Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 7 cols: Today Mission + 4-Step SOP + Journal Generator */}
        <div className="lg:col-span-7 space-y-5">
          {/* Today Mission Hero Card (Skin-Signature Anchor) */}
          <div
            className="card-hero-anchor p-5 sm:p-6 relative overflow-hidden"
            style={dayPlan?.is_big_class ? { borderColor: 'var(--minus)' } : undefined}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                {dayPlan && typeMeta ? (
                  <span
                    className="px-2.5 py-1 rounded-lg text-xs font-extrabold border"
                    style={{
                      color: typeMeta.color,
                      background: skin === 'editorial' ? typeMeta.bgLight : typeMeta.bgDark,
                      borderColor: typeMeta.border,
                    }}
                  >
                    ● {dayPlan.type}
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-lg text-xs font-bold" style={{ background: 'var(--gold-bg)', color: 'var(--gold-hi)' }}>
                    自主特训日
                  </span>
                )}
                {dayPlan?.week_code && (
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-black/15" style={{ color: 'var(--hero-sub)' }}>
                    {dayPlan.week_code} · {dayPlan.weekday}
                  </span>
                )}
                {dayPlan?.is_big_class && (
                  <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full flex items-center gap-1" style={{ background: 'var(--minus-bg)', color: 'var(--minus)' }}>
                    <AlertTriangle className="w-3.5 h-3.5" /> 大课作业高压日（未交 -10）
                  </span>
                )}
              </div>
              <div className="text-xs font-bold flex items-center gap-1.5 opacity-90">
                <Clock className="w-3.5 h-3.5" />
                {dayPlan?.time_range || '每日 45-60 分钟刻意练习'}
              </div>
            </div>

            <h2 className="text-xl sm:text-2xl font-black tracking-tight mb-1.5 font-skin-heading">
              {dayPlan ? `${dayPlan.title} · ${dayPlan.topic}` : `${selectedDate} 自主精进作战`}
            </h2>
            <p className="text-sm leading-relaxed mb-4" style={{ color: 'var(--hero-sub)' }}>
              {dayPlan?.detail || '该日期暂未排入官方日历，班长可在「作战月历」随时一键导入当月日程。'}
            </p>

            {dayPlan && (
              <div className="grid grid-cols-3 gap-2 sm:gap-2.5 mb-4">
                <div className="rounded-xl px-2.5 sm:px-3.5 py-2 sm:py-2.5 border min-w-0" style={{ borderColor: 'rgba(128,128,128,0.24)', background: skin === 'editorial' ? 'var(--bg-surface-3)' : 'rgba(0,0,0,0.16)' }}>
                  <div className="text-[10px] sm:text-[11px] opacity-75 truncate">今日作业</div>
                  <div className="text-xs sm:text-sm font-extrabold mt-0.5 truncate">{dayPlan.homework}</div>
                </div>
                <div className="rounded-xl px-2.5 sm:px-3.5 py-2 sm:py-2.5 border min-w-0" style={{ borderColor: 'rgba(128,128,128,0.24)', background: skin === 'editorial' ? 'var(--bg-surface-3)' : 'rgba(0,0,0,0.16)' }}>
                  <div className="text-[10px] sm:text-[11px] opacity-75 truncate">点评机制</div>
                  <div className="text-xs sm:text-sm font-bold mt-0.5 truncate">{dayPlan.reviewer}</div>
                </div>
                <div className="rounded-xl px-2.5 sm:px-3.5 py-2 sm:py-2.5 border min-w-0" style={{ borderColor: 'rgba(128,128,128,0.24)', background: skin === 'editorial' ? 'var(--bg-surface-3)' : 'rgba(0,0,0,0.16)' }}>
                  <div className="text-[10px] sm:text-[11px] opacity-75 truncate">今日专注</div>
                  <div className="text-xs sm:text-sm font-extrabold mt-0.5 truncate">
                    {myCheckin?.focus_minutes || 0} 分钟
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
              <button
                onClick={() =>
                  launchPomodoroForTask(
                    dayPlan ? `${dayPlan.title}：${dayPlan.topic}` : '特种兵刻意练习',
                    dayPlan?.is_big_class ? 'deep' : dayPlan?.homework.includes('视频') || dayPlan?.homework.includes('背诵') ? 'speech' : 'pomodoro'
                  )
                }
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition-all hover:opacity-95 btn-skin-primary whitespace-nowrap"
              >
                <Timer className="w-4 h-4 shrink-0" />
                绑定今日任务开启番茄钟
              </button>
              <div className="grid grid-cols-2 sm:flex gap-2">
                <button
                  onClick={() => setActiveTab('declaration')}
                  className="px-3 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border border-current/25 bg-black/10 flex items-center justify-center gap-1.5 hover:opacity-90 whitespace-nowrap"
                >
                  <Mic className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  宣言晨读/背诵
                </button>
                <button
                  onClick={() => setActiveTab('reflections')}
                  className="px-3 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border border-current/20 bg-black/10 flex items-center justify-center gap-1.5 hover:opacity-90 whitespace-nowrap"
                >
                  <MessageSquareHeart className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  写感想 / 抛卡点
                </button>
              </div>
            </div>
          </div>

          {/* 4-Step Daily SOP Checklist */}
          <div className="card-luxury p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-extrabold flex items-center gap-2">
                  <BookOpenCheck className="w-4 h-4 shrink-0" style={{ color: 'var(--gold)' }} />
                  <span className="truncate">每日 4 步 SOP 闭环打卡</span>
                </h3>
                <p className="text-[11px] sm:text-xs mt-1 leading-snug" style={{ color: 'var(--text-muted)' }}>
                  点击即同步云端 · 跑通 &gt; 质量 · 出勤 &gt; 进度
                </p>
              </div>
              <div className="text-right shrink-0 whitespace-nowrap">
                <div className="text-lg font-black leading-none" style={{ color: completedSteps === 4 ? 'var(--plus)' : 'var(--gold-hi)' }}>
                  {completedSteps} / 4
                </div>
                <div className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>今日闭环</div>
              </div>
            </div>

            <div className="space-y-2.5">
              {sopItems.map((item) => {
                const checked = Boolean(myCheckin?.[item.key]);
                return (
                  <button
                    key={item.key}
                    onClick={() => handleToggle(item.key)}
                    className="w-full text-left rounded-xl p-3.5 border transition-all flex items-start gap-3"
                    style={{
                      background: checked ? 'var(--plus-bg)' : item.danger ? 'var(--minus-bg)' : 'var(--bg-surface-3)',
                      borderColor: checked ? 'var(--plus)' : item.danger ? 'var(--minus)' : 'var(--border-subtle)',
                    }}
                  >
                    <div className="mt-0.5 shrink-0">
                      {checked ? (
                        <CheckCircle2 className="w-5 h-5" style={{ color: 'var(--plus)' }} />
                      ) : (
                        <Circle className="w-5 h-5" style={{ color: 'var(--text-muted)' }} />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded whitespace-nowrap shrink-0" style={{ background: 'var(--gold-bg)', color: 'var(--gold-hi)' }}>
                          {item.step}
                        </span>
                        <span
                          className="text-[11px] font-bold px-2 py-0.5 rounded-md whitespace-nowrap shrink-0"
                          style={{
                            background: item.danger ? 'rgba(217,74,54,0.22)' : 'var(--bg-surface)',
                            color: item.danger ? 'var(--minus)' : 'var(--gold-hi)',
                          }}
                        >
                          {item.badge}
                        </span>
                      </div>
                      <div className={`text-sm font-extrabold leading-snug ${checked ? 'line-through opacity-75' : ''}`}>
                        {item.title}
                      </div>
                      <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {item.desc}
                      </p>
                    </div>
                  </button>
                );
              })}

              {/* Self-service 24h Extension Bar (Trainees & Monitors) */}
              {currentMember && !isInstructor && myCheckin && (
                <div
                  className="rounded-xl p-3 border space-y-2"
                  style={{
                    background:
                      currentMember.standing_exempt
                        ? ATTENDANCE_META.standing_done.bg
                        : myCheckin.exempt_mode === 'temp'
                        ? ATTENDANCE_META.temp_done.bg
                        : 'var(--bg-surface-3)',
                    borderColor:
                      currentMember.standing_exempt
                        ? ATTENDANCE_META.standing_done.border
                        : myCheckin.exempt_mode === 'temp'
                        ? ATTENDANCE_META.temp_done.border
                        : 'var(--border-subtle)',
                  }}
                >
                  {currentMember.standing_exempt ? (
                    <div className="text-xs font-bold" style={{ color: ATTENDANCE_META.standing_done.color }}>
                      🔵 你已备案「固定延交（+24h）」：次日 20:00 前提交作业即计正常出勤
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
                          {myCheckin.exempt_mode === 'temp' ? (
                            <span style={{ color: ATTENDANCE_META.temp_done.color }}>
                              🟡 已申请今日 24h 临时延交（次日 20:00 前补交计正常）
                              {myCheckin.exempt_reason ? ` · ${myCheckin.exempt_reason}` : ''}
                            </span>
                          ) : (
                            <span>今晚无法参训？可申请 24h 临时延交（次日 20:00 前补交作业即计正常）</span>
                          )}
                        </div>
                        {myCheckin.exempt_mode === 'temp' ? (
                          <button
                            type="button"
                            onClick={handleApplyTempExempt}
                            className="px-2.5 py-1 rounded-lg border text-[11px] font-bold"
                            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
                          >
                            取消临时延交
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setShowExemptBox((v) => !v)}
                            className="px-2.5 py-1 rounded-lg border text-[11px] font-extrabold"
                            style={{
                              background: 'var(--bg-surface)',
                              borderColor: ATTENDANCE_META.temp_done.border,
                              color: ATTENDANCE_META.temp_done.color,
                            }}
                          >
                            {showExemptBox ? '收起' : '申请今日 24h 延交'}
                          </button>
                        )}
                      </div>
                      {showExemptBox && myCheckin.exempt_mode !== 'temp' && (
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="text"
                            value={exemptReasonInput}
                            onChange={(e) => setExemptReasonInput(e.target.value)}
                            placeholder="简短备注原因（选填，如：今晚加班/出差）"
                            className="flex-1 rounded-lg px-3 py-1.5 text-xs border outline-none"
                            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                          />
                          <button
                            type="button"
                            onClick={handleApplyTempExempt}
                            className="px-3 py-1.5 rounded-lg text-xs font-extrabold btn-skin-primary shrink-0"
                          >
                            确认申请
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* Declaration ritual quick toggle */}
              <button
                onClick={() => handleToggle('declaration_done')}
                className="w-full text-left rounded-xl px-3.5 py-3 border flex items-center justify-between gap-3"
                style={{
                  background: myCheckin?.declaration_done ? 'var(--gold-bg)' : 'var(--bg-surface-3)',
                  borderColor: myCheckin?.declaration_done ? 'var(--gold)' : 'var(--border-subtle)',
                }}
              >
                <div className="flex items-center gap-2.5 text-xs font-bold min-w-0 flex-1">
                  <Flame className="w-4 h-4 shrink-0" style={{ color: 'var(--gold)' }} />
                  <span className="leading-snug">自证预言仪式：今日已朗读 / 背诵《特种兵宣言》</span>
                </div>
                <span
                  className="text-[11px] font-extrabold px-2.5 py-1 rounded-lg whitespace-nowrap shrink-0"
                  style={{
                    background: myCheckin?.declaration_done ? 'var(--gold-bg)' : 'var(--bg-surface)',
                    color: myCheckin?.declaration_done ? 'var(--gold-hi)' : 'var(--text-secondary)',
                  }}
                >
                  {myCheckin?.declaration_done ? '已完成 ✓' : '去打卡'}
                </span>
              </button>
            </div>
          </div>

          {/* Journal & 1-Click WeChat Report Generator */}
          <div className="card-luxury p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="min-w-0">
                <h3 className="text-base font-extrabold truncate">今日特种兵日记</h3>
                <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  自动保存并一键生成微信发群打卡文案
                </p>
              </div>
              <button
                onClick={handleCopyReport}
                className="px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                style={{ background: 'var(--gold-bg)', color: 'var(--gold-hi)', border: '1px solid var(--border-strong)' }}
              >
                {copiedReport ? <Check className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--plus)' }} /> : <Copy className="w-3.5 h-3.5 shrink-0" />}
                {copiedReport ? '已复制 ✓' : '复制发群'}
              </button>
            </div>
            <textarea
              rows={3}
              value={myCheckin?.journal_note || ''}
              onChange={(e) =>
                currentMember && upsertCheckin(currentMember.id, selectedDate, { journal_note: e.target.value })
              }
              placeholder="写下今天 1 个核心认知、模型套用案例或明日改进动作（自动保存并拼入上方发群打卡文案）..."
              className="w-full rounded-xl p-3.5 text-sm outline-none border resize-none"
              style={{
                background: 'var(--bg-surface-3)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            />
          </div>
        </div>

        {/* Right 5 cols: Inline Mini Pomodoro + Live Squad Leaderboard + Open Blockers */}
        <div className="lg:col-span-5 space-y-5">
          {/* Inline Mini Pomodoro Dock */}
          <div className="card-luxury p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Timer className="w-4 h-4" style={{ color: 'var(--gold)' }} />
                <span className="text-sm font-extrabold">首页极速番茄钟</span>
              </div>
              <div className="flex items-center gap-1 text-[11px] font-bold">
                {[25, 45, 3].map((m) => (
                  <button
                    key={m}
                    onClick={() => selectMiniPreset(m)}
                    className="px-2 py-0.5 rounded-lg border"
                    style={{
                      background: miniMins === m ? 'var(--gold-bg)' : 'var(--bg-surface-3)',
                      borderColor: miniMins === m ? 'var(--gold)' : 'var(--border-subtle)',
                      color: miniMins === m ? 'var(--gold-hi)' : 'var(--text-muted)',
                    }}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="font-mono text-3xl sm:text-4xl font-black tracking-wider" style={{ color: miniRunning ? 'var(--plus)' : 'var(--text-primary)' }}>
                  {miniDisplay}
                </div>
                <div className="text-[11px] mt-1 truncate max-w-[200px]" style={{ color: 'var(--text-muted)' }}>
                  {dayPlan ? `绑定：${dayPlan.topic || dayPlan.title}` : '今日专注累计 ' + (myCheckin?.focus_minutes || 0) + 'm'}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setMiniRunning((r) => !r)}
                  className="px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 btn-skin-primary"
                >
                  {miniRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {miniRunning ? '暂停' : '开始'}
                </button>
                <button
                  onClick={() => selectMiniPreset(miniMins)}
                  className="p-2.5 rounded-xl border"
                  title="重置"
                  style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)' }}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {miniToast && (
              <div className="mt-2.5 rounded-lg px-3 py-1.5 text-[11px] font-bold" style={{ background: 'var(--plus-bg)', color: 'var(--plus)' }}>
                {miniToast}
              </div>
            )}
          </div>

          <div className="card-luxury p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 mb-3.5">
              <div className="min-w-0">
                <h3 className="text-base font-extrabold flex items-center gap-2">
                  <Users className="w-4 h-4 shrink-0" style={{ color: 'var(--gold)' }} />
                  <span className="truncate">
                    {activeSquadScope === 'all'
                      ? `1连5排 · 7 班实时战况矩阵（${members.length}人）`
                      : `${getSquadLabel(activeSquadScope)} · 战况方阵（${members.length}人）`}
                  </span>
                </h3>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {selectedDate} · 绿/蓝/黄均计正常出勤 · 点班级可下钻明细
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold shrink-0 flex-wrap">
                <span className="px-2 py-1 rounded-lg whitespace-nowrap" style={{ background: ATTENDANCE_META.ontime.bg, color: ATTENDANCE_META.ontime.color }}>
                  正常 {normalDoneCount}/{members.length}
                </span>
                {pending24hCount > 0 && (
                  <span className="px-2 py-1 rounded-lg whitespace-nowrap" style={{ background: ATTENDANCE_META.pending_24h.bg, color: ATTENDANCE_META.pending_24h.color }}>
                    待补 {pending24hCount}
                  </span>
                )}
                <span className="px-2 py-1 rounded-lg whitespace-nowrap" style={{ background: ATTENDANCE_META.absent.bg, color: ATTENDANCE_META.absent.color }}>
                  缺勤 {absentCount}
                </span>
              </div>
            </div>

            {/* Overall Progress Bar */}
            <div className="mb-4">
              <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-surface-3)' }}>
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.round((normalDoneCount / Math.max(1, members.length)) * 100)}%`,
                    background: 'linear-gradient(90deg, #22C55E, #E5B44A)',
                  }}
                />
              </div>
            </div>

            {activeSquadScope === 'all' ? (
              <div className="space-y-4">
                {/* 7-Squad Matrix Grid for Platoon Instructor */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {platoonMatrixCards.map(({ squad, total, normal, pending, absent, pct }) => (
                    <button
                      key={squad.id}
                      onClick={() => setActiveSquadScope(squad.id)}
                      className="text-left rounded-xl p-3 border transition-all hover:opacity-95 space-y-2"
                      style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)' }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black truncate" style={{ color: squad.color }}>
                          {squad.label}
                        </span>
                        <span className="text-xs font-mono font-black" style={{ color: pct === 100 ? 'var(--plus)' : 'var(--gold-hi)' }}>
                          {pct}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--bg-surface)' }}>
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: squad.color }} />
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span style={{ color: ATTENDANCE_META.ontime.color }}>正常 {normal}/{total}</span>
                        <div className="flex items-center gap-2">
                          {pending > 0 && <span style={{ color: ATTENDANCE_META.pending_24h.color }}>待补 {pending}</span>}
                          <span style={{ color: absent > 0 ? ATTENDANCE_META.absent.color : 'var(--text-muted)' }}>缺勤 {absent}</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                {/* Today's Abnormal / Pending Focus List (instead of 74-row wall) */}
                <div className="rounded-xl p-3 border space-y-2" style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)' }}>
                  <div className="flex items-center justify-between text-xs font-extrabold">
                    <span style={{ color: abnormalBoard.length > 0 ? 'var(--minus)' : 'var(--plus)' }}>
                      {abnormalBoard.length > 0
                        ? `今日异常 / 待补交聚焦（${abnormalBoard.length} 人）`
                        : '🎉 全排 74 人今日全部达标！'}
                    </span>
                    <button
                      onClick={() => setActiveTab('monitor')}
                      className="text-[11px] underline"
                      style={{ color: 'var(--gold-hi)' }}
                    >
                      去月度矩阵查看
                    </button>
                  </div>
                  {abnormalBoard.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                      {abnormalBoard.map(({ member, state }) => {
                        const meta = ATTENDANCE_META[state];
                        const sq = getSquadDef(member.squad_id);
                        return (
                          <button
                            key={member.id}
                            onClick={() => setActiveSquadScope(member.squad_id)}
                            className="px-2 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1"
                            style={{
                              background: meta.bg,
                              borderColor: meta.border,
                              borderStyle: state === 'pending_24h' ? 'dashed' : 'solid',
                              color: meta.color,
                            }}
                          >
                            <span className="opacity-80">{sq?.number}班</span>
                            <span>{member.name}</span>
                            <span className="text-[10px]">·{meta.short}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Compact 2-Column Class Matrix (10~11 members) */
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {squadBoard.map(({ member, today, state }) => {
                  const isMe = member.id === currentMember?.id;
                  const meta = ATTENDANCE_META[state];
                  return (
                    <div
                      key={member.id}
                      className="rounded-xl px-3 py-2.5 border flex items-center justify-between gap-2"
                      style={{
                        background: isMe ? 'var(--gold-bg)' : 'var(--bg-surface-3)',
                        borderColor: isMe ? 'var(--gold)' : 'var(--border-subtle)',
                      }}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <MemberAvatar member={member} size="sm" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1 min-w-0">
                            <span className="text-xs font-extrabold truncate">{member.name}</span>
                            {member.standing_exempt && (
                              <span
                                className="text-[9px] font-black px-1 py-0.5 rounded shrink-0"
                                style={{ background: ATTENDANCE_META.standing_done.bg, color: ATTENDANCE_META.standing_done.color }}
                              >
                                24h备案
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] truncate" style={{ color: 'var(--text-muted)' }}>
                            {member.role_label} · 专注 {today.focus_minutes}m
                          </div>
                        </div>
                      </div>

                      <span
                        className="px-2 py-0.5 rounded-md text-[10px] font-black border whitespace-nowrap shrink-0"
                        style={{
                          background: meta.bg,
                          borderColor: meta.border,
                          borderStyle: state === 'pending_24h' ? 'dashed' : 'solid',
                          color: meta.color,
                        }}
                      >
                        {meta.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Inline Open Blockers Quick Preview */}
          <div className="card-luxury p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-extrabold flex items-center gap-2">
                <MessageSquareHeart className="w-4 h-4" style={{ color: 'var(--minus)' }} />
                战友待破卡点速览（{openBlockers.length}）
              </h3>
              <button
                onClick={() => setActiveTab('reflections')}
                className="text-xs font-bold flex items-center gap-1"
                style={{ color: 'var(--gold)' }}
              >
                进入全部 <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {openBlockers.length === 0 ? (
              <div className="text-xs py-2" style={{ color: 'var(--text-muted)' }}>
                目前暂无未解决卡点，全班状态超稳！有心得或卡壳随时点上方发布。
              </div>
            ) : (
              <div className="space-y-2">
                {openBlockers.map((b) => {
                  const author = members.find((m) => m.id === b.member_id);
                  return (
                    <button
                      key={b.id}
                      onClick={() => setActiveTab('reflections')}
                      className="w-full text-left rounded-xl p-3 border transition-colors hover:border-[var(--gold)]"
                      style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)' }}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-extrabold truncate">{author?.name || '战友'}：{b.title}</span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0" style={{ background: 'var(--minus-bg)', color: 'var(--minus)' }}>
                          {b.replies.length} 条建议
                        </span>
                      </div>
                      <p className="text-[11px] line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                        {b.content}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
