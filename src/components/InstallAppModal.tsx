import React, { useState } from 'react';
import { Check, Copy, Download, ExternalLink, ShieldAlert, Smartphone, X } from 'lucide-react';
import { SQUAD_INFO } from '../data/campData';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface Props {
  open: boolean;
  onClose: () => void;
  deferredPrompt: BeforeInstallPromptEvent | null;
  onInstalled: () => void;
}

function detectEnv() {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isWeChat = /MicroMessenger/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isSafari = isIOS && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|QHBrowser|MQQBrowser|UCBrowser|MicroMessenger/i.test(ua);
  const isAndroid = /Android/i.test(ua);
  const isChineseBrand = /vivo|V\d{4}|OPPO|Xiaomi|Redmi|MIUI|HUAWEI|HONOR|HarmonyOS/i.test(ua);
  return { isWeChat, isIOS, isSafari, isAndroid, isChineseBrand };
}

export const InstallAppModal: React.FC<Props> = ({ open, onClose, deferredPrompt, onInstalled }) => {
  const env = detectEnv();
  const [tab, setTab] = useState<'ios' | 'android' | 'desktop'>(
    env.isIOS ? 'ios' : env.isAndroid ? 'android' : 'desktop'
  );
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [installing, setInstalling] = useState(false);

  if (!open) return null;

  const cleanUrl =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://your-camp-domain.example.com';
  const displayHost = cleanUrl.replace(/^https?:\/\//, '');

  const handleCopyUrl = async () => {
    await navigator.clipboard.writeText(cleanUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2200);
  };

  const handleNativeInstall = async () => {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        onInstalled();
        onClose();
      }
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md card-luxury flex flex-col max-h-[86vh] overflow-hidden">
        {/* Header */}
        <div
          className="flex items-start justify-between gap-2 px-5 pt-5 pb-3.5 border-b shrink-0"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Smartphone className="w-5 h-5 shrink-0" style={{ color: 'var(--gold)' }} />
            <div className="min-w-0">
              <h2 className="text-base font-extrabold truncate">添加到手机桌面（变身独立 App）</h2>
              <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                免下载免审核 · 全屏无地址栏 · 自动同步最新版本
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg shrink-0"
            style={{ background: 'var(--bg-surface-3)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-4 text-xs">
          {/* WeChat In-App Warning */}
          {env.isWeChat && (
            <div
              className="rounded-xl p-3.5 border space-y-1.5"
              style={{ background: 'var(--minus-bg)', borderColor: 'var(--minus)' }}
            >
              <div className="font-extrabold flex items-center gap-1.5" style={{ color: 'var(--minus)' }}>
                <ShieldAlert className="w-4 h-4 shrink-0" />
                你当前在「微信内置浏览器」里，无法直接添加到桌面！
              </div>
              <p className="leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                请先点击微信右上角 <strong>「···」</strong> → 选择{' '}
                <strong>{env.isIOS ? '「在默认浏览器 / Safari 打开」' : '「在浏览器打开」'}</strong>，跳出去后再按下方步骤操作即可！
              </p>
            </div>
          )}

          {/* Native 1-Click Install Button (Chrome/Edge/Android supported) */}
          {deferredPrompt && (
            <button
              onClick={handleNativeInstall}
              disabled={installing}
              className="w-full py-3 rounded-xl text-sm font-black flex items-center justify-center gap-2 btn-skin-primary"
            >
              <Download className="w-4 h-4 shrink-0" />
              {installing ? '正在唤醒安装...' : `一键安装【${SQUAD_INFO.className}】到桌面`}
            </button>
          )}

          {/* Platform Tabs */}
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl border" style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)' }}>
            {[
              { id: 'ios' as const, label: '苹果 iPhone' },
              { id: 'android' as const, label: '安卓 / vivo' },
              { id: 'desktop' as const, label: '电脑桌面' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`py-1.5 rounded-lg text-xs font-extrabold whitespace-nowrap transition-all ${
                  tab === item.id ? 'btn-skin-primary' : ''
                }`}
                style={tab !== item.id ? { color: 'var(--text-secondary)' } : undefined}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* iOS Guide */}
          {tab === 'ios' && (
            <div className="space-y-3">
              <div className="card-inset rounded-xl p-3.5 space-y-2.5 leading-relaxed">
                <div className="font-extrabold text-sm" style={{ color: 'var(--gold-hi)' }}>
                  苹果 iPhone（必须用自带 Safari 浏览器）
                </div>
                <div>
                  <strong>第 1 步：</strong>不要在微信里操作！点下方复制网址，打开手机自带的 <strong>Safari（指南针图标）</strong> 粘贴访问 <code className="font-mono font-bold">{displayHost}</code>。
                </div>
                <div>
                  <strong>第 2 步：</strong>点击 Safari <strong>底部正中间的分享按钮</strong>（一个方框带向上箭头 <strong>📤</strong>）。
                </div>
                <div>
                  <strong>第 3 步：</strong>在弹出的菜单里 <strong>手指往上滑</strong>，找到并点击 <strong>「添加到主屏幕」</strong> → 点右上角 <strong>「添加」</strong>！
                </div>
              </div>
              <div className="rounded-xl p-3 border" style={{ background: 'var(--gold-bg)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}>
                💡 提示：苹果系统下 QQ浏览器 / 百度 / 微信内都没有独立 App 添加按钮，<strong>一定要用 Safari</strong>，添加完登录一次 KEY 就会永久记住！
              </div>
            </div>
          )}

          {/* Android / vivo Guide */}
          {tab === 'android' && (
            <div className="space-y-3">
              <div className="card-inset rounded-xl p-3.5 space-y-2.5 leading-relaxed">
                <div className="font-extrabold text-sm" style={{ color: 'var(--gold-hi)' }}>
                  安卓手机（vivo / 小米 / 华为 / OPPO 通用）
                </div>
                <div>
                  <strong>第 1 步：</strong>先从微信右上角「···」选 <strong>「在浏览器打开」</strong>（推荐用 <strong>Edge / Chrome</strong> 或手机自带浏览器）。
                </div>
                <div>
                  <strong>第 2 步：</strong>点浏览器菜单（底部 <strong>≡</strong> 或右上角 <strong>⋮</strong>）→ 选择 <strong>「添加到桌面」</strong> 或 <strong>「安装应用」</strong>。
                </div>
              </div>

              <div
                className="rounded-xl p-3.5 border space-y-1.5 leading-relaxed"
                style={{ background: 'var(--minus-bg)', borderColor: 'var(--minus)' }}
              >
                <div className="font-extrabold flex items-center gap-1.5" style={{ color: 'var(--minus)' }}>
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  vivo / 小米 / OPPO 点完「添加到桌面」没反应怎么办？
                </div>
                <p style={{ color: 'var(--text-primary)' }}>
                  这是国产安卓系统<strong>默认禁用了浏览器的桌面快捷方式权限</strong>！按下面 10 秒打开即可：
                </p>
                <p className="font-bold" style={{ color: 'var(--text-primary)' }}>
                  打开手机「设置」→「应用与权限 / 应用管理」→ 找到你用的「浏览器」→「权限管理」→ 打开 <strong>「桌面快捷方式」</strong> 开关 → 回到浏览器再点一次「添加到桌面」立刻成功！
                </p>
              </div>
            </div>
          )}

          {/* Desktop Guide */}
          {tab === 'desktop' && (
            <div className="card-inset rounded-xl p-3.5 space-y-2.5 leading-relaxed">
              <div className="font-extrabold text-sm" style={{ color: 'var(--gold-hi)' }}>
                Windows / Mac 电脑（Chrome / Edge 浏览器）
              </div>
              <div>
                <strong>第 1 步：</strong>用 Edge 或 Chrome 打开 <code className="font-mono font-bold">{cleanUrl}</code>。
              </div>
              <div>
                <strong>第 2 步：</strong>点击浏览器地址栏最右侧的 <strong>「安装应用」小电脑图标</strong>，点「安装」即可在桌面生成独立软件窗口！
              </div>
            </div>
          )}

          {/* Quick Copy Clean URL */}
          <div className="flex items-center justify-between gap-2 card-inset rounded-xl px-3.5 py-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <ExternalLink className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--gold)' }} />
              <span className="font-mono font-bold truncate">{cleanUrl}</span>
            </div>
            <button
              onClick={handleCopyUrl}
              className="px-3 py-1.5 rounded-lg text-[11px] font-extrabold border flex items-center gap-1 whitespace-nowrap shrink-0"
              style={{
                background: copiedUrl ? 'var(--plus-bg)' : 'var(--gold-bg)',
                borderColor: copiedUrl ? 'var(--plus)' : 'var(--border-strong)',
                color: copiedUrl ? 'var(--plus)' : 'var(--gold-hi)',
              }}
            >
              {copiedUrl ? <Check className="w-3 h-3 shrink-0" /> : <Copy className="w-3 h-3 shrink-0" />}
              {copiedUrl ? '已复制' : '复制网址'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
