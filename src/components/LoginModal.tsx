import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, KeyRound, Loader2, Palette, Shield, Sparkles } from 'lucide-react';
import { useCamp } from '../lib/store';
import { SQUAD_INFO } from '../data/campData';
import { SKIN_MAP } from '../data/skins';

interface Props {
  onOpenThemes?: () => void;
}

export const LoginModal: React.FC<Props> = ({ onOpenThemes }) => {
  const { allMembers, skin, loginByKey, cloudStatus, authNotice, autoLoggingIn } = useCamp();
  const activeSkin = SKIN_MAP[skin];
  const instructorName = allMembers.find((m) => m.role === 'instructor')?.name || SQUAD_INFO.instructor;
  const [keyInput, setKeyInput] = useState<string>('');
  const [showKey, setShowKey] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyInput.trim()) {
      setError(`请输入班长发放给你的专属登录 KEY（例如 ${SQUAD_INFO.keyPrefix}-XXXXXX）`);
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await loginByKey(keyInput);
      if (!res.ok) {
        setError(res.error || 'KEY 验证失败');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = error || authNotice;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 relative">
      {onOpenThemes && (
        <button
          type="button"
          onClick={onOpenThemes}
          className="fixed top-4 right-4 z-20 px-3 py-1.5 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 shadow-sm"
          style={{
            background: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
            color: 'var(--gold-hi)',
          }}
        >
          <Palette className="w-3.5 h-3.5" />
          风格：{activeSkin.name}（8款）
        </button>
      )}
      <div className="w-full max-w-md card-luxury rounded-2xl p-6 sm:p-8 relative overflow-hidden">
        {/* Top gold hairline */}
        <div
          className="absolute top-0 left-8 right-8 h-[2px]"
          style={{ background: 'linear-gradient(90deg, transparent, var(--gold-hi), transparent)' }}
        />

        <div className="flex flex-col items-center text-center mb-7">
          <img
            src={SQUAD_INFO.logoPath}
            alt={`${SQUAD_INFO.campName} Logo`}
            className="w-24 h-24 object-contain mb-3 drop-shadow-[0_4px_18px_rgba(242,200,118,0.38)]"
          />
          <h1 className="text-2xl sm:text-3xl font-black tracking-wider">
            <span className="gold-gradient-text">{SQUAD_INFO.campName}</span>
          </h1>
          <div className="text-sm sm:text-base font-extrabold tracking-[0.2em] mt-1.5" style={{ color: 'var(--gold)' }}>
            {SQUAD_INFO.className}
          </div>
          <p className="text-xs mt-2.5" style={{ color: 'var(--text-secondary)' }}>
            一人一密 · 输入专属 KEY 自动识别你的战友身份
          </p>
        </div>

        {autoLoggingIn ? (
          <div className="py-10 flex flex-col items-center gap-3">
            <Loader2 className="w-7 h-7 animate-spin" style={{ color: 'var(--gold)' }} />
            <div className="text-sm font-bold" style={{ color: 'var(--gold-hi)' }}>
              正在核验你的专属战友 KEY...
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <div className="flex items-center justify-between text-xs font-bold mb-2">
                <span style={{ color: 'var(--text-muted)' }}>专属通行 KEY（不区分大小写）</span>
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px]"
                  style={{
                    background: cloudStatus === 'connected' ? 'var(--plus-bg)' : 'var(--gold-bg)',
                    color: cloudStatus === 'connected' ? 'var(--plus)' : 'var(--gold-hi)',
                  }}
                >
                  {cloudStatus === 'connected'
                    ? '云端密钥库已就绪'
                    : cloudStatus === 'connecting'
                    ? '连接云端中...'
                    : '本地离线模式'}
                </span>
              </div>

              <div className="relative">
                <KeyRound
                  className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: 'var(--gold)' }}
                />
                <input
                  type={showKey ? 'text' : 'password'}
                  value={keyInput}
                  onChange={(e) => {
                    setKeyInput(e.target.value.toUpperCase());
                    if (error) setError('');
                  }}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  autoFocus
                  placeholder={`输入你的专属 KEY，如 ${SQUAD_INFO.keyPrefix}-XXXXXX`}
                  className="w-full rounded-xl pl-10 pr-11 py-3 text-sm font-mono font-bold tracking-[0.12em] outline-none border transition-colors"
                  style={{
                    background: 'var(--bg-surface-3)',
                    borderColor: displayError ? 'var(--minus)' : 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowKey((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg opacity-75 hover:opacity-100"
                  title={showKey ? '隐藏 KEY' : '显示 KEY'}
                  style={{ color: 'var(--text-muted)' }}
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {displayError && (
                <div
                  className="mt-2.5 rounded-xl px-3 py-2 text-xs font-bold border"
                  style={{
                    background: 'var(--minus-bg)',
                    borderColor: 'var(--minus)',
                    color: 'var(--minus)',
                  }}
                >
                  {displayError}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || !keyInput.trim()}
              className="w-full py-3 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 transition-all hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed btn-skin-primary"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  正在验证专属 KEY...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  验证 KEY 进入作战台
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div
              className="pt-4 border-t space-y-2 text-[11px] leading-relaxed"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
            >
              <div className="flex items-center justify-center gap-1.5 font-bold" style={{ color: 'var(--gold)' }}>
                <Shield className="w-3.5 h-3.5" />
                <span>{SQUAD_INFO.unit} 7 班协同 · 一人一密首次验证后本机免密进入</span>
              </div>
              <p className="text-center">
                忘记或遗失 KEY？请联系本班班长或排教官{' '}
                <strong style={{ color: 'var(--text-secondary)' }}>{instructorName}</strong> 重置。
              </p>
              {cloudStatus === 'local' && (
                <div
                  className="mt-2 rounded-xl px-3 py-2 text-left border space-y-1"
                  style={{ background: 'var(--gold-bg)', borderColor: 'var(--border-subtle)', color: 'var(--gold-hi)' }}
                >
                  <div className="font-extrabold text-center">离线演示体验 KEY（直接复制输入）：</div>
                  <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11px]">
                    <span>排教官(团子)：<code className="font-mono font-black">1L5P-BOSS01</code></span>
                    <span>1班班长：<code className="font-mono font-black">1L5P-S1M01</code></span>
                    <span>1班战友：<code className="font-mono font-black">1L5P-S1U01</code></span>
                  </div>
                </div>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
