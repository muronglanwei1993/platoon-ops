import React, { useRef, useState } from 'react';
import { Camera, Check, Copy, Eye, EyeOff, KeyRound, Link2, RotateCcw, UserCog, X } from 'lucide-react';
import { useCamp } from '../lib/store';
import { SQUAD_INFO } from '../data/campData';
import { MemberAvatar } from './MemberAvatar';

interface Props {
  open: boolean;
  onClose: () => void;
}

const QUICK_EMOJIS = ['🦁', '🦅', '🐯', '🐈', '🐺', '🦊', '🐼', '🐷', '🔥', '⚡', '🏆', '🎯', '🚀', '🌟', '💎', '👑'];
const QUICK_COLORS = ['#E5B44A', '#D89648', '#58D189', '#67B8DE', '#E3886B', '#A78BFA', '#4FD1C5', '#F6AD55', '#F472B6', '#F59E0B'];

async function compressImageToAvatarDataUrl(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = dataUrl;
  });

  // Center-crop square & resize to crisp 160x160 JPEG (~10KB, instant sync via Supabase)
  const size = 160;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const minSide = Math.min(img.width, img.height);
  const sx = (img.width - minSide) / 2;
  const sy = (img.height - minSide) / 2;
  ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
  return canvas.toDataURL('image/jpeg', 0.84);
}

export const ProfileModal: React.FC<Props> = ({ open, onClose }) => {
  const { currentMember, currentAccessKey, updateMemberProfile, updateMemberKey } = useCamp();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(currentMember?.name || '');
  const [avatarUrl, setAvatarUrl] = useState(currentMember?.avatar_url || '');
  const [avatarColor, setAvatarColor] = useState(currentMember?.avatar_color || '#D8AE52');
  const [newKey, setNewKey] = useState('');
  const [revealKey, setRevealKey] = useState(false);
  const [copiedFlag, setCopiedFlag] = useState<'key' | 'link' | ''>('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  // Sync draft when modal opens or currentMember switches
  React.useEffect(() => {
    if (open && currentMember) {
      setName(currentMember.name);
      setAvatarUrl(currentMember.avatar_url || '');
      setAvatarColor(currentMember.avatar_color);
      setNewKey('');
      setRevealKey(false);
      setCopiedFlag('');
      setMsg('');
    }
  }, [open, currentMember]);

  if (!open || !currentMember) return null;

  const buildMagicLink = () => {
    const u = new URL(window.location.href);
    u.searchParams.set('key', currentAccessKey);
    return u.toString();
  };

  const handleCopyMyKey = async (mode: 'key' | 'link') => {
    if (!currentAccessKey) return;
    await navigator.clipboard.writeText(mode === 'key' ? currentAccessKey : buildMagicLink());
    setCopiedFlag(mode);
    setMsg(mode === 'key' ? '已复制你的专属 KEY，可用于在其他手机/电脑登录！' : '已复制你的专属一键直登链接（请勿转发给他人）！');
    setTimeout(() => setCopiedFlag(''), 2000);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToAvatarDataUrl(file);
      setAvatarUrl(compressed);
      setMsg('已加载并优化头像，点击底部「保存个人资料」即可全班实时同步！');
    } catch {
      setMsg('图片读取失败，请换一张 JPG/PNG 图片重试');
    }
  };

  const handleSave = async () => {
    const cleanName = name.trim();
    if (!cleanName) {
      setMsg('昵称不能为空');
      return;
    }
    setSaving(true);
    setMsg('');
    try {
      await updateMemberProfile(currentMember.id, {
        name: cleanName,
        avatar_url: avatarUrl,
        avatar_color: avatarColor,
      });
      if (newKey.trim()) {
        const keyRes = await updateMemberKey(currentMember.id, newKey.trim());
        if (!keyRes.ok) {
          setSaving(false);
          setMsg(keyRes.error || 'KEY 修改失败');
          return;
        }
      }
      setMsg('个人资料已保存并同步全班！');
      setTimeout(() => {
        setSaving(false);
        onClose();
      }, 650);
    } catch {
      setSaving(false);
      setMsg('保存失败，请检查网络连接');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-lg card-luxury flex flex-col max-h-[86vh] overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-5 pt-5 pb-3.5 border-b shrink-0" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center gap-2 min-w-0">
            <UserCog className="w-5 h-5 shrink-0" style={{ color: 'var(--gold)' }} />
            <h2 className="text-base sm:text-lg font-extrabold truncate">战友个人资料</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg shrink-0" style={{ background: 'var(--bg-surface-3)' }}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">

        {/* Avatar Preview & Upload */}
        <div className="flex items-center gap-4 mb-5 card-inset rounded-2xl p-4">
          <MemberAvatar
            member={{ name: name || currentMember.name, avatar_color: avatarColor, avatar_url: avatarUrl }}
            size="xl"
          />
          <div className="flex-1 space-y-2">
            <div className="text-sm font-extrabold">
              {name || currentMember.name}
              <span className="ml-2 text-[11px] px-2 py-0.5 rounded" style={{ background: 'var(--gold-bg)', color: 'var(--gold-hi)' }}>
                {currentMember.role_label}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5"
                style={{ background: 'linear-gradient(135deg, #F0CE7D, #C69332)', color: '#0D1410' }}
              >
                <Camera className="w-3.5 h-3.5" /> 上传图片头像
              </button>
              {avatarUrl && (
                <button
                  type="button"
                  onClick={() => setAvatarUrl('')}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1"
                  style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-surface)' }}
                >
                  <RotateCcw className="w-3.5 h-3.5" /> 恢复首字头像
                </button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>
        </div>

        {/* Rename Input */}
        <div className="space-y-4 mb-5">
          <div>
            <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
              战友昵称（修改后全班排行榜、感想区与登录页立即同步）
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={20}
              placeholder="输入你的新昵称（支持 Emoji）"
              className="w-full rounded-xl px-3.5 py-2.5 text-sm font-bold border outline-none"
              style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
            />
          </div>

          {/* Quick Emoji Avatar Picker */}
          <div>
            <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
              或一键选用 Emoji 头像
            </label>
            <div className="grid grid-cols-8 gap-1.5">
              {QUICK_EMOJIS.map((em) => {
                const active = avatarUrl === `emoji:${em}`;
                return (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setAvatarUrl(`emoji:${em}`)}
                    className="h-9 rounded-lg text-lg flex items-center justify-center border transition-transform hover:scale-105"
                    style={{
                      background: active ? 'var(--gold-bg)' : 'var(--bg-surface-3)',
                      borderColor: active ? 'var(--gold)' : 'var(--border-subtle)',
                    }}
                  >
                    {em}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Background Color Picker */}
          <div>
            <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
              头像底色（首字 / Emoji 头像生效）
            </label>
            <div className="flex flex-wrap gap-2">
              {QUICK_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setAvatarColor(c)}
                  className="w-7 h-7 rounded-full border-2 transition-transform hover:scale-110 flex items-center justify-center"
                  style={{
                    background: c,
                    borderColor: avatarColor === c ? '#FFFFFF' : 'transparent',
                  }}
                >
                  {avatarColor === c && <Check className="w-3.5 h-3.5 text-[#0c120e]" />}
                </button>
              ))}
            </div>
          </div>

          {/* Personal Exclusive KEY */}
          <div className="pt-3 border-t space-y-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <label className="text-xs font-bold flex items-center gap-1.5 whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>
                <KeyRound className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--gold)' }} /> 我的专属登录 KEY
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setRevealKey((v) => !v)}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1 whitespace-nowrap"
                  style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-surface-3)' }}
                >
                  {revealKey ? <EyeOff className="w-3 h-3 shrink-0" /> : <Eye className="w-3 h-3 shrink-0" />}
                  {revealKey ? '隐藏' : '查看'}
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyMyKey('key')}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1 whitespace-nowrap"
                  style={{ borderColor: 'var(--border-strong)', color: 'var(--gold-hi)', background: 'var(--gold-bg)' }}
                >
                  {copiedFlag === 'key' ? <Check className="w-3 h-3 shrink-0" /> : <Copy className="w-3 h-3 shrink-0" />}
                  复制 KEY
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyMyKey('link')}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1 whitespace-nowrap"
                  style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-surface-3)' }}
                >
                  {copiedFlag === 'link' ? <Check className="w-3 h-3 shrink-0" /> : <Link2 className="w-3 h-3 shrink-0" />}
                  直登链接
                </button>
              </div>
            </div>

            <div
              className="rounded-xl px-3.5 py-2 text-xs font-mono font-bold tracking-[0.14em] border"
              style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--gold-hi)' }}
            >
              {revealKey ? currentAccessKey || '未设置' : `${SQUAD_INFO.keyPrefix}-••••••`}
            </div>

            <input
              type="text"
              value={newKey}
              onChange={(e) => setNewKey(e.target.value.toUpperCase())}
              placeholder="自定义新 KEY（6~24位字母/数字，留空不变）"
              className="w-full rounded-xl px-3.5 py-2 text-xs font-mono border outline-none"
              style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            />
          </div>
        </div>

        {msg && (
          <div className="mb-3 rounded-xl px-3.5 py-2 text-xs font-bold" style={{ background: 'var(--gold-bg)', color: 'var(--gold-hi)' }}>
            {msg}
          </div>
        )}
        </div>

        <div className="px-5 py-3.5 border-t flex justify-end gap-2.5 shrink-0" style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-surface)' }}>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-xs font-bold border whitespace-nowrap"
            style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-surface-3)' }}
          >
            取消
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="px-6 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap btn-skin-primary"
          >
            <Check className="w-4 h-4 shrink-0" />
            {saving ? '同步中...' : '保存个人资料'}
          </button>
        </div>
      </div>
    </div>
  );
};
