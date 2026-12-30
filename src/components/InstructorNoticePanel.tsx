import React, { useState } from 'react';
import { BookOpenCheck, Check, Copy, Edit3, Megaphone, Pin, Plus, Trash2 } from 'lucide-react';
import { useCamp } from '../lib/store';
import { getSquadLabel, PLATOON_SQUADS, SQUAD_INFO } from '../data/campData';
import type { NoticeKind, PlatoonNotice } from '../types';

export const InstructorNoticePanel: React.FC = () => {
  const { notices, upsertNotice, deleteNotice } = useCamp();

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [kind, setKind] = useState<NoticeKind>('announcement');
  const [title, setTitle] = useState<string>('');
  const [content, setContent] = useState<string>('');
  const [targetSquad, setTargetSquad] = useState<string>('all');
  const [pinned, setPinned] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string>('');

  const resetForm = () => {
    setEditingId(undefined);
    setKind('announcement');
    setTitle('');
    setContent('');
    setTargetSquad('all');
    setPinned(true);
  };

  const loadForEdit = (n: PlatoonNotice) => {
    setEditingId(n.id);
    setKind(n.kind);
    setTitle(n.title);
    setContent(n.content);
    setTargetSquad(n.target_squad);
    setPinned(n.pinned);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    try {
      await upsertNotice({
        id: editingId,
        kind,
        title,
        content,
        pinned,
        target_squad: targetSquad,
      });
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  const handleCopyWechat = async (n: PlatoonNotice) => {
    const scopeText = n.target_squad === 'all' ? `${SQUAD_INFO.unit}全排` : getSquadLabel(n.target_squad);
    const prefix = n.kind === 'rule' ? '【排规/作业标准】' : '【教官通知】';
    await navigator.clipboard.writeText(`${prefix}${scopeText} · ${n.title}\n${n.content}\n—— ${n.created_by}教官`);
    setCopiedId(n.id);
    setTimeout(() => setCopiedId(''), 2000);
  };

  const rules = notices.filter((n) => n.kind === 'rule');
  const announcements = notices.filter((n) => n.kind === 'announcement');

  return (
    <div className="space-y-5">
      {/* Create / Edit Form */}
      <form onSubmit={handleSubmit} className="card-luxury p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-black flex items-center gap-2">
            <Plus className="w-5 h-5" style={{ color: 'var(--gold)' }} />
            <span>{editingId ? '编辑通知 / 排规' : '发布排级通知 或 新增交作业规则'}</span>
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-bold underline"
              style={{ color: 'var(--text-muted)' }}
            >
              取消编辑
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-[11px] font-bold block mb-1" style={{ color: 'var(--text-muted)' }}>
              类型
            </label>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as NoticeKind)}
              className="w-full rounded-xl px-3 py-2 text-xs font-bold border outline-none"
              style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            >
              <option value="announcement">📢 排级通知（可置顶在今日作战台）</option>
              <option value="rule">📋 长期排规 / 交作业规则</option>
            </select>
          </div>

          <div>
            <label className="text-[11px] font-bold block mb-1" style={{ color: 'var(--text-muted)' }}>
              发送范围
            </label>
            <select
              value={targetSquad}
              onChange={(e) => setTargetSquad(e.target.value)}
              className="w-full rounded-xl px-3 py-2 text-xs font-bold border outline-none"
              style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            >
              <option value="all">全排 7 个班（所有人可见）</option>
              {PLATOON_SQUADS.map((sq) => (
                <option key={sq.id} value={sq.id}>
                  仅 {sq.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer py-2" style={{ color: 'var(--gold-hi)' }}>
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
              />
              <span>{kind === 'announcement' ? '置顶在全排「今日作战台」顶部' : '高亮置顶该条规则'}</span>
            </label>
          </div>
        </div>

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={kind === 'announcement' ? '通知标题（如：今晚 22:00 前交大课作业）' : '规则标题（如：每日交作业截止时间与请假流程）'}
          className="w-full rounded-xl px-3.5 py-2.5 text-xs font-bold border outline-none"
          style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
        />

        <textarea
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="填写详细内容（发布后 7 个班秒级同步，并支持一键复制发微信群）..."
          className="w-full rounded-xl p-3.5 text-xs border outline-none resize-none"
          style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
        />

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || !title.trim() || !content.trim()}
            className="px-5 py-2 rounded-xl text-xs font-extrabold btn-skin-primary disabled:opacity-50"
          >
            {saving ? '保存中...' : editingId ? '保存修改' : kind === 'announcement' ? '立即发布通知' : '添加到排规栏'}
          </button>
        </div>
      </form>

      {/* Existing Announcements & Rules */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card-luxury p-4 sm:p-5 space-y-3">
          <h4 className="text-sm font-black flex items-center gap-2" style={{ color: 'var(--gold-hi)' }}>
            <Megaphone className="w-4 h-4" />
            <span>已发布通知（{announcements.length}）</span>
          </h4>
          {announcements.map((a) => (
            <div key={a.id} className="card-inset rounded-xl p-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-black flex items-center gap-1.5">
                    {a.pinned && <Pin className="w-3 h-3 shrink-0" style={{ color: 'var(--gold-hi)' }} />}
                    <span className="truncate">{a.title}</span>
                  </div>
                  <div className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {getSquadLabel(a.target_squad)} · 已点收到 {a.ack_member_ids.length} 人
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => handleCopyWechat(a)}
                    className="p-1.5 rounded-lg border text-[11px]"
                    title="复制发微信群"
                    style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                  >
                    {copiedId === a.id ? <Check className="w-3.5 h-3.5" style={{ color: 'var(--plus)' }} /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={() => loadForEdit(a)}
                    className="p-1.5 rounded-lg border"
                    title="编辑"
                    style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteNotice(a.id)}
                    className="p-1.5 rounded-lg border"
                    title="删除"
                    style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--minus)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <p className="text-xs leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--text-secondary)' }}>
                {a.content}
              </p>
            </div>
          ))}
        </div>

        <div className="card-luxury p-4 sm:p-5 space-y-3">
          <h4 className="text-sm font-black flex items-center gap-2" style={{ color: 'var(--gold-hi)' }}>
            <BookOpenCheck className="w-4 h-4" />
            <span>长期排规与交作业规则（{rules.length}）</span>
          </h4>
          {rules.map((r) => (
            <div key={r.id} className="card-inset rounded-xl p-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-black truncate">{r.title}</div>
                  <div className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    面向：{getSquadLabel(r.target_squad)}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => handleCopyWechat(r)}
                    className="p-1.5 rounded-lg border"
                    title="复制发微信群"
                    style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                  >
                    {copiedId === r.id ? <Check className="w-3.5 h-3.5" style={{ color: 'var(--plus)' }} /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={() => loadForEdit(r)}
                    className="p-1.5 rounded-lg border"
                    title="编辑"
                    style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteNotice(r.id)}
                    className="p-1.5 rounded-lg border"
                    title="删除"
                    style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--minus)' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <p className="text-xs leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--text-secondary)' }}>
                {r.content}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
