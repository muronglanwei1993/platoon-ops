import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpenCheck,
  CalendarDays,
  Check,
  CheckSquare,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  LayoutGrid,
  Link2,
  Lock,
  Megaphone,
  RefreshCw,
  ShieldCheck,
  Square,
} from 'lucide-react';
import { generateRandomAccessKey, useCamp } from '../lib/store';
import { getSquadLabel, PLATOON_SQUADS, SQUAD_INFO } from '../data/campData';
import { MemberAvatar } from '../components/MemberAvatar';
import { InstructorReviewPanel } from '../components/InstructorReviewPanel';
import { InstructorNoticePanel } from '../components/InstructorNoticePanel';
import { AttendanceMatrixPanel } from '../components/AttendanceMatrixPanel';

export const MonitorView: React.FC = () => {
  const {
    allMembers,
    members,
    scheduleDays,
    selectedDate,
    getCheckin,
    upsertCheckin,
    allCheckins,
    checkins,
    allHomeworkReviews,
    currentMember,
    isInstructor,
    isCadre,
    activeSquadScope,
    setActiveSquadScope,
    cloudStatus,
    listAllMemberKeys,
    updateMemberKey,
  } = useCamp();

  const [subTab, setSubTab] = useState<'overview' | 'matrix' | 'reviews' | 'notices' | 'keys'>('overview');
  const [copiedId, setCopiedId] = useState<string>('');
  const [memberKeys, setMemberKeys] = useState<Record<string, string>>({});
  const [loadingKeys, setLoadingKeys] = useState<boolean>(false);
  const [showAllKeys, setShowAllKeys] = useState<boolean>(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [resettingId, setResettingId] = useState<string>('');
  const [keyNotice, setKeyNotice] = useState<string>('');

  const loadKeys = async () => {
    if (!isCadre) return;
    setLoadingKeys(true);
    try {
      const res = await listAllMemberKeys();
      if (res.ok) {
        setMemberKeys(res.keys);
      } else if (res.error) {
        setKeyNotice(res.error);
      }
    } finally {
      setLoadingKeys(false);
    }
  };

  useEffect(() => {
    if (isCadre) {
      loadKeys();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCadre, cloudStatus, members.length]);

  const getCleanBaseUrl = () => {
    const u = new URL(window.location.href);
    u.searchParams.delete('key');
    return u.toString();
  };

  const buildMemberMagicUrl = (key: string) => {
    const u = new URL(window.location.href);
    u.searchParams.set('key', key);
    return u.toString();
  };

  const handleCopyMemberInvite = async (memberId: string, name: string) => {
    const k = memberKeys[memberId];
    if (!k) return;
    const baseUrl = getCleanBaseUrl();
    const magicUrl = buildMemberMagicUrl(k);
    const text = [
      `【${SQUAD_INFO.unit} · ${SQUAD_INFO.className}】你的专属作战台登录密钥来啦 🔑`,
      `战友：${name}`,
      `专属 KEY：${k}`,
      `方式一（点开自动登录）：${magicUrl}`,
      `方式二（打开网址输入 KEY）：${baseUrl}`,
      `💡 首次登录后本机自动记住身份，进入后可自定义头像/昵称/个人 KEY（切勿外传给他人哦～）`,
    ].join('\n');
    await navigator.clipboard.writeText(text);
    setCopiedId(`dm_${memberId}`);
    setKeyNotice(`已复制「${name}」的私发登录话术，直接粘贴到微信私聊发送即可！`);
    setTimeout(() => setCopiedId(''), 2200);
  };

  const handleCopyMemberLink = async (memberId: string, name: string) => {
    const k = memberKeys[memberId];
    if (!k) return;
    await navigator.clipboard.writeText(buildMemberMagicUrl(k));
    setCopiedId(`link_${memberId}`);
    setKeyNotice(`已复制「${name}」的一键直登链接！`);
    setTimeout(() => setCopiedId(''), 2200);
  };

  const handleCopyAllKeys = async () => {
    const baseUrl = getCleanBaseUrl();
    const lines = [
      `【${SQUAD_INFO.unit} · ${SQUAD_INFO.className}】全班 ${members.length} 人专属登录 KEY 汇总表（仅班委留存）`,
      `登录网址：${baseUrl}`,
      '',
      ...members.map((m, idx) => `${idx + 1}. ${m.name}（${m.role_label}）：${memberKeys[m.id] || '未分配'}`),
    ];
    await navigator.clipboard.writeText(lines.join('\n'));
    setCopiedId('all_keys');
    setKeyNotice(`已复制全班 ${members.length} 人 KEY 汇总表！`);
    setTimeout(() => setCopiedId(''), 2200);
  };

  const handleResetKey = async (memberId: string, name: string) => {
    if (!window.confirm(`确认重置「${name}」的专属 KEY？\n重置后 Ta 之前的旧 KEY 和旧设备登录态将立即失效。`)) {
      return;
    }
    setResettingId(memberId);
    setKeyNotice('');
    try {
      const fresh = generateRandomAccessKey();
      const res = await updateMemberKey(memberId, fresh);
      if (res.ok && res.accessKey) {
        setMemberKeys((prev) => ({ ...prev, [memberId]: res.accessKey! }));
        setRevealedIds((prev) => ({ ...prev, [memberId]: true }));
        setKeyNotice(`已为「${name}」重置新 KEY：${res.accessKey}（旧 KEY 已失效）`);
      } else {
        setKeyNotice(res.error || '重置失败');
      }
    } finally {
      setResettingId('');
    }
  };

  const todayPlan = useMemo(
    () => scheduleDays.find((d) => d.date_key === selectedDate) || null,
    [scheduleDays, selectedDate]
  );

  const radarRows = useMemo(() => {
    return members.map((m) => {
      const ck = getCheckin(m.id, selectedDate);
      const totalAttend = checkins.filter((c) => c.member_id === m.id && c.attended).length;
      const risk = !ck.attended || !ck.homework_done;
      return { member: m, ck, totalAttend, risk };
    });
  }, [members, selectedDate, getCheckin, checkins]);

  const monitorName = members.find((m) => m.role === 'monitor')?.name || '班长';
  const deputyName = members.find((m) => m.role === 'deputy')?.name || '副班长';

  const missingAttend = radarRows.filter((r) => !r.ck.attended).map((r) => `@${r.member.name}`);
  const missingHw = radarRows.filter((r) => !r.ck.homework_done).map((r) => `@${r.member.name}`);
  const doneList = radarRows.filter((r) => r.ck.attended && r.ck.homework_done).map((r) => r.member.name);

  const templates = [
    {
      id: 'morning',
      title: '08:00 晨间唤醒任务卡',
      tag: '每日必发',
      body: [
        `早安【${SQUAD_INFO.unit} · ${SQUAD_INFO.className}】各位战友！🔥`,
        `今日日期：${selectedDate}${todayPlan ? `（${todayPlan.week_code} · ${todayPlan.weekday}）` : ''}`,
        todayPlan
          ? `1️⃣ 今日主题：${todayPlan.title}｜${todayPlan.topic}\n   内容重点：${todayPlan.detail}`
          : '1️⃣ 今日主题：保持每日刻意练习节奏',
        `2️⃣ 今日作业：${todayPlan?.homework || '特种兵日记'}（${todayPlan?.reviewer || '班长点评'}）`,
        todayPlan?.is_big_class
          ? '🚨 重点提醒：今天是【大课作业高压日】，漏交重扣 -10 分，冲优秀直接 +5 分，务必优先交付！'
          : '3️⃣ 行动口令：先完成晨间出勤打卡，留出 40 分钟套模型输出！',
        `我先打个样已打卡！${SQUAD_INFO.fullName}，今天全班继续稳拿满分！💪`,
      ].join('\n'),
    },
    {
      id: 'evening',
      title: '19:30 截单扫雷催交（自动提取未交名单）',
      tag: `待跟进 ${missingHw.length} 人`,
      body: [
        `【${SQUAD_INFO.className}】${selectedDate} 晚间进度播报 ⏰`,
        `✅ 目前已有 ${doneList.length}/${members.length} 位战友双完成出勤+作业${doneList.length > 0 ? `（点赞 ${doneList.slice(0, 3).join('、')} 等战友超稳输出！）` : ''}。`,
        missingAttend.length > 0 ? `📌 还未出勤打卡：${missingAttend.join(' ')}` : '🎉 全员出勤打卡已达成 100%！',
        missingHw.length > 0
          ? `📝 还未提交今日作业（${todayPlan?.homework || '特种兵日记'}）：${missingHw.join(' ')}\n抓紧最后时间，先用 10 分钟按模板交一版保不断链，守住不扣分底线，咱们一个都不掉队！🚀`
          : `🏆 全员作业 100% 交付完毕，${SQUAD_INFO.className}太猛了！`,
      ].join('\n'),
    },
    {
      id: 'bigclass',
      title: '大课日高压红线预警（防 -10 必发）',
      tag: '大课日专属',
      body: [
        `🚨【${SQUAD_INFO.className} · 大课作业终极提醒】各位战友注意！`,
        `大课作业「${todayPlan?.topic || '月度核心大课作业'}」即将截单：`,
        `• 漏交直接重扣 -10 分（相当于白拿一个周 PK 第一名！）`,
        `• 结合真实案例认真精修交付，冲优秀大课作业直接 +5 分！`,
        missingHw.length > 0
          ? `目前还差这几位战友：${missingHw.join(' ')}，写的时候卡壳随时私聊我和副班长 ${deputyName}，我们陪你改完交上去！🔥`
          : '目前全班已全部提交完毕，准备冲刺优秀大课作业！🔥',
      ].join('\n'),
    },
  ];

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(''), 2200);
  };

  const platoonSquadStats = useMemo(() => {
    return PLATOON_SQUADS.map((sq) => {
      const sqMembers = allMembers.filter((m) => m.role !== 'instructor' && m.squad_id === sq.id);
      const attended = sqMembers.filter((m) =>
        allCheckins.some((c) => c.member_id === m.id && c.date_key === selectedDate && c.attended)
      ).length;
      const hwDone = sqMembers.filter((m) =>
        allCheckins.some((c) => c.member_id === m.id && c.date_key === selectedDate && c.homework_done)
      ).length;
      const reviewed = sqMembers.filter((m) =>
        allHomeworkReviews.some((r) => r.member_id === m.id && r.date_key === selectedDate)
      ).length;
      return { squad: sq, total: sqMembers.length, attended, hwDone, reviewed };
    });
  }, [allMembers, allCheckins, allHomeworkReviews, selectedDate]);

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="card-luxury p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
        <div className="min-w-0">
          <div className="text-[11px] font-bold tracking-[0.18em] mb-1" style={{ color: 'var(--gold)' }}>
            {isInstructor ? 'PLATOON COMMAND · 1连5排教官总控台' : 'COMMAND CONSOLE · 本班督导系统'}
          </div>
          <h2 className="text-lg sm:text-xl font-black flex items-center gap-2 flex-wrap font-skin-heading">
            <ShieldCheck className="w-5 h-5 shrink-0" style={{ color: 'var(--gold)' }} />
            <span>
              {isInstructor
                ? `${SQUAD_INFO.unit} · ${SQUAD_INFO.instructor}教官总控台`
                : `${getSquadLabel(activeSquadScope)} · 班长督导面板`}
            </span>
            <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-lg" style={{ background: 'var(--gold-bg)', color: 'var(--gold-hi)' }}>
              {selectedDate}
            </span>
          </h2>
          <p className="text-xs mt-1.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            当前登录：{currentMember?.name}（{currentMember?.role_label}）·{' '}
            {isInstructor
              ? '拥有全排 7 班总览、作业点评、发布排规通知与全排密钥管理权限'
              : isCadre
              ? `已开启 ${getSquadLabel(activeSquadScope)} 完整带班代勾、催交话术与本班密钥权限`
              : `当前为本班预览模式，班长 ${monitorName} 与副班长 ${deputyName} 可实时协同`}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex gap-2.5 text-xs font-bold w-full sm:w-auto">
          <div className="card-inset rounded-xl px-3.5 py-2 text-center">
            <div className="text-lg font-black" style={{ color: 'var(--plus)' }}>
              {members.length - missingAttend.length}/{members.length}
            </div>
            <div className="whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>今日已出勤</div>
          </div>
          <div className="card-inset rounded-xl px-3.5 py-2 text-center">
            <div className="text-lg font-black" style={{ color: missingHw.length > 0 ? 'var(--minus)' : 'var(--plus)' }}>
              {missingHw.length} 人
            </div>
            <div className="whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>待交作业</div>
          </div>
        </div>
      </div>

      {/* Sub-Navigation Tabs (Instructor gets 5 tabs; Class Cadres get 2 tabs including Monthly Matrix) */}
      {(isInstructor || isCadre) && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {(isInstructor
            ? ([
                { id: 'overview', label: '全排7班总览 & 雷达', icon: LayoutGrid },
                { id: 'matrix', label: `月度出勤矩阵 (${members.length}人)`, icon: CalendarDays },
                { id: 'reviews', label: '作业点评（方案B）', icon: Award },
                { id: 'notices', label: '排规与通知管理', icon: BookOpenCheck },
                { id: 'keys', label: '全排密钥库', icon: KeyRound },
              ] as const)
            : ([
                { id: 'overview', label: '本班每日雷达 & 密钥', icon: LayoutGrid },
                { id: 'matrix', label: `本班月度矩阵 & 24h备案`, icon: CalendarDays },
              ] as const)
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSubTab(tab.id)}
                className="px-3.5 py-2 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap transition-all"
                style={{
                  background: active ? 'var(--gold-bg)' : 'var(--bg-surface)',
                  borderColor: active ? 'var(--gold)' : 'var(--border-subtle)',
                  color: active ? 'var(--gold-hi)' : 'var(--text-secondary)',
                }}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Sub-Tab: Monthly 74-Member Attendance Matrix & 365-Day Heatmap */}
      {subTab === 'matrix' && <AttendanceMatrixPanel />}

      {/* Instructor Sub-Tab: Homework Reviews (Plan B) */}
      {isInstructor && subTab === 'reviews' && <InstructorReviewPanel />}

      {/* Instructor Sub-Tab: Rules & Notices Management */}
      {isInstructor && subTab === 'notices' && <InstructorNoticePanel />}

      {/* Instructor 7-Squad Comparison Matrix (shown on overview) */}
      {isInstructor && subTab === 'overview' && (
        <div className="card-luxury p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-base font-extrabold">1连5排 · 7 个班实时战况对比（点击班级一键聚焦）</h3>
            {activeSquadScope !== 'all' && (
              <button
                onClick={() => setActiveSquadScope('all')}
                className="text-xs font-bold underline"
                style={{ color: 'var(--gold-hi)' }}
              >
                返回全排 7 班总览
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {platoonSquadStats.map(({ squad, total, attended, hwDone, reviewed }) => {
              const isSelected = activeSquadScope === squad.id;
              const hwPct = total > 0 ? Math.round((hwDone / total) * 100) : 0;
              return (
                <button
                  key={squad.id}
                  onClick={() => setActiveSquadScope(isSelected ? 'all' : squad.id)}
                  className="text-left rounded-xl p-3 border transition-all hover:opacity-95 space-y-2"
                  style={{
                    background: isSelected ? 'var(--gold-bg)' : 'var(--bg-surface-3)',
                    borderColor: isSelected ? 'var(--gold)' : 'var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-black truncate" style={{ color: squad.color }}>
                      {squad.label}
                    </span>
                    <span className="text-[10px] font-mono font-bold" style={{ color: 'var(--text-muted)' }}>
                      {total}人
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 text-center text-[11px]">
                    <div className="rounded-lg py-1" style={{ background: 'var(--bg-surface)' }}>
                      <div className="font-black" style={{ color: 'var(--plus)' }}>{attended}/{total}</div>
                      <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>出勤</div>
                    </div>
                    <div className="rounded-lg py-1" style={{ background: 'var(--bg-surface)' }}>
                      <div className="font-black" style={{ color: hwPct === 100 && total > 0 ? 'var(--plus)' : 'var(--gold-hi)' }}>
                        {hwDone}/{total}
                      </div>
                      <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>作业</div>
                    </div>
                    <div className="rounded-lg py-1" style={{ background: 'var(--bg-surface)' }}>
                      <div className="font-black" style={{ color: 'var(--text-primary)' }}>{reviewed}</div>
                      <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>已点评</div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Member Radar Matrix (shown on overview) */}
      {subTab === 'overview' && (
      <div className="card-luxury p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 mb-4">
          <h3 className="text-base font-extrabold">{members.length} 位战友每日作战雷达</h3>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            班委支持一键代勾同步 · 点按钮即更新云端状态
          </span>
        </div>

        {/* Mobile Card Stack (< md): Zero crushed columns! */}
        <div className="md:hidden space-y-2.5">
          {radarRows.map(({ member, ck, totalAttend, risk }) => (
            <div key={member.id} className="card-inset rounded-xl p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <MemberAvatar member={member} size="sm" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-extrabold truncate">{member.name}</span>
                      <span
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded whitespace-nowrap shrink-0"
                        style={{
                          background: member.role !== 'member' ? 'var(--gold-bg)' : 'var(--bg-surface)',
                          color: member.role !== 'member' ? 'var(--gold-hi)' : 'var(--text-muted)',
                        }}
                      >
                        {member.role_label}
                      </span>
                    </div>
                    <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                      今日专注 {ck.focus_minutes}m · 累计出勤 {totalAttend} 天
                    </div>
                  </div>
                </div>
                {risk ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold whitespace-nowrap shrink-0" style={{ background: 'var(--minus-bg)', color: 'var(--minus)' }}>
                    <AlertTriangle className="w-3 h-3 shrink-0" /> 待跟进
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-md text-[11px] font-bold whitespace-nowrap shrink-0" style={{ background: 'var(--plus-bg)', color: 'var(--plus)' }}>
                    已稳态
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => upsertCheckin(member.id, selectedDate, { attended: !ck.attended })}
                  className="py-2 px-2 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                  style={{
                    background: ck.attended ? 'var(--plus-bg)' : 'var(--bg-surface)',
                    borderColor: ck.attended ? 'var(--plus)' : 'var(--border-subtle)',
                    color: ck.attended ? 'var(--plus)' : 'var(--text-secondary)',
                  }}
                >
                  {ck.attended ? <CheckSquare className="w-3.5 h-3.5 shrink-0" /> : <Square className="w-3.5 h-3.5 shrink-0" />}
                  出勤
                </button>
                <button
                  onClick={() => upsertCheckin(member.id, selectedDate, { homework_done: !ck.homework_done })}
                  className="py-2 px-2 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                  style={{
                    background: ck.homework_done ? 'var(--gold-bg)' : 'var(--bg-surface)',
                    borderColor: ck.homework_done ? 'var(--gold)' : 'var(--border-subtle)',
                    color: ck.homework_done ? 'var(--gold-hi)' : 'var(--text-secondary)',
                  }}
                >
                  {ck.homework_done ? <CheckSquare className="w-3.5 h-3.5 shrink-0" /> : <Square className="w-3.5 h-3.5 shrink-0" />}
                  作业
                </button>
                <button
                  onClick={() => upsertCheckin(member.id, selectedDate, { declaration_done: !ck.declaration_done })}
                  className="py-2 px-2 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                  style={{
                    background: ck.declaration_done ? 'var(--gold-bg)' : 'var(--bg-surface)',
                    borderColor: ck.declaration_done ? 'var(--gold)' : 'var(--border-subtle)',
                    color: ck.declaration_done ? 'var(--gold-hi)' : 'var(--text-secondary)',
                  }}
                >
                  {ck.declaration_done ? <CheckSquare className="w-3.5 h-3.5 shrink-0" /> : <Square className="w-3.5 h-3.5 shrink-0" />}
                  宣言
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Precision Table (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b text-left whitespace-nowrap" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
                <th className="py-2 pr-3">战友</th>
                <th className="py-2 px-2 text-center">今日出勤</th>
                <th className="py-2 px-2 text-center">今日作业</th>
                <th className="py-2 px-2 text-center">宣言晨读</th>
                <th className="py-2 px-2 text-right">今日专注</th>
                <th className="py-2 px-2 text-right">累计出勤</th>
                <th className="py-2 pl-3 text-right">状态提醒</th>
              </tr>
            </thead>
            <tbody>
              {radarRows.map(({ member, ck, totalAttend, risk }) => (
                <tr key={member.id} className="border-b whitespace-nowrap" style={{ borderColor: 'var(--border-subtle)' }}>
                  <td className="py-2.5 pr-3 font-bold">
                    <div className="flex items-center gap-2">
                      <MemberAvatar member={member} size="xs" />
                      <span>{member.name}</span>
                      <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {member.role_label}
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-center">
                    <button
                      onClick={() => upsertCheckin(member.id, selectedDate, { attended: !ck.attended })}
                      className="inline-flex items-center justify-center"
                    >
                      {ck.attended ? (
                        <CheckSquare className="w-4 h-4" style={{ color: 'var(--plus)' }} />
                      ) : (
                        <Square className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
                      )}
                    </button>
                  </td>
                  <td className="py-2.5 px-2 text-center">
                    <button
                      onClick={() => upsertCheckin(member.id, selectedDate, { homework_done: !ck.homework_done })}
                      className="inline-flex items-center justify-center"
                    >
                      {ck.homework_done ? (
                        <CheckSquare className="w-4 h-4" style={{ color: 'var(--gold-hi)' }} />
                      ) : (
                        <Square className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
                      )}
                    </button>
                  </td>
                  <td className="py-2.5 px-2 text-center">
                    <button
                      onClick={() => upsertCheckin(member.id, selectedDate, { declaration_done: !ck.declaration_done })}
                      className="inline-flex items-center justify-center"
                    >
                      {ck.declaration_done ? (
                        <CheckSquare className="w-4 h-4" style={{ color: 'var(--gold)' }} />
                      ) : (
                        <Square className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
                      )}
                    </button>
                  </td>
                  <td className="py-2.5 px-2 text-right font-semibold">{ck.focus_minutes}m</td>
                  <td className="py-2.5 px-2 text-right font-bold">{totalAttend} 天</td>
                  <td className="py-2.5 pl-3 text-right">
                    {risk ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-bold" style={{ background: 'var(--minus-bg)', color: 'var(--minus)' }}>
                        <AlertTriangle className="w-3 h-3" /> 待跟进
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-md font-bold" style={{ background: 'var(--plus-bg)', color: 'var(--plus)' }}>
                        已稳态
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Per-Member Exclusive KEY Vault (Cadre Only) */}
      {((!isInstructor && subTab === 'overview') || (isInstructor && subTab === 'keys')) && (
      <div className="card-luxury rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5 mb-4">
          <div>
            <h3 className="text-base font-extrabold flex items-center gap-2">
              <KeyRound className="w-4 h-4" style={{ color: 'var(--gold)' }} />
              全班 {members.length} 人专属登录 KEY 密钥库（一人一密）
            </h3>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              每位战友独立 KEY，点「复制私发」直接一对一发微信；重置后旧 KEY 立即失效
            </p>
          </div>
          {isCadre && (
            <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
              <button
                onClick={() => setShowAllKeys((v) => !v)}
                className="px-3 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 whitespace-nowrap"
                style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-surface-3)' }}
              >
                {showAllKeys ? <EyeOff className="w-3.5 h-3.5 shrink-0" /> : <Eye className="w-3.5 h-3.5 shrink-0" />}
                {showAllKeys ? '隐藏全部' : '显示全部'}
              </button>
              <button
                onClick={handleCopyAllKeys}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  copiedId === 'all_keys' ? '' : 'btn-skin-primary'
                }`}
                style={
                  copiedId === 'all_keys'
                    ? { background: 'var(--plus-bg)', color: 'var(--plus)' }
                    : undefined
                }
              >
                {copiedId === 'all_keys' ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Copy className="w-3.5 h-3.5 shrink-0" />}
                {copiedId === 'all_keys' ? '已复制汇总' : '复制汇总表'}
              </button>
            </div>
          )}
        </div>

        {!isCadre ? (
          <div
            className="rounded-xl p-5 text-center border text-xs flex flex-col items-center gap-2"
            style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
          >
            <Lock className="w-5 h-5" style={{ color: 'var(--gold)' }} />
            <div className="font-bold" style={{ color: 'var(--text-secondary)' }}>
              全班密钥库仅限班长（{monitorName}）与副班长（{deputyName}）查看与管理
            </div>
            <div>如需查看或修改自己的专属 KEY，请点击左下角（手机端左上角）个人头像进入「战友个人资料」。</div>
          </div>
        ) : (
          <>
            {keyNotice && (
              <div
                className="mb-3 rounded-xl px-3.5 py-2 text-xs font-bold"
                style={{ background: 'var(--gold-bg)', color: 'var(--gold-hi)' }}
              >
                {keyNotice}
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {members.map((m) => {
                const k = memberKeys[m.id] || '';
                const visible = showAllKeys || !!revealedIds[m.id];
                return (
                  <div
                    key={m.id}
                    className="card-inset rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MemberAvatar member={m} size="sm" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-extrabold truncate">{m.name}</span>
                          <span
                            className="text-[10px] font-bold px-1.5 py-0.5 rounded whitespace-nowrap shrink-0"
                            style={{
                              background: m.role !== 'member' ? 'var(--gold-bg)' : 'var(--bg-surface)',
                              color: m.role !== 'member' ? 'var(--gold-hi)' : 'var(--text-muted)',
                            }}
                          >
                            {m.role_label}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <code
                            className="text-xs font-mono font-bold tracking-[0.1em] px-2 py-0.5 rounded"
                            style={{ background: 'var(--bg-surface)', color: 'var(--gold-hi)' }}
                          >
                            {loadingKeys && !k ? '读取中...' : visible ? k || '未分配' : `${SQUAD_INFO.keyPrefix}-••••••`}
                          </code>
                          <button
                            type="button"
                            onClick={() => setRevealedIds((prev) => ({ ...prev, [m.id]: !prev[m.id] }))}
                            className="p-1 rounded opacity-70 hover:opacity-100"
                            title={visible ? '隐藏 KEY' : '查看 KEY'}
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 w-full sm:w-auto pt-1 sm:pt-0">
                      <button
                        type="button"
                        disabled={!k}
                        onClick={() => handleCopyMemberInvite(m.id, m.name)}
                        className="flex-1 sm:flex-none px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold border flex items-center justify-center gap-1 whitespace-nowrap"
                        style={{
                          background: copiedId === `dm_${m.id}` ? 'var(--plus-bg)' : 'var(--gold-bg)',
                          borderColor: copiedId === `dm_${m.id}` ? 'var(--plus)' : 'var(--border-strong)',
                          color: copiedId === `dm_${m.id}` ? 'var(--plus)' : 'var(--gold-hi)',
                        }}
                      >
                        {copiedId === `dm_${m.id}` ? <Check className="w-3 h-3 shrink-0" /> : <Copy className="w-3 h-3 shrink-0" />}
                        {copiedId === `dm_${m.id}` ? '已复制' : '复制私发'}
                      </button>
                      <button
                        type="button"
                        disabled={!k}
                        onClick={() => handleCopyMemberLink(m.id, m.name)}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border flex items-center justify-center gap-1 whitespace-nowrap shrink-0"
                        title="复制专属一键直登链接"
                        style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-surface)' }}
                      >
                        {copiedId === `link_${m.id}` ? <Check className="w-3 h-3 shrink-0" style={{ color: 'var(--plus)' }} /> : <Link2 className="w-3 h-3 shrink-0" />}
                        直登
                      </button>
                      <button
                        type="button"
                        disabled={resettingId === m.id}
                        onClick={() => handleResetKey(m.id, m.name)}
                        className="p-1.5 rounded-lg border shrink-0"
                        title="重置为新的随机 KEY（旧 KEY 立即失效）"
                        style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-surface)', color: 'var(--text-muted)' }}
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${resettingId === m.id ? 'animate-spin' : ''}`} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
      )}

      {/* 3 Smart Auto-Populated WeChat Group Broadcasts */}
      {subTab === 'overview' && (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {templates.map((tpl) => (
          <div key={tpl.id} className="card-luxury rounded-2xl p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="text-sm font-extrabold flex items-center gap-1.5">
                  <Megaphone className="w-4 h-4" style={{ color: 'var(--gold)' }} />
                  {tpl.title}
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0" style={{ background: 'var(--gold-bg)', color: 'var(--gold-hi)' }}>
                  {tpl.tag}
                </span>
              </div>
              <pre
                className="text-xs leading-relaxed whitespace-pre-wrap rounded-xl p-3 mb-3 border font-sans"
                style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
              >
                {tpl.body}
              </pre>
            </div>
            <button
              onClick={() => handleCopy(tpl.id, tpl.body)}
              className="w-full py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 border"
              style={{
                background: copiedId === tpl.id ? 'var(--plus-bg)' : 'var(--gold-bg)',
                borderColor: copiedId === tpl.id ? 'var(--plus)' : 'var(--border-strong)',
                color: copiedId === tpl.id ? 'var(--plus)' : 'var(--gold-hi)',
              }}
            >
              {copiedId === tpl.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedId === tpl.id ? '已复制，直接发微信群！' : '一键复制发群话术'}
            </button>
          </div>
        ))}
      </div>
      )}
    </div>
  );
};
