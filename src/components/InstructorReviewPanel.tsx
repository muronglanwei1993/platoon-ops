import React, { useMemo, useState } from 'react';
import { Award, Check, Copy, Edit3, Sparkles, Star, Trash2 } from 'lucide-react';
import { useCamp } from '../lib/store';
import { getSquadDef, getSquadLabel, SQUAD_INFO } from '../data/campData';
import { MemberAvatar } from './MemberAvatar';
import type { ReviewGrade } from '../types';

const QUICK_COMMENTS: Record<ReviewGrade, string[]> = {
  excellent: [
    '结构清晰、结合自身真实案例，行动点具体可落地，评为今日优秀作业！',
    '输出深度很足，逻辑闭环完整，值得全排战友借鉴复盘！',
  ],
  good: [
    '已完成核心动作，节奏很稳！建议下次再补充 1 条明天立刻落地的具体行动点。',
    '思路清楚、表达流畅，继续保持每日不断链！',
  ],
  improve: [
    '内容偏泛，建议结合自己本周一个真实卡点拆深一层，明天迭代一版！',
    '字数/结构偏简略，按今日模型框架补齐“结论+案例+行动”三段会更有收获。',
  ],
};

export const InstructorReviewPanel: React.FC = () => {
  const {
    members,
    allMembers,
    activeSquadScope,
    selectedDate,
    getCheckin,
    homeworkReviews,
    allHomeworkReviews,
    upsertHomeworkReview,
    deleteHomeworkReview,
  } = useCamp();

  const [filterMode, setFilterMode] = useState<'all' | 'unreviewed' | 'excellent'>('all');
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [grade, setGrade] = useState<ReviewGrade>('excellent');
  const [comment, setComment] = useState<string>('');
  const [pointsAwarded, setPointsAwarded] = useState<number>(2);
  const [syncTactical, setSyncTactical] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [copiedDigest, setCopiedDigest] = useState<boolean>(false);

  const dayReviewsMap = useMemo(() => {
    const map = new Map<string, (typeof homeworkReviews)[number]>();
    for (const r of homeworkReviews) {
      if (r.date_key === selectedDate) {
        map.set(r.member_id, r);
      }
    }
    return map;
  }, [homeworkReviews, selectedDate]);

  const rows = useMemo(() => {
    return members
      .map((m) => {
        const ck = getCheckin(m.id, selectedDate);
        const review = dayReviewsMap.get(m.id) || null;
        return { member: m, ck, review };
      })
      .filter((row) => {
        if (filterMode === 'unreviewed') return !row.review;
        if (filterMode === 'excellent') return row.review?.grade === 'excellent';
        return true;
      });
  }, [members, getCheckin, selectedDate, dayReviewsMap, filterMode]);

  const reviewedCount = useMemo(
    () => members.filter((m) => dayReviewsMap.has(m.id)).length,
    [members, dayReviewsMap]
  );
  const excellentCount = useMemo(
    () => members.filter((m) => dayReviewsMap.get(m.id)?.grade === 'excellent').length,
    [members, dayReviewsMap]
  );

  const openEditor = (memberId: string) => {
    const existing = dayReviewsMap.get(memberId);
    setEditingMemberId(memberId);
    if (existing) {
      setGrade(existing.grade);
      setComment(existing.comment);
      setPointsAwarded(existing.points_awarded);
      setSyncTactical(false); // 已有记录修改时不重复加分
    } else {
      setGrade('excellent');
      setComment('');
      setPointsAwarded(2);
      setSyncTactical(true);
    }
  };

  const handleGradeChange = (nextGrade: ReviewGrade) => {
    setGrade(nextGrade);
    if (nextGrade === 'excellent') {
      setPointsAwarded(2);
    } else {
      setPointsAwarded(0);
    }
  };

  const handleSave = async (memberId: string, squadId: string) => {
    if (!comment.trim()) return;
    setSaving(true);
    try {
      await upsertHomeworkReview({
        member_id: memberId,
        squad_id: squadId,
        date_key: selectedDate,
        grade,
        comment,
        points_awarded: grade === 'excellent' ? pointsAwarded : 0,
        syncTacticalPoints: syncTactical && grade === 'excellent' && pointsAwarded > 0,
      });
      setEditingMemberId(null);
    } finally {
      setSaving(false);
    }
  };

  const handleCopyPlatoonDigest = async () => {
    const dayExcellent = allHomeworkReviews.filter(
      (r) => r.date_key === selectedDate && r.grade === 'excellent'
    );
    const lines = [
      `🏆【${SQUAD_INFO.unit} · ${selectedDate} 优秀作业播报】`,
      `点评教官：${SQUAD_INFO.instructor}`,
      '',
      ...(dayExcellent.length > 0
        ? dayExcellent.map((r, idx) => {
            const m = allMembers.find((x) => x.id === r.member_id);
            const sq = getSquadDef(r.squad_id)?.label || r.squad_id;
            return `${idx + 1}. 【${sq}】${m?.name || '战友'}（+${r.points_awarded}分）\n   💬 教官点评：${r.comment}`;
          })
        : ['今日暂未录入优秀作业点评。']),
      '',
      `🔥 ${SQUAD_INFO.unit} 7 个班齐头并进，${SQUAD_INFO.fullName}！`,
    ];
    await navigator.clipboard.writeText(lines.join('\n'));
    setCopiedDigest(true);
    setTimeout(() => setCopiedDigest(false), 2200);
  };

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="card-luxury p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h3 className="text-base font-black flex items-center gap-2">
            <Award className="w-5 h-5" style={{ color: 'var(--gold)' }} />
            <span>教官作业点评台（方案 B · 群/星球交作业，作战台记点评与评优）</span>
          </h3>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
            当前视野：{getSquadLabel(activeSquadScope)} · 日期 {selectedDate} · 已点评{' '}
            <strong style={{ color: 'var(--gold-hi)' }}>{reviewedCount}/{members.length}</strong> 人 · 优秀作业{' '}
            <strong style={{ color: 'var(--plus)' }}>{excellentCount}</strong> 份
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl border" style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)' }}>
            {(
              [
                { id: 'all', label: `全部(${members.length})` },
                { id: 'unreviewed', label: `待点评(${members.length - reviewedCount})` },
                { id: 'excellent', label: `优秀(${excellentCount})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                onClick={() => setFilterMode(f.id)}
                className="px-2.5 py-1 rounded-lg text-xs font-bold transition-all"
                style={{
                  background: filterMode === f.id ? 'var(--gold-bg)' : 'transparent',
                  color: filterMode === f.id ? 'var(--gold-hi)' : 'var(--text-muted)',
                }}
              >
                {f.label}
              </button>
            ))}
          </div>

          <button
            onClick={handleCopyPlatoonDigest}
            className="px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 btn-skin-primary"
          >
            {copiedDigest ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedDigest ? '已复制全排优秀播报' : '一键复制全排优秀作业播报'}
          </button>
        </div>
      </div>

      {/* Member Review Cards */}
      <div className="space-y-2.5">
        {rows.length === 0 ? (
          <div className="card-luxury p-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            当前筛选条件下暂无战友记录
          </div>
        ) : (
          rows.map(({ member, ck, review }) => {
            const sq = getSquadDef(member.squad_id);
            const isEditing = editingMemberId === member.id;
            return (
              <div key={member.id} className="card-luxury p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <MemberAvatar member={member} size="md" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-black">{member.name}</span>
                        <span
                          className="text-[10px] font-extrabold px-2 py-0.5 rounded-md"
                          style={{ background: 'var(--bg-surface-3)', color: sq?.color || 'var(--gold-hi)' }}
                        >
                          {sq?.label || member.squad_id}
                        </span>
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded-md"
                          style={{
                            background: ck.homework_done ? 'var(--plus-bg)' : 'var(--minus-bg)',
                            color: ck.homework_done ? 'var(--plus)' : 'var(--minus)',
                          }}
                        >
                          {ck.homework_done ? '已勾交作业' : '未勾交作业'}
                        </span>
                        {review && (
                          <span
                            className="text-[10px] font-black px-2 py-0.5 rounded-full"
                            style={{
                              background:
                                review.grade === 'excellent'
                                  ? 'var(--gold-bg)'
                                  : review.grade === 'improve'
                                  ? 'var(--minus-bg)'
                                  : 'var(--plus-bg)',
                              color:
                                review.grade === 'excellent'
                                  ? 'var(--gold-hi)'
                                  : review.grade === 'improve'
                                  ? 'var(--minus)'
                                  : 'var(--plus)',
                            }}
                          >
                            {review.grade === 'excellent'
                              ? `⭐ 优秀作业${review.points_awarded > 0 ? ` +${review.points_awarded}分` : ''}`
                              : review.grade === 'improve'
                              ? '⚠️ 需打磨'
                              : '✅ 已阅达标'}
                          </span>
                        )}
                      </div>
                      {ck.journal_note && (
                        <div className="text-[11px] mt-1 truncate" style={{ color: 'var(--text-muted)' }}>
                          当日日记：{ck.journal_note}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => (isEditing ? setEditingMemberId(null) : openEditor(member.id))}
                      className="px-3 py-1.5 rounded-xl border text-xs font-extrabold flex items-center gap-1.5"
                      style={{
                        background: isEditing ? 'var(--bg-surface-3)' : 'var(--gold-bg)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--gold-hi)',
                      }}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      {isEditing ? '收起' : review ? '修改点评' : '写点评'}
                    </button>
                    {review && !isEditing && (
                      <button
                        onClick={() => deleteHomeworkReview(review.id)}
                        title="删除此条点评"
                        className="p-1.5 rounded-xl border hover:opacity-80"
                        style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--minus)' }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Existing Review Display */}
                {review && !isEditing && (
                  <div
                    className="rounded-xl px-3.5 py-2.5 border text-xs leading-relaxed"
                    style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                  >
                    <span className="font-black mr-1.5" style={{ color: 'var(--gold-hi)' }}>
                      {review.reviewer_name}教官点评：
                    </span>
                    {review.comment}
                  </div>
                )}

                {/* Inline Review Editor */}
                {isEditing && (
                  <div
                    className="rounded-xl p-3.5 border space-y-3"
                    style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-strong)' }}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>评级：</span>
                      {(
                        [
                          { id: 'excellent', label: '⭐ 优秀作业 (+2分)' },
                          { id: 'good', label: '✅ 已阅达标' },
                          { id: 'improve', label: '⚠️ 需打磨' },
                        ] as const
                      ).map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => handleGradeChange(g.id)}
                          className="px-2.5 py-1 rounded-lg border text-xs font-extrabold"
                          style={{
                            background: grade === g.id ? 'var(--gold-bg)' : 'var(--bg-surface)',
                            borderColor: grade === g.id ? 'var(--gold)' : 'var(--border-subtle)',
                            color: grade === g.id ? 'var(--gold-hi)' : 'var(--text-secondary)',
                          }}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-bold flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                        <Sparkles className="w-3 h-3" /> 快捷评语：
                      </span>
                      {QUICK_COMMENTS[grade].map((tpl, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setComment(tpl)}
                          className="px-2 py-0.5 rounded-md border text-[11px] hover:opacity-90"
                          style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                        >
                          模板 {idx + 1}
                        </button>
                      ))}
                    </div>

                    <textarea
                      rows={3}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder={`输入给 ${member.name} 的作业点评（保存后战友登录立即可见）...`}
                      className="w-full rounded-xl p-3 text-xs border outline-none resize-none"
                      style={{
                        background: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }}
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {grade === 'excellent' ? (
                        <label className="flex items-center gap-2 text-xs font-bold cursor-pointer" style={{ color: 'var(--gold-hi)' }}>
                          <input
                            type="checkbox"
                            checked={syncTactical}
                            onChange={(e) => setSyncTactical(e.target.checked)}
                          />
                          <span>同步记入战术分流水</span>
                          <select
                            value={pointsAwarded}
                            onChange={(e) => setPointsAwarded(Number(e.target.value))}
                            className="rounded-lg px-2 py-0.5 border text-xs font-mono"
                            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                          >
                            <option value={2}>+2 分（优秀作业）</option>
                            <option value={5}>+5 分（优秀大课作业）</option>
                          </select>
                        </label>
                      ) : (
                        <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          仅记录教官点评，不额外加扣战术分
                        </span>
                      )}

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingMemberId(null)}
                          className="px-3 py-1.5 rounded-xl border text-xs font-bold"
                          style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
                        >
                          取消
                        </button>
                        <button
                          type="button"
                          disabled={saving || !comment.trim()}
                          onClick={() => handleSave(member.id, member.squad_id)}
                          className="px-4 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 btn-skin-primary disabled:opacity-50"
                        >
                          <Star className="w-3.5 h-3.5" />
                          {saving ? '保存中...' : '保存点评'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
