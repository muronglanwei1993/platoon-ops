import React, { useState } from 'react';
import {
  Cloud,
  CloudOff,
  Copy,
  Check,
  Download,
  Upload,
  X,
  Database,
  Link2,
  RefreshCw,
  KeyRound,
} from 'lucide-react';
import { useCamp } from '../lib/store';
import { SQUAD_INFO } from '../data/campData';

interface Props {
  open: boolean;
  onClose: () => void;
}

export const CloudSettingsModal: React.FC<Props> = ({ open, onClose }) => {
  const {
    cloudConfig,
    cloudStatus,
    cloudError,
    connectCloud,
    disconnectCloud,
    seedCloudData,
    refreshCloud,
    exportBackupJson,
    importBackupJson,
    currentMember,
    members,
    updateMemberKey,
  } = useCamp();

  const [url, setUrl] = useState(cloudConfig.url);
  const [anonKey, setAnonKey] = useState(cloudConfig.anonKey);
  const [newKey, setNewKey] = useState('');
  const [msg, setMsg] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);

  if (!open) return null;

  const handleSaveCloud = async () => {
    setMsg('');
    await connectCloud({ url, anonKey });
    setMsg('已保存云端配置，正在尝试连接 Supabase...');
  };

  const handleSeed = async () => {
    const res = await seedCloudData();
    setMsg(res.message);
  };

  const handleCopyInvite = async () => {
    if (!cloudConfig.url || !cloudConfig.anonKey) {
      setMsg('请先填好并保存 Supabase URL 和 Anon Key 再生成邀请链接');
      return;
    }
    const invite = `${window.location.origin}${window.location.pathname}?sb_url=${encodeURIComponent(
      cloudConfig.url
    )}&sb_key=${encodeURIComponent(cloudConfig.anonKey)}`;
    await navigator.clipboard.writeText(invite);
    setCopiedInvite(true);
    setMsg('已复制班级一键连接链接！发进微信群后，战友点开即可自动连上同一个云端数据库。');
    setTimeout(() => setCopiedInvite(false), 2500);
  };

  const handleDownloadBackup = () => {
    const blob = new Blob([exportBackupJson()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${SQUAD_INFO.className}_作战数据备份_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setMsg('已下载本地 JSON 数据备份文件。');
  };

  const handleUploadBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importBackupJson(String(reader.result || ''));
      setMsg(res.message);
    };
    reader.readAsText(file);
  };

  const handleKeyChange = async () => {
    if (!currentMember) return;
    const res = await updateMemberKey(currentMember.id, newKey.trim());
    if (!res.ok) {
      setMsg(res.error || '更新专属 KEY 失败');
      return;
    }
    setNewKey('');
    setMsg(`已更新「${currentMember.name}」的专属登录 KEY 为 ${res.accessKey}！`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-xl card-luxury rounded-2xl p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 mb-5 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5" style={{ color: 'var(--gold)' }} />
            <h2 className="text-lg font-extrabold">云端同步 · 班级配置与备份</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:opacity-80" style={{ background: 'var(--bg-surface-3)' }}>
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Pill */}
        <div
          className="rounded-xl p-3.5 mb-5 flex items-center justify-between gap-3 border"
          style={{
            background: cloudStatus === 'connected' ? 'var(--plus-bg)' : 'var(--bg-surface-3)',
            borderColor: cloudStatus === 'connected' ? 'var(--plus)' : 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center gap-2.5">
            {cloudStatus === 'connected' ? (
              <Cloud className="w-5 h-5" style={{ color: 'var(--plus)' }} />
            ) : (
              <CloudOff className="w-5 h-5" style={{ color: 'var(--gold)' }} />
            )}
            <div>
              <div className="text-sm font-bold">
                {cloudStatus === 'connected'
                  ? 'Supabase 云端实时同步已连接'
                  : cloudStatus === 'connecting'
                  ? '正在连接云端...'
                  : cloudStatus === 'error'
                  ? '云端连接异常'
                  : '当前运行于：本地全功能离线模式'}
              </div>
              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {cloudError ||
                  (cloudStatus === 'connected'
                    ? `全班 ${members.length} 人打卡、番茄钟、排行榜与新月日程均已秒级实时互通`
                    : `填入免费 Supabase 项目密钥即可开启全班 ${members.length} 人云端实时同步`)}
              </div>
            </div>
          </div>
          {cloudStatus === 'connected' && (
            <button
              onClick={() => refreshCloud()}
              className="px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 border"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--gold-hi)' }}
            >
              <RefreshCw className="w-3.5 h-3.5" /> 立即拉取
            </button>
          )}
        </div>

        {/* Supabase Credentials */}
        <div className="space-y-3 mb-5">
          <div className="text-xs font-bold tracking-wider uppercase" style={{ color: 'var(--gold)' }}>
            第一步：接入 Supabase 云端（全班共享数据库）
          </div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            在免费 Supabase 控制台的 SQL Editor 运行项目根目录的 <code className="px-1.5 py-0.5 rounded" style={{ background: 'var(--bg-surface-3)' }}>supabase/schema.sql</code>，再将 Project URL 与 Publishable/Anon Key 填入下方：
          </p>
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Supabase Project URL（例如 https://xxxx.supabase.co）"
            className="w-full rounded-xl px-3.5 py-2.5 text-xs outline-none border"
            style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
          />
          <input
            value={anonKey}
            onChange={(e) => setAnonKey(e.target.value)}
            placeholder="Supabase Anon / Publishable Key"
            className="w-full rounded-xl px-3.5 py-2.5 text-xs outline-none border"
            style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
          />
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleSaveCloud}
              className="px-4 py-2 rounded-xl text-xs font-extrabold"
              style={{ background: 'linear-gradient(135deg, #F0CE7D, #C69332)', color: '#0D1410' }}
            >
              保存并连接云端
            </button>
            <button
              onClick={handleSeed}
              className="px-3.5 py-2 rounded-xl text-xs font-bold border"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--gold-hi)' }}
            >
              一键推送 {members.length} 人名单与 1 月日程至云端
            </button>
            <button
              onClick={handleCopyInvite}
              className="px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5"
              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            >
              {copiedInvite ? <Check className="w-3.5 h-3.5" style={{ color: 'var(--plus)' }} /> : <Link2 className="w-3.5 h-3.5" />}
              复制全班一键免配邀请链接
            </button>
            {cloudConfig.url && (
              <button
                onClick={disconnectCloud}
                className="px-3 py-2 rounded-xl text-xs font-bold"
                style={{ color: 'var(--minus)' }}
              >
                切回本地模式
              </button>
            )}
          </div>
        </div>

        {/* Personal Exclusive KEY */}
        <div className="pt-4 mb-5 border-t space-y-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="text-xs font-bold tracking-wider uppercase flex items-center gap-1.5" style={{ color: 'var(--gold)' }}>
            <KeyRound className="w-3.5 h-3.5" /> 修改个人专属登录 KEY（当前：{currentMember?.name}）
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newKey}
              onChange={(e) => setNewKey(e.target.value.toUpperCase())}
              placeholder={`输入新的 6~24 位字母/数字 KEY（如 ${SQUAD_INFO.keyPrefix}-XXXXXX）`}
              className="flex-1 rounded-xl px-3.5 py-2 text-xs font-mono outline-none border"
              style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            />
            <button
              onClick={handleKeyChange}
              className="px-4 py-2 rounded-xl text-xs font-bold border"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--gold-hi)' }}
            >
              更新 KEY
            </button>
          </div>
        </div>

        {/* Local Backup */}
        <div className="pt-4 border-t flex flex-wrap items-center justify-between gap-3" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
            支持随时导出/导入 JSON 全量快照备份
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleDownloadBackup}
              className="px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <Download className="w-3.5 h-3.5" /> 导出备份
            </button>
            <label
              className="px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <Upload className="w-3.5 h-3.5" /> 恢复备份
              <input type="file" accept=".json" onChange={handleUploadBackup} className="hidden" />
            </label>
          </div>
        </div>

        {msg && (
          <div
            className="mt-4 rounded-xl px-3.5 py-2.5 text-xs font-bold flex items-center gap-2"
            style={{ background: 'var(--gold-bg)', color: 'var(--gold-hi)' }}
          >
            <Copy className="w-3.5 h-3.5 shrink-0" />
            <span>{msg}</span>
          </div>
        )}
      </div>
    </div>
  );
};
