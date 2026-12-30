import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Flame,
  Lightbulb,
  MessageSquarePlus,
  Send,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { useCamp } from '../lib/store';
import { MemberAvatar } from '../components/MemberAvatar';
import type { ReflectionCategory } from '../types';

const CAT_META: Record<
  ReflectionCategory,
  { label: string; short: string; color: string; bg: string; placeholder: string }
> = {
  reflection: {
    label: '💡 成长感想',
    short: '感想',
    color: 'var(--gold-hi)',
    bg: 'var(--gold-bg)',
    placeholder: '写下今天特训、读书、背诵或实战里的 1 个真实触动与认知收获...',
  },
  blocker: {
    label: '🧱 当前卡点（求助）',
    short: '当前卡点',
    color: 'var(--minus)',
    bg: 'var(--minus-bg)',
    placeholder: '写清楚你目前卡在哪里（如：时间挤不出来 / 演讲忘词 / 作业没思路），班长和战友一起帮你拆！',
  },
  breakthrough: {
    label: '🔥 破局经验',
    short: '破局经验',
    color: 'var(--plus)',
    bg: 'var(--plus-bg)',
    placeholder: '分享一个亲测有效的破局方法、好模板或打卡小技巧，帮全班少走弯路！',
  },
};

export const ReflectionsView: React.FC = () => {
  const {
    reflections,
    members,
    currentMember,
    isCadre,
    selectedDate,
    addReflection,
    toggleReflectionStatus,
    likeReflection,
    replyReflection,
    deleteReflection,
  } = useCamp();

  const [category, setCategory] = useState<ReflectionCategory>('blocker');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [filter, setFilter] = useState<'all' | ReflectionCategory | 'open_blockers'>('all');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const openBlockersCount = useMemo(
    () => reflections.filter((r) => r.category === 'blocker' && r.status === 'open').length,
    [reflections]
  );

  const filtered = useMemo(() => {
    return reflections.filter((r) => {
      if (filter === 'all') return true;
      if (filter === 'open_blockers') return r.category === 'blocker' && r.status === 'open';
      return r.category === filter;
    });
  }, [reflections, filter]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentMember || !content.trim()) return;
    setSubmitting(true);
    try {
      await addReflection({
        member_id: currentMember.id,
        date_key: selectedDate,
        category,
        title: title.trim() || (category === 'blocker' ? '求助一个当前卡点' : category === 'breakthrough' ? '分享一个破局经验' : '今日特训感想'),
        content: content.trim(),
      });
      setTitle('');
      setContent('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReply = async (refId: string) => {
    const text = (replyDrafts[refId] || '').trim();
    if (!text) return;
    await replyReflection(refId, text);
    setReplyDrafts((prev) => ({ ...prev, [refId]: '' }));
  };

  return (
    <div className="space-y-5">
      {/* Top Banner + Quick Stats */}
      <div className="card-luxury rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold tracking-[0.2em] mb-1" style={{ color: 'var(--gold)' }}>
            REFLECTIONS &amp; BLOCKERS · 暴露脆弱 · 及时反馈
          </div>
          <h2 className="text-xl sm:text-2xl font-black flex items-center gap-2">
            <MessageSquarePlus className="w-5 h-5" style={{ color: 'var(--gold)' }} />
            全班感想与当前卡点互助墙
          </h2>
          <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            把真实感悟沉淀下来，把当前卡点抛出来——班长、副班长与全班 {members.length} 位战友一起帮你拆解破局！
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex gap-2.5 text-xs font-bold w-full sm:w-auto">
          <div className="card-inset rounded-xl px-4 py-2.5 text-center">
            <div className="text-lg font-black" style={{ color: openBlockersCount > 0 ? 'var(--minus)' : 'var(--plus)' }}>
              {openBlockersCount}
            </div>
            <div className="whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>待解卡点</div>
          </div>
          <div className="card-inset rounded-xl px-4 py-2.5 text-center">
            <div className="text-lg font-black" style={{ color: 'var(--gold-hi)' }}>
              {reflections.length}
            </div>
            <div className="whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>累计沉淀</div>
          </div>
        </div>
      </div>

      {/* Main Layout: Left Composer + Right Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Composer (5 cols) */}
        <div className="lg:col-span-5">
          <form onSubmit={handlePublish} className="card-luxury rounded-2xl p-5 space-y-4 lg:sticky lg:top-6">
            <div className="flex items-center gap-2.5">
              <MemberAvatar member={currentMember} size="md" />
              <div>
                <div className="text-sm font-extrabold">{currentMember?.name}</div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>发布到全班实时云端墙 · {selectedDate}</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(['blocker', 'reflection', 'breakthrough'] as ReflectionCategory[]).map((cat) => {
                const active = category === cat;
                const meta = CAT_META[cat];
                return (
                  <button
                    type="button"
                    key={cat}
                    onClick={() => setCategory(cat)}
                    className="py-2 px-2 rounded-xl text-xs font-extrabold border transition-all"
                    style={{
                      background: active ? meta.bg : 'var(--bg-surface-3)',
                      borderColor: active ? meta.color : 'var(--border-subtle)',
                      color: active ? meta.color : 'var(--text-secondary)',
                    }}
                  >
                    {meta.short}
                  </button>
                );
              })}
            </div>

            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                category === 'blocker'
                  ? '一句话概括卡点（如：加班没时间录视频）'
                  : category === 'breakthrough'
                  ? '破局经验标题（如：10分钟写好日记模板）'
                  : '今日感想标题（选填）'
              }
              className="w-full rounded-xl px-3.5 py-2.5 text-sm font-bold border outline-none"
              style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            />

            <textarea
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={CAT_META[category].placeholder}
              required
              className="w-full rounded-xl p-3.5 text-sm border outline-none resize-none leading-relaxed"
              style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            />

            <button
              type="submit"
              disabled={submitting || !content.trim()}
              className="w-full py-3 rounded-xl text-sm font-black flex items-center justify-center gap-2 transition-opacity disabled:opacity-50 btn-skin-primary"
            >
              <Send className="w-4 h-4 shrink-0" />
              {submitting ? '发布中...' : `发布${CAT_META[category].short}并同步全班`}
            </button>
          </form>
        </div>

        {/* Feed (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Filter Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap -mx-0.5 px-0.5">
            {[
              { id: 'all' as const, label: `全部 (${reflections.length})` },
              { id: 'open_blockers' as const, label: `🧱 待解卡点 (${openBlockersCount})` },
              { id: 'blocker' as const, label: '所有卡点' },
              { id: 'reflection' as const, label: '💡 成长感想' },
              { id: 'breakthrough' as const, label: '🔥 破局经验' },
            ].map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => setFilter(f.id)}
                  className="px-3.5 py-1.5 rounded-full text-xs font-bold border whitespace-nowrap shrink-0"
                  style={{
                    background: active ? 'var(--gold-bg)' : 'var(--bg-surface)',
                    borderColor: active ? 'var(--gold)' : 'var(--border-subtle)',
                    color: active ? 'var(--gold-hi)' : 'var(--text-secondary)',
                  }}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          {filtered.length === 0 ? (
            <div className="card-luxury rounded-2xl p-10 text-center">
              <p className="text-sm font-bold mb-1">该分类下暂时还没有内容</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                在左侧写下你的第一条感想或当前卡点，和全班战友一起行动破局！
              </p>
            </div>
          ) : (
            filtered.map((item) => {
              const author = members.find((m) => m.id === item.member_id);
              const meta = CAT_META[item.category];
              const canManage = currentMember?.id === item.member_id || isCadre;
              return (
                <div
                  key={item.id}
                  className="card-luxury rounded-2xl p-5 space-y-3.5"
                  style={{
                    borderColor:
                      item.category === 'blocker' && item.status === 'open'
                        ? 'var(--minus)'
                        : 'var(--border-subtle)',
                  }}
                >
                  {/* Author & Badges */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MemberAvatar member={author} size="md" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-extrabold">{author?.name || '战友'}</span>
                          {author && author.role !== 'member' && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: 'var(--gold-bg)', color: 'var(--gold-hi)' }}>
                              {author.role_label}
                            </span>
                          )}
                          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            {item.date_key}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span
                            className="text-[11px] font-extrabold px-2 py-0.5 rounded-md"
                            style={{ background: meta.bg, color: meta.color }}
                          >
                            {meta.label}
                          </span>
                          {item.category === 'blocker' && (
                            <span
                              className="text-[11px] font-bold px-2 py-0.5 rounded-md inline-flex items-center gap-1"
                              style={{
                                background: item.status === 'resolved' ? 'var(--plus-bg)' : 'var(--minus-bg)',
                                color: item.status === 'resolved' ? 'var(--plus)' : 'var(--minus)',
                              }}
                            >
                              {item.status === 'resolved' ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3" /> 已破局
                                </>
                              ) : (
                                <>
                                  <AlertCircle className="w-3 h-3" /> 求助中
                                </>
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.category === 'blocker' && canManage && (
                        <button
                          onClick={() => toggleReflectionStatus(item.id)}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold border whitespace-nowrap shrink-0"
                          style={{
                            borderColor: item.status === 'resolved' ? 'var(--border-subtle)' : 'var(--plus)',
                            color: item.status === 'resolved' ? 'var(--text-muted)' : 'var(--plus)',
                            background: item.status === 'resolved' ? 'var(--bg-surface-3)' : 'var(--plus-bg)',
                          }}
                        >
                          {item.status === 'resolved' ? '重新打开' : '标记已破局 ✓'}
                        </button>
                      )}
                      {canManage && (
                        <button
                          onClick={() => deleteReflection(item.id)}
                          className="p-1.5 rounded-lg opacity-50 hover:opacity-100"
                          title="删除"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Body */}
                  <div>
                    {item.title && (
                      <h4 className="text-base font-extrabold mb-1.5 flex items-center gap-1.5">
                        {item.category === 'reflection' && <Lightbulb className="w-4 h-4 shrink-0" style={{ color: 'var(--gold)' }} />}
                        {item.category === 'breakthrough' && <Flame className="w-4 h-4 shrink-0" style={{ color: 'var(--plus)' }} />}
                        <span>{item.title}</span>
                      </h4>
                    )}
                    <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--text-secondary)' }}>
                      {item.content}
                    </p>
                  </div>

                  {/* Like & Replies */}
                  <div className="pt-3 border-t space-y-3" style={{ borderColor: 'var(--border-subtle)' }}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <button
                        onClick={() => likeReflection(item.id)}
                        className="px-3 py-1 rounded-lg font-bold border inline-flex items-center gap-1.5 hover:opacity-90 whitespace-nowrap shrink-0"
                        style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--gold-hi)' }}
                      >
                        <ThumbsUp className="w-3.5 h-3.5 shrink-0" /> 鼓励（{item.likes}）
                      </button>
                      <span className="whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>
                        {item.replies.length} 条战友评论
                      </span>
                    </div>

                    {item.replies.length > 0 && (
                      <div className="space-y-2">
                        {item.replies.map((rep) => {
                          const repMember = members.find((m) => m.id === rep.member_id);
                          return (
                            <div key={rep.id} className="card-inset rounded-xl px-3.5 py-2.5 flex items-start gap-2.5 text-xs">
                              <MemberAvatar member={repMember || { name: rep.member_name, avatar_color: '#D8AE52' }} size="xs" />
                              <div className="flex-1 min-w-0">
                                <span className="font-extrabold mr-2" style={{ color: 'var(--gold-hi)' }}>
                                  {repMember?.name || rep.member_name}
                                </span>
                                <span className="leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                                  {rep.content}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Inline Reply Box */}
                    <div className="flex gap-2">
                      <input
                        value={replyDrafts[item.id] || ''}
                        onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendReply(item.id);
                          }
                        }}
                        placeholder={item.category === 'blocker' ? '给这位战友支一招 / 分享你的解法...' : '写一句正向反馈或共鸣...'}
                        className="flex-1 rounded-xl px-3.5 py-2 text-xs border outline-none"
                        style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                      />
                      <button
                        type="button"
                        onClick={() => handleSendReply(item.id)}
                        className="px-3.5 py-2 rounded-xl text-xs font-extrabold border shrink-0"
                        style={{ background: 'var(--gold-bg)', borderColor: 'var(--border-strong)', color: 'var(--gold-hi)' }}
                      >
                        回复
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
