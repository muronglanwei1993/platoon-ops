import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  buildInitialDemoCheckins,
  buildInitialDemoEvents,
  buildInitialDemoReflections,
  INITIAL_HOMEWORK_REVIEWS,
  INITIAL_JANUARY_SCHEDULE,
  INITIAL_MEMBERS,
  INITIAL_MONTHLY_PLANS,
  INITIAL_NOTICES,
  SQUAD_INFO,
} from '../data/campData';
import { createCloudClient, loadCloudConfig, saveCloudConfig } from './supabase';
import { isValidSkinId, SKIN_LIST, SKIN_MAP } from '../data/skins';
import type {
  AppTab,
  CloudConfig,
  DailyCheckin,
  FocusMode,
  FocusSession,
  HomeworkReview,
  MonthlyPlan,
  NoticeKind,
  PlatoonNotice,
  ReflectionCategory,
  ReflectionReply,
  ReviewGrade,
  ScheduleDay,
  SkinId,
  SquadMember,
  SquadReflection,
  TacticalEvent,
  ThemeMode,
} from '../types';

const LS_STATE_KEY = `${SQUAD_INFO.storagePrefix}_camp_state_v3`;
const LS_SESSION_KEY = `${SQUAD_INFO.storagePrefix}_key_session_v2`;
const LS_THEME_KEY = `${SQUAD_INFO.storagePrefix}_theme_v1`;
const LS_SKIN_KEY = `${SQUAD_INFO.storagePrefix}_skin_v2`;

interface SavedSession {
  memberId: string;
  accessKey: string;
}

export function normalizeAccessKey(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function generateRandomAccessKey(): string {
  const alpha = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 6; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  let code = '';
  for (let i = 0; i < 6; i++) code += alpha[bytes[i] % alpha.length];
  return `${SQUAD_INFO.keyPrefix}-${code}`;
}

function loadSavedSession(): SavedSession | null {
  try {
    const raw = localStorage.getItem(LS_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedSession>;
    if (parsed.memberId && parsed.accessKey) {
      return { memberId: parsed.memberId, accessKey: parsed.accessKey };
    }
  } catch {}
  return null;
}

function saveSession(session: SavedSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(LS_SESSION_KEY);
    } else {
      localStorage.setItem(LS_SESSION_KEY, JSON.stringify(session));
    }
  } catch {}
}

interface PersistedLocal {
  members: SquadMember[];
  monthlyPlans: MonthlyPlan[];
  scheduleDays: ScheduleDay[];
  checkins: DailyCheckin[];
  focusSessions: FocusSession[];
  tacticalEvents: TacticalEvent[];
  reflections: SquadReflection[];
  notices: PlatoonNotice[];
  homeworkReviews: HomeworkReview[];
}

export type CloudStatus = 'local' | 'connecting' | 'connected' | 'error';

interface CampContextValue {
  // Navigation & Theme / 8-Skin Engine
  activeTab: AppTab;
  setActiveTab: (t: AppTab) => void;
  skin: SkinId;
  setSkin: (s: SkinId) => void;
  cycleSkin: () => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  selectedDate: string;
  setSelectedDate: (d: string) => void;
  pomodoroTaskTitle: string;
  setPomodoroTaskTitle: (title: string) => void;
  launchPomodoroForTask: (title: string, mode?: FocusMode) => void;
  pomodoroRequestedMode: FocusMode | null;
  clearPomodoroRequestedMode: () => void;

  // Auth / Identity (Per-Member Unique KEY) & Platoon/Squad Scope
  allMembers: SquadMember[];
  members: SquadMember[]; // Scoped trainee roster for current class or selected platoon scope
  currentMember: SquadMember | null;
  currentAccessKey: string;
  authNotice: string;
  autoLoggingIn: boolean;
  welcomePending: boolean;
  dismissWelcome: () => void;
  loginByKey: (rawKey: string) => Promise<{ ok: boolean; error?: string; memberName?: string }>;
  logout: () => void;
  updateMemberKey: (
    targetMemberId: string,
    newKey: string
  ) => Promise<{ ok: boolean; error?: string; accessKey?: string }>;
  listAllMemberKeys: () => Promise<{ ok: boolean; keys: Record<string, string>; error?: string }>;
  updateMemberProfile: (
    memberId: string,
    patch: { name?: string; avatar_url?: string; avatar_color?: string }
  ) => Promise<void>;
  updateMemberExempt: (
    memberId: string,
    standingExempt: boolean,
    exemptNote?: string
  ) => Promise<void>;
  isInstructor: boolean;
  isCadre: boolean;
  activeSquadScope: string; // 'all' | 's1'..'s7'
  setActiveSquadScope: (squadId: string) => void;

  // Domain Data (scoped to activeSquadScope for views, plus allCheckins/allReviews for platoon overview)
  monthlyPlans: MonthlyPlan[];
  scheduleDays: ScheduleDay[];
  allCheckins: DailyCheckin[];
  checkins: DailyCheckin[];
  focusSessions: FocusSession[];
  tacticalEvents: TacticalEvent[];
  reflections: SquadReflection[];
  notices: PlatoonNotice[];
  allHomeworkReviews: HomeworkReview[];
  homeworkReviews: HomeworkReview[];

  // Mutations
  getCheckin: (memberId: string, dateKey: string) => DailyCheckin;
  upsertCheckin: (memberId: string, dateKey: string, patch: Partial<DailyCheckin>) => Promise<void>;
  logFocusSession: (mode: FocusMode, taskTitle: string, minutes: number, dateKey?: string) => Promise<void>;
  updateFocusSession: (id: string, patch: { minutes?: number; task_title?: string }) => Promise<void>;
  deleteFocusSession: (id: string) => Promise<void>;
  addTacticalEvent: (evt: Omit<TacticalEvent, 'id' | 'created_at'>) => Promise<void>;
  deleteTacticalEvent: (id: string) => Promise<void>;
  upsertScheduleDay: (day: ScheduleDay) => Promise<void>;
  bulkUpsertSchedule: (days: ScheduleDay[], plan?: MonthlyPlan) => Promise<void>;
  addReflection: (input: {
    member_id: string;
    date_key: string;
    category: ReflectionCategory;
    title: string;
    content: string;
  }) => Promise<void>;
  toggleReflectionStatus: (id: string) => Promise<void>;
  likeReflection: (id: string) => Promise<void>;
  replyReflection: (id: string, content: string) => Promise<void>;
  deleteReflection: (id: string) => Promise<void>;
  upsertNotice: (input: {
    id?: string;
    kind: NoticeKind;
    title: string;
    content: string;
    pinned: boolean;
    target_squad: string;
  }) => Promise<void>;
  deleteNotice: (id: string) => Promise<void>;
  ackNotice: (id: string) => Promise<void>;
  upsertHomeworkReview: (input: {
    member_id: string;
    squad_id: string;
    date_key: string;
    grade: ReviewGrade;
    comment: string;
    points_awarded: number;
    syncTacticalPoints?: boolean;
  }) => Promise<void>;
  deleteHomeworkReview: (id: string) => Promise<void>;

  // Cloud Sync
  cloudConfig: CloudConfig;
  cloudStatus: CloudStatus;
  cloudError: string;
  connectCloud: (cfg: CloudConfig) => Promise<boolean>;
  disconnectCloud: () => void;
  seedCloudData: () => Promise<{ ok: boolean; message: string }>;
  refreshCloud: () => Promise<void>;
  exportBackupJson: () => string;
  importBackupJson: (raw: string) => { ok: boolean; message: string };
}

const CampContext = createContext<CampContextValue | null>(null);

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function loadLocalState(): PersistedLocal {
  try {
    const raw = localStorage.getItem(LS_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedLocal>;
      // Merge any newly configured default members into local caches
      const savedMembers = parsed.members?.length ? parsed.members : INITIAL_MEMBERS;
      const existingIds = new Set(savedMembers.map((m) => m.id));
      const mergedMembers = [
        ...savedMembers,
        ...INITIAL_MEMBERS.filter((m) => !existingIds.has(m.id)),
      ].sort((a, b) => a.sort_order - b.sort_order);

      return {
        members: mergedMembers.map((m) => ({ ...m, squad_id: m.squad_id || 's1' })),
        monthlyPlans: parsed.monthlyPlans?.length ? parsed.monthlyPlans : INITIAL_MONTHLY_PLANS,
        scheduleDays: parsed.scheduleDays?.length ? parsed.scheduleDays : INITIAL_JANUARY_SCHEDULE,
        checkins: parsed.checkins ?? buildInitialDemoCheckins(),
        focusSessions: parsed.focusSessions ?? [],
        tacticalEvents: parsed.tacticalEvents ?? buildInitialDemoEvents(),
        reflections: parsed.reflections ?? buildInitialDemoReflections(),
        notices: parsed.notices?.length ? parsed.notices : INITIAL_NOTICES,
        homeworkReviews: parsed.homeworkReviews ?? INITIAL_HOMEWORK_REVIEWS,
      };
    }
  } catch {}
  return {
    members: INITIAL_MEMBERS,
    monthlyPlans: INITIAL_MONTHLY_PLANS,
    scheduleDays: INITIAL_JANUARY_SCHEDULE,
    checkins: buildInitialDemoCheckins(),
    focusSessions: [],
    tacticalEvents: buildInitialDemoEvents(),
    reflections: buildInitialDemoReflections(),
    notices: INITIAL_NOTICES,
    homeworkReviews: INITIAL_HOMEWORK_REVIEWS,
  };
}

export const CampProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => loadLocalState(), []);

  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [skin, setSkinState] = useState<SkinId>(() => {
    const savedSkin = localStorage.getItem(LS_SKIN_KEY);
    if (isValidSkinId(savedSkin)) return savedSkin;
    const legacy = localStorage.getItem(LS_THEME_KEY);
    return legacy === 'light' ? 'editorial' : 'obsidian';
  });

  const theme: ThemeMode = SKIN_MAP[skin].mode;

  const setSkin = useCallback((next: SkinId) => {
    setSkinState(next);
  }, []);

  const cycleSkin = useCallback(() => {
    setSkinState((prev) => {
      const idx = SKIN_LIST.findIndex((s) => s.id === prev);
      return SKIN_LIST[(idx + 1) % SKIN_LIST.length].id;
    });
  }, []);

  // Default selectedDate to today if present in schedule, else '2026-12-30' or today
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayDateKey());
  const [pomodoroTaskTitle, setPomodoroTaskTitle] = useState<string>('《特种兵宣言》脱稿背诵');
  const [pomodoroRequestedMode, setPomodoroRequestedMode] = useState<FocusMode | null>(null);

  const [members, setMembers] = useState<SquadMember[]>(initial.members);
  const [monthlyPlans, setMonthlyPlans] = useState<MonthlyPlan[]>(initial.monthlyPlans);
  const [scheduleDays, setScheduleDays] = useState<ScheduleDay[]>(initial.scheduleDays);
  const [checkins, setCheckins] = useState<DailyCheckin[]>(initial.checkins);
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>(initial.focusSessions);
  const [tacticalEvents, setTacticalEvents] = useState<TacticalEvent[]>(initial.tacticalEvents);
  const [reflections, setReflections] = useState<SquadReflection[]>(initial.reflections);
  const [notices, setNotices] = useState<PlatoonNotice[]>(initial.notices);
  const [homeworkReviews, setHomeworkReviews] = useState<HomeworkReview[]>(initial.homeworkReviews);
  const [instructorSquadFilter, setInstructorSquadFilter] = useState<string>('all');

  const initialSession = useMemo(() => loadSavedSession(), []);
  const [currentMemberId, setCurrentMemberId] = useState<string | null>(initialSession?.memberId || null);
  const [currentAccessKey, setCurrentAccessKey] = useState<string>(initialSession?.accessKey || '');
  const [authNotice, setAuthNotice] = useState<string>('');
  const [autoLoggingIn, setAutoLoggingIn] = useState<boolean>(false);
  const [welcomePending, setWelcomePending] = useState<boolean>(false);

  const dismissWelcome = useCallback(() => {
    setWelcomePending(false);
  }, []);

  const [cloudConfig, setCloudConfig] = useState<CloudConfig>(() => loadCloudConfig());
  const [cloudStatus, setCloudStatus] = useState<CloudStatus>('local');
  const [cloudError, setCloudError] = useState<string>('');
  const clientRef = useRef<SupabaseClient | null>(null);

  // Apply skin & theme attributes to document
  useEffect(() => {
    const spec = SKIN_MAP[skin];
    document.documentElement.setAttribute('data-skin', skin);
    document.documentElement.setAttribute('data-theme', spec.mode);
    localStorage.setItem(LS_SKIN_KEY, skin);
    localStorage.setItem(LS_THEME_KEY, spec.mode);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', spec.themeColor);
    }
  }, [skin]);

  // Persist local state
  useEffect(() => {
    const payload: PersistedLocal = {
      members,
      monthlyPlans,
      scheduleDays,
      checkins,
      focusSessions,
      tacticalEvents,
      reflections,
      notices,
      homeworkReviews,
    };
    try {
      localStorage.setItem(LS_STATE_KEY, JSON.stringify(payload));
    } catch {}
  }, [members, monthlyPlans, scheduleDays, checkins, focusSessions, tacticalEvents, reflections, notices, homeworkReviews]);

  const currentMember = useMemo(
    () => members.find((m) => m.id === currentMemberId) || null,
    [members, currentMemberId]
  );

  const isInstructor = currentMember?.role === 'instructor';
  const isCadre =
    currentMember?.role === 'instructor' ||
    currentMember?.role === 'monitor' ||
    currentMember?.role === 'deputy';

  const activeSquadScope = useMemo(() => {
    if (!currentMember) return 'all';
    if (currentMember.role === 'instructor') return instructorSquadFilter || 'all';
    return currentMember.squad_id || 's1';
  }, [currentMember, instructorSquadFilter]);

  const setActiveSquadScope = useCallback(
    (squadId: string) => {
      if (currentMember?.role === 'instructor') {
        setInstructorSquadFilter(squadId || 'all');
      }
    },
    [currentMember]
  );

  // Scoped trainee list: excludes instructor from trainee attendance/leaderboards
  const scopedMembers = useMemo(() => {
    const trainees = members.filter((m) => m.role !== 'instructor');
    if (activeSquadScope === 'all') return trainees;
    return trainees.filter((m) => m.squad_id === activeSquadScope);
  }, [members, activeSquadScope]);

  const scopedMemberIdSet = useMemo(() => new Set(scopedMembers.map((m) => m.id)), [scopedMembers]);

  const reconciledCheckins = useMemo(() => {
    const totalsByKey = new Map<string, { member_id: string; date_key: string; minutes: number }>();
    for (const f of focusSessions) {
      const key = `${f.member_id}_${f.date_key}`;
      const prev = totalsByKey.get(key);
      if (prev) {
        prev.minutes += Number(f.minutes || 0);
      } else {
        totalsByKey.set(key, {
          member_id: f.member_id,
          date_key: f.date_key,
          minutes: Number(f.minutes || 0),
        });
      }
    }

    const seen = new Set<string>();
    const merged = checkins.map((c) => {
      const key = `${c.member_id}_${c.date_key}`;
      seen.add(key);
      const sess = totalsByKey.get(key);
      if (sess) {
        return {
          ...c,
          focus_minutes: sess.minutes,
          attended: c.attended || sess.minutes > 0,
        };
      }
      return c;
    });

    totalsByKey.forEach((sess, key) => {
      if (!seen.has(key) && sess.minutes > 0) {
        merged.push({
          id: key,
          member_id: sess.member_id,
          date_key: sess.date_key,
          attended: true,
          input_done: false,
          homework_done: false,
          feedback_done: false,
          declaration_done: false,
          journal_note: '',
          focus_minutes: sess.minutes,
          exempt_mode: 'none',
          exempt_reason: '',
          updated_at: new Date().toISOString(),
        });
      }
    });

    return merged;
  }, [checkins, focusSessions]);

  const scopedCheckins = useMemo(
    () => (activeSquadScope === 'all' ? reconciledCheckins : reconciledCheckins.filter((c) => scopedMemberIdSet.has(c.member_id))),
    [activeSquadScope, reconciledCheckins, scopedMemberIdSet]
  );

  const scopedFocusSessions = useMemo(
    () => (activeSquadScope === 'all' ? focusSessions : focusSessions.filter((f) => scopedMemberIdSet.has(f.member_id))),
    [activeSquadScope, focusSessions, scopedMemberIdSet]
  );

  const scopedTacticalEvents = useMemo(
    () => (activeSquadScope === 'all' ? tacticalEvents : tacticalEvents.filter((e) => scopedMemberIdSet.has(e.member_id))),
    [activeSquadScope, tacticalEvents, scopedMemberIdSet]
  );

  const scopedReflections = useMemo(() => {
    if (activeSquadScope === 'all') return reflections;
    return reflections.filter((r) => {
      const author = members.find((m) => m.id === r.member_id);
      return author?.role === 'instructor' || scopedMemberIdSet.has(r.member_id);
    });
  }, [activeSquadScope, reflections, members, scopedMemberIdSet]);

  const scopedNotices = useMemo(() => {
    if (activeSquadScope === 'all') return notices;
    return notices.filter((n) => n.target_squad === 'all' || n.target_squad === activeSquadScope);
  }, [activeSquadScope, notices]);

  const scopedHomeworkReviews = useMemo(
    () =>
      activeSquadScope === 'all'
        ? homeworkReviews
        : homeworkReviews.filter((r) => r.squad_id === activeSquadScope || scopedMemberIdSet.has(r.member_id)),
    [activeSquadScope, homeworkReviews, scopedMemberIdSet]
  );

  const fetchAllFromCloud = useCallback(async (sb: SupabaseClient) => {
    const [mRes, pRes, sRes, cRes, fRes, eRes, rRes, nRes, hrRes] = await Promise.all([
      sb.from('squad_members').select('*').order('sort_order', { ascending: true }),
      sb.from('monthly_plans').select('*'),
      sb.from('schedule_days').select('*').order('date_key', { ascending: true }),
      sb.from('daily_checkins').select('*'),
      sb.from('focus_sessions').select('*').order('completed_at', { ascending: false }).limit(200),
      sb.from('tactical_events').select('*').order('created_at', { ascending: false }).limit(300),
      sb.from('squad_reflections').select('*').order('created_at', { ascending: false }).limit(200),
      sb.from('platoon_notices').select('*').order('pinned', { ascending: false }).order('updated_at', { ascending: false }),
      sb.from('homework_reviews').select('*').order('updated_at', { ascending: false }).limit(400),
    ]);

    if (mRes.error) throw mRes.error;
    if (mRes.data && mRes.data.length > 0) {
      setMembers(
        (mRes.data as SquadMember[]).map((m) => ({
          ...m,
          squad_id: m.squad_id || (m.role === 'instructor' ? 'platoon' : 's1'),
        }))
      );
    }
    if (pRes.data && pRes.data.length > 0) {
      setMonthlyPlans(
        pRes.data.map((row: Record<string, unknown>) => ({
          month_key: String(row.month_key),
          title: String(row.title),
          subtitle: String(row.subtitle || ''),
          objective_title: String(row.objective_title || ''),
          objective_tags: String(row.objective_tags || ''),
          weeks: Array.isArray(row.weeks_json) ? (row.weeks_json as MonthlyPlan['weeks']) : [],
        }))
      );
    }
    if (sRes.data && sRes.data.length > 0) setScheduleDays(sRes.data as ScheduleDay[]);
    if (cRes.data) setCheckins(cRes.data as DailyCheckin[]);
    if (fRes.data) setFocusSessions(fRes.data as FocusSession[]);
    if (eRes.data) setTacticalEvents(eRes.data as TacticalEvent[]);
    if (rRes.data) {
      setReflections(
        rRes.data.map((row: Record<string, unknown>) => ({
          id: String(row.id),
          member_id: String(row.member_id),
          date_key: String(row.date_key),
          category: (row.category as ReflectionCategory) || 'reflection',
          title: String(row.title || ''),
          content: String(row.content || ''),
          status: row.status === 'resolved' ? 'resolved' : 'open',
          likes: Number(row.likes || 0),
          replies: Array.isArray(row.replies_json) ? (row.replies_json as ReflectionReply[]) : [],
          created_at: String(row.created_at || new Date().toISOString()),
          updated_at: String(row.updated_at || new Date().toISOString()),
        }))
      );
    }
    if (!nRes.error && nRes.data) {
      setNotices(
        nRes.data.map((row: Record<string, unknown>) => ({
          id: String(row.id),
          kind: row.kind === 'rule' ? 'rule' : 'announcement',
          title: String(row.title || ''),
          content: String(row.content || ''),
          pinned: Boolean(row.pinned),
          target_squad: String(row.target_squad || 'all'),
          ack_member_ids: Array.isArray(row.ack_member_ids) ? (row.ack_member_ids as string[]) : [],
          created_by: String(row.created_by || SQUAD_INFO.instructor),
          created_at: String(row.created_at || new Date().toISOString()),
          updated_at: String(row.updated_at || new Date().toISOString()),
        }))
      );
    }
    if (!hrRes.error && hrRes.data) {
      setHomeworkReviews(
        hrRes.data.map((row: Record<string, unknown>) => ({
          id: String(row.id),
          member_id: String(row.member_id),
          squad_id: String(row.squad_id || 's1'),
          date_key: String(row.date_key),
          grade: (row.grade as ReviewGrade) || 'good',
          comment: String(row.comment || ''),
          points_awarded: Number(row.points_awarded || 0),
          reviewer_name: String(row.reviewer_name || SQUAD_INFO.instructor),
          created_at: String(row.created_at || new Date().toISOString()),
          updated_at: String(row.updated_at || new Date().toISOString()),
        }))
      );
    }
  }, []);

  // Connect to Supabase & subscribe to Realtime changes whenever cloudConfig changes
  useEffect(() => {
    let active = true;
    if (!cloudConfig.url || !cloudConfig.anonKey) {
      clientRef.current = null;
      setCloudStatus('local');
      setCloudError('');
      return;
    }

    const sb = createCloudClient(cloudConfig);
    if (!sb) {
      setCloudStatus('error');
      setCloudError('云端连接地址格式无效');
      return;
    }
    clientRef.current = sb;
    setCloudStatus('connecting');
    setCloudError('');

    fetchAllFromCloud(sb)
      .then(() => {
        if (!active) return;
        setCloudStatus('connected');
      })
      .catch((err) => {
        if (!active) return;
        setCloudStatus('error');
        setCloudError(err?.message || '连接 Supabase 失败，请检查 URL/Key 或是否已执行建表 SQL');
      });

    const channel = sb
      .channel(`${SQUAD_INFO.storagePrefix}_squad_realtime`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'daily_checkins' }, () => {
        fetchAllFromCloud(sb).catch(() => {});
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'schedule_days' }, () => {
        fetchAllFromCloud(sb).catch(() => {});
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'monthly_plans' }, () => {
        fetchAllFromCloud(sb).catch(() => {});
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'focus_sessions' }, () => {
        fetchAllFromCloud(sb).catch(() => {});
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tactical_events' }, () => {
        fetchAllFromCloud(sb).catch(() => {});
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'squad_members' }, () => {
        fetchAllFromCloud(sb).catch(() => {});
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'squad_reflections' }, () => {
        fetchAllFromCloud(sb).catch(() => {});
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'platoon_notices' }, () => {
        fetchAllFromCloud(sb).catch(() => {});
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'homework_reviews' }, () => {
        fetchAllFromCloud(sb).catch(() => {});
      })
      .subscribe();

    return () => {
      active = false;
      sb.removeChannel(channel);
    };
  }, [cloudConfig, fetchAllFromCloud]);

  const toggleTheme = useCallback(() => {
    setSkinState((prev) => (SKIN_MAP[prev].mode === 'dark' ? 'bento' : 'obsidian'));
  }, []);

  const launchPomodoroForTask = useCallback((title: string, mode?: FocusMode) => {
    setPomodoroTaskTitle(title);
    if (mode) setPomodoroRequestedMode(mode);
    setActiveTab('pomodoro');
  }, []);

  const clearPomodoroRequestedMode = useCallback(() => {
    setPomodoroRequestedMode(null);
  }, []);

  const loginByKey = useCallback(
    async (rawKey: string): Promise<{ ok: boolean; error?: string; memberName?: string }> => {
      const cleaned = rawKey.trim().toUpperCase().replace(/\s+/g, '');
      const norm = normalizeAccessKey(cleaned);
      if (norm.length < 4) {
        return { ok: false, error: `请输入完整的专属登录 KEY（例如 ${SQUAD_INFO.keyPrefix}-XXXXXX）` };
      }

      const sb = clientRef.current || createCloudClient(cloudConfig);
      if (sb && cloudConfig.url && cloudConfig.anonKey) {
        try {
          const { data, error } = await sb.rpc('verify_member_key', { p_key: cleaned });
          if (error) {
            return { ok: false, error: `云端校验失败：${error.message}` };
          }
          const rows = Array.isArray(data) ? data : [];
          const hit = rows[0] as { member_id?: string; canonical_key?: string } | undefined;
          if (!hit?.member_id) {
            return { ok: false, error: '专属 KEY 无效，请核对是否输错或联系班长获取' };
          }
          const canonical = hit.canonical_key || cleaned;
          setCurrentMemberId(hit.member_id);
          setCurrentAccessKey(canonical);
          setAuthNotice('');
          setWelcomePending(true);
          saveSession({ memberId: hit.member_id, accessKey: canonical });
          const matched = members.find((m) => m.id === hit.member_id);
          return { ok: true, memberName: matched?.name };
        } catch {
          return { ok: false, error: '无法连接云端密钥库，请检查网络后重试' };
        }
      }

      // Pure offline local fallback (only when Supabase is not configured)
      let target = members.find((m) => normalizeAccessKey(m.pin || '') === norm);
      if (!target) {
        const configMatch = INITIAL_MEMBERS.find((m) => normalizeAccessKey(m.pin || '') === norm);
        if (configMatch) {
          target = configMatch;
          setMembers((prev) => {
            const exists = prev.some((m) => m.id === configMatch.id);
            if (exists) {
              return prev.map((m) => (m.id === configMatch.id ? { ...m, pin: configMatch.pin } : m));
            }
            return [...prev, configMatch];
          });
        }
      }
      if (!target) {
        return { ok: false, error: '专属 KEY 无效，请检查输入是否正确' };
      }
      setCurrentMemberId(target.id);
      setCurrentAccessKey(target.pin);
      setAuthNotice('');
      setWelcomePending(true);
      saveSession({ memberId: target.id, accessKey: target.pin });
      return { ok: true, memberName: target.name };
    },
    [cloudConfig, members]
  );

  const logout = useCallback(() => {
    setCurrentMemberId(null);
    setCurrentAccessKey('');
    setAuthNotice('');
    setWelcomePending(false);
    saveSession(null);
  }, []);

  // Auto-login via personal magic link (?key=CAMP-XXXXXX), stripping ONLY `key` from URL
  const urlKeyHandledRef = useRef(false);
  useEffect(() => {
    if (urlKeyHandledRef.current || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const urlKey = params.get('key');
    if (!urlKey) return;
    urlKeyHandledRef.current = true;

    params.delete('key');
    const cleanQuery = params.toString();
    const cleanUrl = `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', cleanUrl);

    setAutoLoggingIn(true);
    loginByKey(urlKey)
      .then((res) => {
        if (!res.ok) {
          setAuthNotice(res.error || '专属链接中的 KEY 已失效，请联系班长重新获取');
        }
      })
      .finally(() => setAutoLoggingIn(false));
  }, [loginByKey]);

  // Verify saved session against cloud vault once connected (revokes old device if cadre reset KEY)
  useEffect(() => {
    if (cloudStatus !== 'connected' || !clientRef.current || !currentMemberId || !currentAccessKey) return;
    let cancelled = false;
    clientRef.current
      .rpc('verify_member_key', { p_key: currentAccessKey })
      .then(({ data, error }) => {
        if (cancelled || error) return;
        const rows = Array.isArray(data) ? data : [];
        const hit = rows[0] as { member_id?: string; canonical_key?: string } | undefined;
        if (!hit || hit.member_id !== currentMemberId) {
          setCurrentMemberId(null);
          setCurrentAccessKey('');
          saveSession(null);
          setAuthNotice('你的专属 KEY 已被更新或重置，请使用新 KEY 重新登录');
        } else if (hit.canonical_key && hit.canonical_key !== currentAccessKey) {
          setCurrentAccessKey(hit.canonical_key);
          saveSession({ memberId: currentMemberId, accessKey: hit.canonical_key });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [cloudStatus, currentMemberId, currentAccessKey]);

  const updateMemberKey = useCallback(
    async (
      targetMemberId: string,
      newKey: string
    ): Promise<{ ok: boolean; error?: string; accessKey?: string }> => {
      const clean = newKey.trim().toUpperCase().replace(/\s+/g, '');
      const norm = normalizeAccessKey(clean);
      if (norm.length < 6 || norm.length > 24) {
        return { ok: false, error: 'KEY 必须包含 6~24 位字母或数字' };
      }

      const sb = clientRef.current || createCloudClient(cloudConfig);
      if (sb && cloudConfig.url && cloudConfig.anonKey) {
        const { data, error } = await sb.rpc('update_member_key', {
          p_actor_key: currentAccessKey,
          p_target_member_id: targetMemberId,
          p_new_key: clean,
        });
        if (error) {
          return { ok: false, error: `云端更新失败：${error.message}` };
        }
        const res = (data || {}) as { ok?: boolean; error?: string; access_key?: string };
        if (!res.ok) {
          return { ok: false, error: res.error || '密钥更新失败' };
        }
        const savedKey = res.access_key || clean;
        if (targetMemberId === currentMemberId) {
          setCurrentAccessKey(savedKey);
          saveSession({ memberId: targetMemberId, accessKey: savedKey });
        }
        return { ok: true, accessKey: savedKey };
      }

      // Local offline mode fallback
      const conflict = members.find(
        (m) => m.id !== targetMemberId && normalizeAccessKey(m.pin || '') === norm
      );
      if (conflict) {
        return { ok: false, error: '该 KEY 已被其他战友占用，请换一个' };
      }
      setMembers((prev) => prev.map((m) => (m.id === targetMemberId ? { ...m, pin: clean } : m)));
      if (targetMemberId === currentMemberId) {
        setCurrentAccessKey(clean);
        saveSession({ memberId: targetMemberId, accessKey: clean });
      }
      return { ok: true, accessKey: clean };
    },
    [cloudConfig, currentAccessKey, currentMemberId, members]
  );

  const listAllMemberKeys = useCallback(async (): Promise<{
    ok: boolean;
    keys: Record<string, string>;
    error?: string;
  }> => {
    if (!isCadre) {
      return { ok: false, keys: {}, error: '仅班长与副班长可查看全班密钥' };
    }
    const sb = clientRef.current || createCloudClient(cloudConfig);
    if (sb && cloudConfig.url && cloudConfig.anonKey) {
      const { data, error } = await sb.rpc('cadre_list_member_keys', {
        p_cadre_key: currentAccessKey,
      });
      if (error) {
        return { ok: false, keys: {}, error: error.message };
      }
      const map: Record<string, string> = {};
      if (Array.isArray(data)) {
        for (const row of data as Array<{ member_id: string; access_key: string }>) {
          map[row.member_id] = row.access_key;
        }
      }
      return { ok: true, keys: map };
    }

    const map: Record<string, string> = {};
    const visible = isInstructor ? members : members.filter((m) => m.squad_id === currentMember?.squad_id);
    for (const m of visible) map[m.id] = m.pin;
    return { ok: true, keys: map };
  }, [isCadre, isInstructor, cloudConfig, currentAccessKey, members, currentMember]);

  const updateMemberProfile = useCallback(
    async (memberId: string, patch: { name?: string; avatar_url?: string; avatar_color?: string }) => {
      setMembers((prev) =>
        prev.map((m) =>
          m.id === memberId
            ? {
                ...m,
                ...(patch.name !== undefined ? { name: patch.name } : {}),
                ...(patch.avatar_url !== undefined ? { avatar_url: patch.avatar_url } : {}),
                ...(patch.avatar_color !== undefined ? { avatar_color: patch.avatar_color } : {}),
              }
            : m
        )
      );
      if (clientRef.current && cloudStatus === 'connected') {
        await clientRef.current.from('squad_members').update(patch).eq('id', memberId);
      }
    },
    [cloudStatus]
  );

  const updateMemberExempt = useCallback(
    async (memberId: string, standingExempt: boolean, exemptNote = '') => {
      setMembers((prev) =>
        prev.map((m) =>
          m.id === memberId
            ? { ...m, standing_exempt: standingExempt, exempt_note: exemptNote.trim() }
            : m
        )
      );
      if (clientRef.current && cloudStatus === 'connected') {
        await clientRef.current
          .from('squad_members')
          .update({ standing_exempt: standingExempt, exempt_note: exemptNote.trim() })
          .eq('id', memberId);
      }
    },
    [cloudStatus]
  );

  const getCheckin = useCallback(
    (memberId: string, dateKey: string): DailyCheckin => {
      const found = reconciledCheckins.find((c) => c.member_id === memberId && c.date_key === dateKey);
      if (found) return found;
      return {
        id: `${memberId}_${dateKey}`,
        member_id: memberId,
        date_key: dateKey,
        attended: false,
        input_done: false,
        homework_done: false,
        feedback_done: false,
        declaration_done: false,
        journal_note: '',
        focus_minutes: 0,
        exempt_mode: 'none',
        exempt_reason: '',
        updated_at: new Date().toISOString(),
      };
    },
    [reconciledCheckins]
  );

  const upsertCheckin = useCallback(
    async (memberId: string, dateKey: string, patch: Partial<DailyCheckin>) => {
      const id = `${memberId}_${dateKey}`;
      const existing = reconciledCheckins.find((c) => c.id === id || (c.member_id === memberId && c.date_key === dateKey));
      const next: DailyCheckin = {
        id,
        member_id: memberId,
        date_key: dateKey,
        attended: existing?.attended ?? false,
        input_done: existing?.input_done ?? false,
        homework_done: existing?.homework_done ?? false,
        feedback_done: existing?.feedback_done ?? false,
        declaration_done: existing?.declaration_done ?? false,
        journal_note: existing?.journal_note ?? '',
        focus_minutes: existing?.focus_minutes ?? 0,
        exempt_mode: existing?.exempt_mode ?? 'none',
        exempt_reason: existing?.exempt_reason ?? '',
        ...patch,
        updated_at: new Date().toISOString(),
      };

      setCheckins((prev) => {
        const idx = prev.findIndex((c) => c.id === id || (c.member_id === memberId && c.date_key === dateKey));
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = next;
          return copy;
        }
        return [...prev, next];
      });

      if (clientRef.current && cloudStatus === 'connected') {
        const { error } = await clientRef.current.from('daily_checkins').upsert(next, { onConflict: 'id' });
        if (error) {
          const { exempt_mode: _em, exempt_reason: _er, ...legacyRow } = next;
          await clientRef.current.from('daily_checkins').upsert(legacyRow, { onConflict: 'id' });
        }
      }
    },
    [reconciledCheckins, cloudStatus]
  );

  const logFocusSession = useCallback(
    async (mode: FocusMode, taskTitle: string, minutes: number, dateKey?: string) => {
      if (!currentMember) return;
      const safeMins = Math.max(1, Math.min(300, Math.round(minutes)));
      const dk = dateKey || selectedDate;
      const hasRandomUUID = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function';
      const localId = hasRandomUUID ? crypto.randomUUID() : `fs_${Date.now()}`;
      const session: FocusSession = {
        id: localId,
        member_id: currentMember.id,
        date_key: dk,
        mode,
        task_title: taskTitle,
        minutes: safeMins,
        completed_at: new Date().toISOString(),
      };
      const existingMins = focusSessions
        .filter((f) => f.member_id === currentMember.id && f.date_key === dk)
        .reduce((acc, f) => acc + Number(f.minutes || 0), 0);
      const nextTotal = existingMins + safeMins;

      setFocusSessions((prev) => [session, ...prev]);

      await upsertCheckin(currentMember.id, dk, {
        focus_minutes: nextTotal,
        attended: true,
      });

      if (clientRef.current && cloudStatus === 'connected') {
        const payload: Record<string, unknown> = {
          member_id: session.member_id,
          date_key: session.date_key,
          mode: session.mode,
          task_title: session.task_title,
          minutes: session.minutes,
        };
        if (hasRandomUUID) payload.id = session.id;
        const { data } = await clientRef.current
          .from('focus_sessions')
          .insert(payload)
          .select()
          .single();
        if (data && data.id && data.id !== session.id) {
          setFocusSessions((prev) =>
            prev.map((f) => (f.id === session.id ? { ...f, id: String(data.id) } : f))
          );
        }
      }
    },
    [currentMember, selectedDate, focusSessions, upsertCheckin, cloudStatus]
  );

  const updateFocusSession = useCallback(
    async (id: string, patch: { minutes?: number; task_title?: string }) => {
      const target = focusSessions.find((f) => f.id === id);
      if (!target) return;
      const nextMinutes =
        patch.minutes !== undefined
          ? Math.max(1, Math.min(300, Math.round(patch.minutes)))
          : target.minutes;
      const nextTitle =
        patch.task_title !== undefined ? patch.task_title.trim() || target.task_title : target.task_title;

      const updatedList = focusSessions.map((f) =>
        f.id === id ? { ...f, minutes: nextMinutes, task_title: nextTitle } : f
      );
      setFocusSessions(updatedList);

      const nextTotal = updatedList
        .filter((f) => f.member_id === target.member_id && f.date_key === target.date_key)
        .reduce((acc, f) => acc + Number(f.minutes || 0), 0);

      if (clientRef.current && cloudStatus === 'connected') {
        await clientRef.current
          .from('focus_sessions')
          .update({ minutes: nextMinutes, task_title: nextTitle })
          .eq('id', id);
      }

      await upsertCheckin(target.member_id, target.date_key, {
        focus_minutes: nextTotal,
      });
    },
    [focusSessions, upsertCheckin, cloudStatus]
  );

  const deleteFocusSession = useCallback(
    async (id: string) => {
      const target = focusSessions.find((f) => f.id === id);
      if (!target) return;

      const remaining = focusSessions.filter((f) => f.id !== id);
      setFocusSessions(remaining);

      const nextTotal = remaining
        .filter((f) => f.member_id === target.member_id && f.date_key === target.date_key)
        .reduce((acc, f) => acc + Number(f.minutes || 0), 0);

      if (clientRef.current && cloudStatus === 'connected') {
        await clientRef.current.from('focus_sessions').delete().eq('id', id);
      }

      await upsertCheckin(target.member_id, target.date_key, {
        focus_minutes: nextTotal,
      });
    },
    [focusSessions, upsertCheckin, cloudStatus]
  );

  const addTacticalEvent = useCallback(
    async (evt: Omit<TacticalEvent, 'id' | 'created_at'>) => {
      const full: TacticalEvent = {
        ...evt,
        id: crypto.randomUUID ? crypto.randomUUID() : `ev_${Date.now()}`,
        created_at: new Date().toISOString(),
      };
      setTacticalEvents((prev) => [full, ...prev]);
      if (clientRef.current && cloudStatus === 'connected') {
        await clientRef.current.from('tactical_events').insert({
          member_id: full.member_id,
          date_key: full.date_key,
          rule_label: full.rule_label,
          points: full.points,
          scope: full.scope,
          note: full.note,
          created_by: full.created_by,
        });
      }
    },
    [cloudStatus]
  );

  const deleteTacticalEvent = useCallback(
    async (id: string) => {
      setTacticalEvents((prev) => prev.filter((e) => e.id !== id));
      if (clientRef.current && cloudStatus === 'connected') {
        await clientRef.current.from('tactical_events').delete().eq('id', id);
      }
    },
    [cloudStatus]
  );

  const upsertScheduleDay = useCallback(
    async (day: ScheduleDay) => {
      setScheduleDays((prev) => {
        const idx = prev.findIndex((d) => d.date_key === day.date_key);
        const next = idx >= 0 ? prev.map((x, i) => (i === idx ? day : x)) : [...prev, day];
        return next.sort((a, b) => a.date_key.localeCompare(b.date_key));
      });
      if (clientRef.current && cloudStatus === 'connected') {
        await clientRef.current.from('schedule_days').upsert(day, { onConflict: 'date_key' });
      }
    },
    [cloudStatus]
  );

  const bulkUpsertSchedule = useCallback(
    async (days: ScheduleDay[], plan?: MonthlyPlan) => {
      if (days.length > 0) {
        setScheduleDays((prev) => {
          const map = new Map(prev.map((d) => [d.date_key, d]));
          for (const d of days) map.set(d.date_key, d);
          return Array.from(map.values()).sort((a, b) => a.date_key.localeCompare(b.date_key));
        });
      }
      if (plan) {
        setMonthlyPlans((prev) => {
          const idx = prev.findIndex((p) => p.month_key === plan.month_key);
          if (idx >= 0) return prev.map((p, i) => (i === idx ? plan : p));
          return [...prev, plan];
        });
      }

      if (clientRef.current && cloudStatus === 'connected') {
        if (days.length > 0) {
          await clientRef.current.from('schedule_days').upsert(days, { onConflict: 'date_key' });
        }
        if (plan) {
          await clientRef.current.from('monthly_plans').upsert(
            {
              month_key: plan.month_key,
              title: plan.title,
              subtitle: plan.subtitle,
              objective_title: plan.objective_title,
              objective_tags: plan.objective_tags,
              weeks_json: plan.weeks,
              updated_by: currentMember?.name || '班长',
            },
            { onConflict: 'month_key' }
          );
        }
      }
    },
    [cloudStatus, currentMember]
  );

  const addReflection = useCallback(
    async (input: {
      member_id: string;
      date_key: string;
      category: ReflectionCategory;
      title: string;
      content: string;
    }) => {
      const now = new Date().toISOString();
      const localId = crypto.randomUUID ? crypto.randomUUID() : `ref_${Date.now()}`;
      const row: SquadReflection = {
        id: localId,
        member_id: input.member_id,
        date_key: input.date_key,
        category: input.category,
        title: input.title,
        content: input.content,
        status: input.category === 'blocker' ? 'open' : 'resolved',
        likes: 0,
        replies: [],
        created_at: now,
        updated_at: now,
      };
      setReflections((prev) => [row, ...prev]);

      if (clientRef.current && cloudStatus === 'connected') {
        const { data } = await clientRef.current
          .from('squad_reflections')
          .insert({
            member_id: row.member_id,
            date_key: row.date_key,
            category: row.category,
            title: row.title,
            content: row.content,
            status: row.status,
            likes: 0,
            replies_json: [],
          })
          .select('id')
          .single();
        if (data?.id) {
          setReflections((prev) => prev.map((r) => (r.id === localId ? { ...r, id: String(data.id) } : r)));
        }
      }
    },
    [cloudStatus]
  );

  const toggleReflectionStatus = useCallback(
    async (id: string) => {
      const target = reflections.find((r) => r.id === id);
      if (!target) return;
      const nextStatus: 'open' | 'resolved' = target.status === 'open' ? 'resolved' : 'open';
      setReflections((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: nextStatus, updated_at: new Date().toISOString() } : r))
      );
      if (clientRef.current && cloudStatus === 'connected') {
        await clientRef.current
          .from('squad_reflections')
          .update({ status: nextStatus, updated_at: new Date().toISOString() })
          .eq('id', id);
      }
    },
    [reflections, cloudStatus]
  );

  const likeReflection = useCallback(
    async (id: string) => {
      const target = reflections.find((r) => r.id === id);
      if (!target) return;
      const nextLikes = (target.likes || 0) + 1;
      setReflections((prev) => prev.map((r) => (r.id === id ? { ...r, likes: nextLikes } : r)));
      if (clientRef.current && cloudStatus === 'connected') {
        await clientRef.current.from('squad_reflections').update({ likes: nextLikes }).eq('id', id);
      }
    },
    [reflections, cloudStatus]
  );

  const replyReflection = useCallback(
    async (id: string, content: string) => {
      if (!currentMember || !content.trim()) return;
      const target = reflections.find((r) => r.id === id);
      if (!target) return;
      const reply: ReflectionReply = {
        id: crypto.randomUUID ? crypto.randomUUID() : `rep_${Date.now()}`,
        member_id: currentMember.id,
        member_name: currentMember.name,
        content: content.trim(),
        created_at: new Date().toISOString(),
      };
      const nextReplies = [...target.replies, reply];
      setReflections((prev) =>
        prev.map((r) => (r.id === id ? { ...r, replies: nextReplies, updated_at: new Date().toISOString() } : r))
      );
      if (clientRef.current && cloudStatus === 'connected') {
        await clientRef.current
          .from('squad_reflections')
          .update({ replies_json: nextReplies, updated_at: new Date().toISOString() })
          .eq('id', id);
      }
    },
    [reflections, currentMember, cloudStatus]
  );

  const deleteReflection = useCallback(
    async (id: string) => {
      setReflections((prev) => prev.filter((r) => r.id !== id));
      if (clientRef.current && cloudStatus === 'connected') {
        await clientRef.current.from('squad_reflections').delete().eq('id', id);
      }
    },
    [cloudStatus]
  );

  const upsertNotice = useCallback(
    async (input: {
      id?: string;
      kind: NoticeKind;
      title: string;
      content: string;
      pinned: boolean;
      target_squad: string;
    }) => {
      const now = new Date().toISOString();
      const id = input.id || `${input.kind}_${Date.now()}`;
      const existing = notices.find((n) => n.id === id);
      const next: PlatoonNotice = {
        id,
        kind: input.kind,
        title: input.title.trim(),
        content: input.content.trim(),
        pinned: input.pinned,
        target_squad: input.target_squad || 'all',
        ack_member_ids: existing?.ack_member_ids ?? [],
        created_by: existing?.created_by ?? currentMember?.name ?? SQUAD_INFO.instructor,
        created_at: existing?.created_at ?? now,
        updated_at: now,
      };
      setNotices((prev) => {
        const idx = prev.findIndex((n) => n.id === id);
        const list = idx >= 0 ? prev.map((n, i) => (i === idx ? next : n)) : [next, ...prev];
        return list.sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updated_at.localeCompare(a.updated_at));
      });
      if (clientRef.current && cloudStatus === 'connected') {
        await clientRef.current.from('platoon_notices').upsert(next, { onConflict: 'id' });
      }
    },
    [notices, currentMember, cloudStatus]
  );

  const deleteNotice = useCallback(
    async (id: string) => {
      setNotices((prev) => prev.filter((n) => n.id !== id));
      if (clientRef.current && cloudStatus === 'connected') {
        await clientRef.current.from('platoon_notices').delete().eq('id', id);
      }
    },
    [cloudStatus]
  );

  const ackNotice = useCallback(
    async (id: string) => {
      if (!currentMember) return;
      const target = notices.find((n) => n.id === id);
      if (!target) return;
      if (target.ack_member_ids.includes(currentMember.id)) return;
      const nextAcks = [...target.ack_member_ids, currentMember.id];
      setNotices((prev) => prev.map((n) => (n.id === id ? { ...n, ack_member_ids: nextAcks } : n)));
      if (clientRef.current && cloudStatus === 'connected') {
        await clientRef.current.from('platoon_notices').update({ ack_member_ids: nextAcks }).eq('id', id);
      }
    },
    [currentMember, notices, cloudStatus]
  );

  const upsertHomeworkReview = useCallback(
    async (input: {
      member_id: string;
      squad_id: string;
      date_key: string;
      grade: ReviewGrade;
      comment: string;
      points_awarded: number;
      syncTacticalPoints?: boolean;
    }) => {
      const now = new Date().toISOString();
      const id = `${input.member_id}_${input.date_key}`;
      const existing = homeworkReviews.find((r) => r.id === id);
      const next: HomeworkReview = {
        id,
        member_id: input.member_id,
        squad_id: input.squad_id,
        date_key: input.date_key,
        grade: input.grade,
        comment: input.comment.trim(),
        points_awarded: input.points_awarded,
        reviewer_name: currentMember?.name || SQUAD_INFO.instructor,
        created_at: existing?.created_at ?? now,
        updated_at: now,
      };
      setHomeworkReviews((prev) => {
        const idx = prev.findIndex((r) => r.id === id);
        return idx >= 0 ? prev.map((r, i) => (i === idx ? next : r)) : [next, ...prev];
      });
      if (clientRef.current && cloudStatus === 'connected') {
        await clientRef.current.from('homework_reviews').upsert(next, { onConflict: 'id' });
      }
      if (input.syncTacticalPoints && input.points_awarded !== 0) {
        const label =
          input.grade === 'excellent'
            ? '优秀作业（教官点评）'
            : input.grade === 'improve'
            ? '作业打磨提醒'
            : '教官点评加分';
        await addTacticalEvent({
          member_id: input.member_id,
          date_key: input.date_key,
          rule_label: label,
          points: input.points_awarded,
          scope: 'personal',
          note: input.comment.trim() || `${SQUAD_INFO.instructor}教官点评`,
          created_by: currentMember?.name || SQUAD_INFO.instructor,
        });
      }
    },
    [homeworkReviews, currentMember, cloudStatus, addTacticalEvent]
  );

  const deleteHomeworkReview = useCallback(
    async (id: string) => {
      setHomeworkReviews((prev) => prev.filter((r) => r.id !== id));
      if (clientRef.current && cloudStatus === 'connected') {
        await clientRef.current.from('homework_reviews').delete().eq('id', id);
      }
    },
    [cloudStatus]
  );

  const connectCloud = useCallback(async (cfg: CloudConfig) => {
    saveCloudConfig(cfg);
    setCloudConfig(cfg);
    return true;
  }, []);

  const disconnectCloud = useCallback(() => {
    saveCloudConfig({ url: '', anonKey: '' });
    setCloudConfig({ url: '', anonKey: '' });
  }, []);

  const seedCloudData = useCallback(async () => {
    const sb = clientRef.current;
    if (!sb || cloudStatus !== 'connected') {
      return { ok: false, message: '请先连接 Supabase 云端后再同步初始化数据' };
    }
    try {
      const safeMembers = members.map((m) => ({ ...m, pin: '' }));
      const mErr = (await sb.from('squad_members').upsert(safeMembers, { onConflict: 'id' })).error;
      if (mErr) throw mErr;
      const pPayload = monthlyPlans.map((p) => ({
        month_key: p.month_key,
        title: p.title,
        subtitle: p.subtitle,
        objective_title: p.objective_title,
        objective_tags: p.objective_tags,
        weeks_json: p.weeks,
        updated_by: currentMember?.name || '班长',
      }));
      const pErr = (await sb.from('monthly_plans').upsert(pPayload, { onConflict: 'month_key' })).error;
      if (pErr) throw pErr;
      const sErr = (await sb.from('schedule_days').upsert(scheduleDays, { onConflict: 'date_key' })).error;
      if (sErr) throw sErr;
      return { ok: true, message: `已成功推送 ${members.length} 名战友与 ${scheduleDays.length} 天日程至云端！` };
    } catch (e: unknown) {
      return { ok: false, message: (e as Error)?.message || '推送失败，请检查表权限' };
    }
  }, [cloudStatus, members, monthlyPlans, scheduleDays, currentMember]);

  const refreshCloud = useCallback(async () => {
    if (clientRef.current) {
      await fetchAllFromCloud(clientRef.current);
    }
  }, [fetchAllFromCloud]);

  const exportBackupJson = useCallback(() => {
    return JSON.stringify(
      {
        version: 1,
        exportedAt: new Date().toISOString(),
        members,
        monthlyPlans,
        scheduleDays,
        checkins,
        focusSessions,
        tacticalEvents,
      },
      null,
      2
    );
  }, [members, monthlyPlans, scheduleDays, checkins, focusSessions, tacticalEvents]);

  const importBackupJson = useCallback((raw: string) => {
    try {
      const parsed = JSON.parse(raw) as Partial<PersistedLocal>;
      if (parsed.members?.length) setMembers(parsed.members);
      if (parsed.monthlyPlans?.length) setMonthlyPlans(parsed.monthlyPlans);
      if (parsed.scheduleDays?.length) setScheduleDays(parsed.scheduleDays);
      if (parsed.checkins) setCheckins(parsed.checkins);
      if (parsed.focusSessions) setFocusSessions(parsed.focusSessions);
      if (parsed.tacticalEvents) setTacticalEvents(parsed.tacticalEvents);
      return { ok: true, message: '备份数据恢复成功！' };
    } catch {
      return { ok: false, message: 'JSON 格式有误，请检查备份文件' };
    }
  }, []);

  return (
    <CampContext.Provider
      value={{
        activeTab,
        setActiveTab,
        skin,
        setSkin,
        cycleSkin,
        theme,
        toggleTheme,
        selectedDate,
        setSelectedDate,
        pomodoroTaskTitle,
        setPomodoroTaskTitle,
        launchPomodoroForTask,
        pomodoroRequestedMode,
        clearPomodoroRequestedMode,
        allMembers: members,
        members: scopedMembers,
        currentMember,
        currentAccessKey,
        authNotice,
        autoLoggingIn,
        welcomePending,
        dismissWelcome,
        loginByKey,
        logout,
        updateMemberKey,
        listAllMemberKeys,
        updateMemberProfile,
        updateMemberExempt,
        isInstructor,
        isCadre,
        activeSquadScope,
        setActiveSquadScope,
        monthlyPlans,
        scheduleDays,
        allCheckins: reconciledCheckins,
        checkins: scopedCheckins,
        focusSessions: scopedFocusSessions,
        tacticalEvents: scopedTacticalEvents,
        reflections: scopedReflections,
        notices: scopedNotices,
        allHomeworkReviews: homeworkReviews,
        homeworkReviews: scopedHomeworkReviews,
        getCheckin,
        upsertCheckin,
        logFocusSession,
        updateFocusSession,
        deleteFocusSession,
        addTacticalEvent,
        deleteTacticalEvent,
        upsertScheduleDay,
        bulkUpsertSchedule,
        addReflection,
        toggleReflectionStatus,
        likeReflection,
        replyReflection,
        deleteReflection,
        upsertNotice,
        deleteNotice,
        ackNotice,
        upsertHomeworkReview,
        deleteHomeworkReview,
        cloudConfig,
        cloudStatus,
        cloudError,
        connectCloud,
        disconnectCloud,
        seedCloudData,
        refreshCloud,
        exportBackupJson,
        importBackupJson,
      }}
    >
      {children}
    </CampContext.Provider>
  );
};

export function useCamp() {
  const ctx = useContext(CampContext);
  if (!ctx) throw new Error('useCamp must be used inside CampProvider');
  return ctx;
}
