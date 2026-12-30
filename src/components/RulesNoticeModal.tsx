import React, { useState } from 'react';
import { BookOpenCheck, Check, Copy, Megaphone, Pin, ShieldCheck, X } from 'lucide-react';
import { useCamp } from '../lib/store';
import { getSquadLabel, SQUAD_INFO } from '../data/campData';

interface Props {
  open: boolean;
  onClose: () => void;
  onGoManage?: () => void;
}

export const RulesNoticeModal: React.FC<Props> = ({ open, onClose, onGoManage }) => {
  const { notices, currentMember, isInstructor, ackNotice } = useCamp();
  const [copiedId, setCopiedId] = useState<string>('');

  if (!open) return null;

  const rules = notices.filter((n) => n.kind === 'rule');
  const announcements = notices.filter((n) => n.kind === 'announcement');

  const copyForWechat = async (id: string, title: string, content: string, targetSquad: string) => {
    const scopeText = targetSquad === 'all' ? `${SQUAD_INFO.unit}全排` : getSquadLabel(targetSquad);
    const text = `【${scopeText} · ${SQUAD_INFO.instructor}教官】${title}\n${content}`;
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(''), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm">
      <div
        className="w-full max-w-2xl max-h-[86vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden"
        style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
      >
        <div
          className="px-5 py-4 border-b flex items-center justify-between gap-3"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center border shrink-0"
              style={{ background: 'var(--gold-bg)', borderColor: 'var(--border-strong)', color: 'var(--gold-hi)' }}
            >
              <BookOpenCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-black truncate">{SQUAD_INFO.unit} · 排规与教官通知</h2>
              <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                由 {SQUAD_INFO.instructor}教官统一维护，全排 7 班实时同步
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {isInstructor && onGoManage && (
              <button
                onClick={() => {
                  onClose();
                  onGoManage();
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-extrabold btn-skin-primary"
              >
                编辑/发布
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-xl border hover:opacity-80"
              style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)' }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-6">
          {/* Section 1: Long-term Rules */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider" style={{ color: 'var(--gold-hi)' }}>
              <ShieldCheck className="w-4 h-4" />
              <span>交作业规则与排规红线（{rules.length} 条）</span>
            </div>
            {rules.length === 0 ? (
              <div className="text-xs py-4 text-center rounded-xl border" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
                暂无排规条目
              </div>
            ) : (
              <div className="space-y-2.5">
                {rules.map((r, idx) => (
                  <div
                    key={r.id}
                    className="rounded-xl p-3.5 border space-y-1.5"
                    style={{ background: 'var(--bg-surface-3)', borderColor: r.pinned ? 'var(--border-strong)' : 'var(--border-subtle)' }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-sm font-black flex items-center gap-1.5">
                        <span className="text-xs font-mono px-1.5 py-0.5 rounded" style={{ background: 'var(--gold-bg)', color: 'var(--gold-hi)' }}>
                          0{idx + 1}
                        </span>
                        <span>{r.title}</span>
                      </div>
                      <button
                        onClick={() => copyForWechat(r.id, r.title, r.content, r.target_squad)}
                        className="px-2 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 shrink-0"
                        style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                      >
                        {copiedId === r.id ? <Check className="w-3 h-3" style={{ color: 'var(--plus)' }} /> : <Copy className="w-3 h-3" />}
                        {copiedId === r.id ? '已复制' : '复制发群'}
                      </button>
                    </div>
                    <p className="text-xs leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--text-secondary)' }}>
                      {r.content}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Section 2: Announcements */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider" style={{ color: 'var(--gold-hi)' }}>
              <Megaphone className="w-4 h-4" />
              <span>教官通知播报（{announcements.length} 条）</span>
            </div>
            {announcements.length === 0 ? (
              <div className="text-xs py-4 text-center rounded-xl border" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
                暂无排级通知
              </div>
            ) : (
              <div className="space-y-2.5">
                {announcements.map((a) => {
                  const acked = currentMember ? a.ack_member_ids.includes(currentMember.id) : false;
                  return (
                    <div
                      key={a.id}
                      className="rounded-xl p-3.5 border space-y-2"
                      style={{
                        background: a.pinned ? 'var(--gold-bg)' : 'var(--bg-surface-3)',
                        borderColor: a.pinned ? 'var(--border-strong)' : 'var(--border-subtle)',
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {a.pinned && <Pin className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--gold-hi)' }} />}
                            <span className="text-sm font-black">{a.title}</span>
                          </div>
                          <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                            面向：{getSquadLabel(a.target_squad)} · 发布人：{a.created_by} · 已收到 {a.ack_member_ids.length} 人
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {currentMember && !isInstructor && (
                            <button
                              onClick={() => ackNotice(a.id)}
                              disabled={acked}
                              className="px-2.5 py-1 rounded-lg text-[11px] font-extrabold border disabled:opacity-65"
                              style={{
                                background: acked ? 'var(--plus-bg)' : 'var(--bg-surface)',
                                borderColor: acked ? 'var(--plus)' : 'var(--border-strong)',
                                color: acked ? 'var(--plus)' : 'var(--gold-hi)',
                              }}
                            >
                              {acked ? '✓ 已收到' : '点击收到'}
                            </button>
                          )}
                          <button
                            onClick={() => copyForWechat(a.id, a.title, a.content, a.target_squad)}
                            className="px-2 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1"
                            style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                          >
                            {copiedId === a.id ? <Check className="w-3 h-3" style={{ color: 'var(--plus)' }} /> : <Copy className="w-3 h-3" />}
                            {copiedId === a.id ? '已复制' : '发群'}
                          </button>
                        </div>
                      </div>
                      <p className="text-xs leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--text-secondary)' }}>
                        {a.content}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
