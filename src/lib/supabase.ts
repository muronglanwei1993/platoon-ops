import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { CloudConfig } from '../types';
import { SQUAD_INFO } from '../data/campData';

const LS_CLOUD_KEY = `${SQUAD_INFO.storagePrefix}_cloud_config_v1`;

export function loadCloudConfig(): CloudConfig {
  // 1. Check URL invite parameters (?sb_url=...&sb_key=...) so classmates auto-connect on 1 tap!
  try {
    const params = new URLSearchParams(window.location.search);
    const qUrl = params.get('sb_url')?.trim();
    const qKey = params.get('sb_key')?.trim();
    if (qUrl && qKey) {
      const cfg = { url: qUrl, anonKey: qKey };
      localStorage.setItem(LS_CLOUD_KEY, JSON.stringify(cfg));
      // Clean URL query string after capturing
      const cleanUrl = `${window.location.origin}${window.location.pathname}`;
      window.history.replaceState({}, '', cleanUrl);
      return cfg;
    }
  } catch {}

  // 2. Check Vite build-time env vars
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';
  if (envUrl && envKey) {
    return { url: envUrl, anonKey: envKey };
  }

  // 3. Check localStorage saved config
  try {
    const raw = localStorage.getItem(LS_CLOUD_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CloudConfig;
      if (parsed.url && parsed.anonKey) return parsed;
    }
  } catch {}

  return { url: '', anonKey: '' };
}

export function saveCloudConfig(cfg: CloudConfig) {
  if (!cfg.url.trim() || !cfg.anonKey.trim()) {
    localStorage.removeItem(LS_CLOUD_KEY);
  } else {
    localStorage.setItem(
      LS_CLOUD_KEY,
      JSON.stringify({ url: cfg.url.trim(), anonKey: cfg.anonKey.trim() })
    );
  }
}

export function createCloudClient(cfg: CloudConfig): SupabaseClient | null {
  if (!cfg.url || !cfg.anonKey) return null;
  try {
    return createClient(cfg.url, cfg.anonKey, {
      realtime: { params: { eventsPerSecond: 5 } },
    });
  } catch {
    return null;
  }
}
