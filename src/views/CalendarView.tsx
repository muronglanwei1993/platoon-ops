import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Edit3,
  FileUp,
  Timer,
  X,
} from 'lucide-react';
import { useCamp } from '../lib/store';
import { SCHEDULE_TYPE_META, YEAR_MONTHS } from '../data/campData';
import type { MonthlyPlan, ScheduleDay, ScheduleType } from '../types';

const ALL_TYPES: ScheduleType[] = ['阅读', '直播', '写作', '表达', '模型', '录制', '假期', '休整'];

const SAMPLE_FEB_JSON = `{
  "plan": {
    "month_key": "2027-02",
    "title": "二月",
    "subtitle": "2027 年 02 月 · 习惯稳固与表达进阶月",
    "objective_title": "习惯巩固与模型深化",
    "objective_tags": "《原子习惯》 | 长期主义 | 成长型思维 | 事件分享",
    "weeks": [
      { "code": "W05", "name": "蓄力", "range": "02.01 - 02.07", "desc": "习惯系统建立" },
      { "code": "W06", "name": "精进", "range": "02.08 - 02.14", "desc": "长期主义强化" }
    ]
  },
  "days": [
    {
      "date_key": "2027-02-01",
      "month_key": "2027-02",
      "week_code": "W05",
      "weekday": "周一",
      "type": "直播",
      "title": "主讲直播讲解",
      "topic": "《原子习惯》启动课",
      "detail": "建立让微小正确行为自动发生的系统",
      "time_range": "20:00 - 22:00",
      "homework": "特种兵日记",
      "reviewer": "教官点评",
      "special_tag": "",
      "is_big_class": false
    }
  ]
}`;

export const CalendarView: React.FC = () => {
  const {
    monthlyPlans,
    scheduleDays,
    currentMember,
    getCheckin,
    setSelectedDate,
    setActiveTab,
    launchPomodoroForTask,
    upsertScheduleDay,
    bulkUpsertSchedule,
    theme,
  } = useCamp();

  const [activeMonth, setActiveMonth] = useState<string>('2027-01');
  const [filterType, setFilterType] = useState<ScheduleType | '全部'>('全部');
  const [detailDay, setDetailDay] = useState<ScheduleDay | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importTab, setImportTab] = useState<'single' | 'bulk'>('single');
  const [bulkJson, setBulkJson] = useState(SAMPLE_FEB_JSON);
  const [importMsg, setImportMsg] = useState('');

  // Single day editor form
  const [formDay, setFormDay] = useState<ScheduleDay>({
    date_key: '2027-02-01',
    month_key: '2027-02',
    week_code: 'W05',
    weekday: '周一',
    type: '直播',
    title: '',
    topic: '',
    detail: '',
    time_range: '20:00 - 21:00',
    homework: '特种兵日记',
    reviewer: '教官点评',
    special_tag: '',
    is_big_class: false,
  });

  const currentPlan = useMemo(
    () =>
      monthlyPlans.find((p) => p.month_key === activeMonth) || {
        month_key: activeMonth,
        title: YEAR_MONTHS.find((m) => m.key === activeMonth)?.short || activeMonth,
        subtitle: '该月日程尚未导入，点击右上角「更新/导入月度日程」即可一键发布给全班。',
        objective_title: '待发布月度目标',
        objective_tags: '保持每日 200 天韧性打卡与刻意练习节奏',
        weeks: [],
      },
    [monthlyPlans, activeMonth]
  );

  const monthDays = useMemo(
    () => scheduleDays.filter((d) => d.month_key === activeMonth),
    [scheduleDays, activeMonth]
  );

  const typeCounts = useMemo(() => {
    const map: Record<string, number> = { 全部: monthDays.length };
    for (const t of ALL_TYPES) map[t] = 0;
    for (const d of monthDays) map[d.type] = (map[d.type] || 0) + 1;
    return map;
  }, [monthDays]);

  const weekGroups = useMemo(() => {
    const codes = Array.from(new Set(monthDays.map((d) => d.week_code)));
    return codes.map((code) => {
      const meta = currentPlan.weeks.find((w) => w.code === code) || {
        code,
        name: '训练周',
        range: '',
        desc: '',
      };
      const days = monthDays.filter(
        (d) => d.week_code === code && (filterType === '全部' || d.type === filterType)
      );
      return { meta, days };
    });
  }, [monthDays, currentPlan, filterType]);

  const openEditorForDay = (day?: ScheduleDay) => {
    if (day) {
      setFormDay(day);
    } else {
      setFormDay({
        date_key: `${activeMonth}-01`,
        month_key: activeMonth,
        week_code: 'W01',
        weekday: '周一',
        type: '直播',
        title: '',
        topic: '',
        detail: '',
        time_range: '20:00 - 21:00',
        homework: '特种兵日记',
        reviewer: '教官点评',
        special_tag: '',
        is_big_class: false,
      });
    }
    setImportTab('single');
    setImportMsg('');
    setImportOpen(true);
  };

  const handleSaveSingle = async () => {
    if (!formDay.date_key || !formDay.title.trim()) {
      setImportMsg('请填写日期与日程标题');
      return;
    }
    await upsertScheduleDay({ ...formDay, month_key: formDay.month_key || activeMonth });
    setImportMsg(`已保存 ${formDay.date_key} 日程并同步！`);
    setActiveMonth(formDay.month_key || activeMonth);
  };

  const handleBulkImport = async () => {
    try {
      const parsed = JSON.parse(bulkJson) as { plan?: MonthlyPlan; days?: ScheduleDay[] } | ScheduleDay[];
      const days = Array.isArray(parsed) ? parsed : parsed.days || [];
      const plan = Array.isArray(parsed) ? undefined : parsed.plan;
      if (!days.length) {
        setImportMsg('未识别到有效的 days 日程数组');
        return;
      }
      await bulkUpsertSchedule(days, plan);
      const targetMonth = plan?.month_key || days[0].month_key;
      setActiveMonth(targetMonth);
      setImportMsg(`成功导入 ${days.length} 天日程至 ${targetMonth}，全班已同步更新！`);
    } catch {
      setImportMsg('JSON 解析失败，请检查引号和逗号格式');
    }
  };

  return (
    <div className="space-y-5">
      {/* 12-Month Top Strip */}
      <div className="card-luxury p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-black tracking-[0.16em] truncate" style={{ color: 'var(--gold)' }}>
              2027 · 全年作战日历
            </span>
            <span className="hidden sm:inline text-xs" style={{ color: 'var(--text-muted)' }}>
              YEAR PLANNER
            </span>
          </div>
          <button
            onClick={() => openEditorForDay()}
            className="px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 btn-skin-primary"
          >
            <CalendarPlus className="w-3.5 h-3.5 shrink-0" />
            更新日程
          </button>
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {YEAR_MONTHS.map((m) => {
            const count = scheduleDays.filter((d) => d.month_key === m.key).length;
            const active = m.key === activeMonth;
            return (
              <button
                key={m.key}
                onClick={() => {
                  setActiveMonth(m.key);
                  setFilterType('全部');
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 border transition-all flex items-center gap-1.5"
                style={{
                  background: active ? 'var(--gold-bg)' : 'var(--bg-surface-3)',
                  borderColor: active ? 'var(--gold)' : 'var(--border-subtle)',
                  color: active ? 'var(--gold-hi)' : 'var(--text-secondary)',
                }}
              >
                <span>{m.short}</span>
                {count > 0 && (
                  <span className="text-[10px] opacity-80">({count})</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Month Objective Banner (Faithful to Uploaded Jan Calendar!) */}
      <div className="card-luxury p-4 sm:p-6">
        <div
          className="rounded-xl px-3.5 py-2.5 sm:px-4 sm:py-3 mb-4 sm:mb-5 border flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3"
          style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-strong)' }}
        >
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-extrabold tracking-wider whitespace-nowrap" style={{ color: 'var(--gold)' }}>
              本月训练目标
            </span>
            <span className="text-sm sm:text-base font-black">{currentPlan.objective_title}</span>
          </div>
          <div className="text-xs sm:text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
            {currentPlan.objective_tags}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-4 sm:mb-5">
          <div>
            <div className="text-[10px] sm:text-[11px] font-bold tracking-[0.22em] mb-1" style={{ color: 'var(--gold)' }}>
              SPECIAL FORCES TRAINING · {activeMonth.replace('-', ' / ')}
            </div>
            <div className="flex items-baseline gap-2.5">
              <h2 className="text-3xl sm:text-4xl font-black font-skin-heading">{currentPlan.title}</h2>
              <span className="text-base sm:text-lg tracking-[0.2em] font-light" style={{ color: 'var(--text-muted)' }}>
                {YEAR_MONTHS.find((m) => m.key === activeMonth)?.en}
              </span>
            </div>
            <p className="text-xs sm:text-sm mt-1.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {currentPlan.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:flex sm:gap-5 w-full sm:w-auto">
            <div className="card-inset rounded-xl py-2 px-2 sm:p-0 sm:bg-transparent sm:border-0 text-center sm:text-right">
              <div className="text-xl sm:text-2xl font-black" style={{ color: 'var(--gold-hi)' }}>{monthDays.length}</div>
              <div className="text-[10px] sm:text-[11px] whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>已排日程(天)</div>
            </div>
            <div className="card-inset rounded-xl py-2 px-2 sm:p-0 sm:bg-transparent sm:border-0 text-center sm:text-right">
              <div className="text-xl sm:text-2xl font-black">{currentPlan.weeks.length || weekGroups.length}</div>
              <div className="text-[10px] sm:text-[11px] whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>训练周次</div>
            </div>
            <div className="card-inset rounded-xl py-2 px-2 sm:p-0 sm:bg-transparent sm:border-0 text-center sm:text-right">
              <div className="text-xl sm:text-2xl font-black" style={{ color: 'var(--minus)' }}>
                {monthDays.filter((d) => d.is_big_class).length}
              </div>
              <div className="text-[10px] sm:text-[11px] whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>大课红线日</div>
            </div>
          </div>
        </div>

        {/* Week Phase Strip (Horizontal swipe on mobile to avoid 2+2+1 orphan card!) */}
        {currentPlan.weeks.length > 0 && (
          <div className="flex sm:grid sm:grid-cols-5 gap-2.5 overflow-x-auto no-scrollbar mb-4 sm:mb-5 -mx-0.5 px-0.5">
            {currentPlan.weeks.map((w) => (
              <div key={w.code} className="card-inset rounded-xl p-3 min-w-[154px] sm:min-w-0 shrink-0 sm:shrink">
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="text-[11px] font-black" style={{ color: 'var(--gold)' }}>{w.code}</span>
                  <span className="text-sm font-extrabold">{w.name}</span>
                </div>
                <div className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>{w.range}</div>
                <div className="text-[11px] mt-1 leading-snug" style={{ color: 'var(--text-secondary)' }}>{w.desc}</div>
              </div>
            ))}
          </div>
        )}

        {/* Type Filters (Single crisp swipe line on mobile) */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <span className="text-xs font-bold mr-0.5 whitespace-nowrap shrink-0" style={{ color: 'var(--text-muted)' }}>筛选：</span>
          <button
            onClick={() => setFilterType('全部')}
            className="px-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap shrink-0"
            style={{
              background: filterType === '全部' ? 'var(--gold-bg)' : 'var(--bg-surface-3)',
              borderColor: filterType === '全部' ? 'var(--gold)' : 'var(--border-subtle)',
              color: filterType === '全部' ? 'var(--gold-hi)' : 'var(--text-secondary)',
            }}
          >
            全部 {typeCounts['全部']}
          </button>
          {ALL_TYPES.map((t) => {
            const meta = SCHEDULE_TYPE_META[t];
            const active = filterType === t;
            return (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className="px-2.5 py-1 rounded-full text-xs font-bold border flex items-center gap-1.5 whitespace-nowrap shrink-0"
                style={{
                  background: active ? (theme === 'dark' ? meta.bgDark : meta.bgLight) : 'var(--bg-surface-3)',
                  borderColor: active ? meta.color : 'var(--border-subtle)',
                  color: active ? meta.color : 'var(--text-secondary)',
                }}
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: meta.color }} />
                {t} {typeCounts[t] || 0}
              </button>
            );
          })}
        </div>
      </div>

      {/* Calendar Weekly Rows */}
      {monthDays.length === 0 ? (
        <div className="card-luxury rounded-2xl p-10 text-center">
          <p className="text-base font-bold mb-2">{currentPlan.title}日程暂未导入</p>
          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            下个月官方发出新日程后，点击下方按钮即可通过 JSON 批量导入或逐日录入，全班云端秒级更新。
          </p>
          <button
            onClick={() => {
              setImportTab('bulk');
              setImportOpen(true);
            }}
            className="px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5"
            style={{ background: 'linear-gradient(135deg, #F0CE7D, #C69332)', color: '#0D1410' }}
          >
            <FileUp className="w-4 h-4" /> 一键批量导入该月日程
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {weekGroups.map(({ meta, days }) =>
            days.length === 0 ? null : (
              <div key={meta.code} className="card-luxury rounded-2xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black px-2 py-0.5 rounded" style={{ background: 'var(--gold-bg)', color: 'var(--gold-hi)' }}>
                      {meta.code} · {meta.name}
                    </span>
                    <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>{meta.range}</span>
                  </div>
                  <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{meta.desc}</span>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-7 gap-2 sm:gap-2.5">
                  {days.map((d) => {
                    const tMeta = SCHEDULE_TYPE_META[d.type];
                    const ck = currentMember ? getCheckin(currentMember.id, d.date_key) : null;
                    const done = ck?.attended && ck?.homework_done;
                    const dayNum = d.date_key.slice(8, 10);
                    const isPrevMonth = d.date_key.slice(0, 7) !== activeMonth;
                    return (
                      <button
                        key={d.date_key}
                        onClick={() => setDetailDay(d)}
                        className="text-left rounded-xl p-2.5 sm:p-3 border transition-all hover:translate-y-[-2px] flex flex-col justify-between min-h-[146px] sm:min-h-[168px]"
                        style={{
                          background: d.is_big_class
                            ? 'var(--minus-bg)'
                            : done
                            ? 'var(--plus-bg)'
                            : 'var(--bg-surface-3)',
                          borderColor: d.is_big_class
                            ? 'var(--minus)'
                            : done
                            ? 'var(--plus)'
                            : 'var(--border-subtle)',
                        }}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1 mb-2">
                            <div className="flex items-baseline gap-1 whitespace-nowrap">
                              <span className={`${isPrevMonth ? 'text-sm' : 'text-lg'} font-black leading-none`}>
                                {isPrevMonth ? d.date_key.slice(5).replace('-', '.') : dayNum}
                              </span>
                              <span className="text-[10px] whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>
                                {d.weekday}
                              </span>
                            </div>
                            <span
                              className="text-[10px] font-bold px-1.5 py-0.5 rounded border whitespace-nowrap shrink-0"
                              style={{
                                color: tMeta.color,
                                background: theme === 'dark' ? tMeta.bgDark : tMeta.bgLight,
                                borderColor: tMeta.border,
                              }}
                            >
                              {d.type}
                            </span>
                          </div>

                          <div className="text-xs font-extrabold leading-snug mb-1">{d.title}</div>
                          <div className="text-[11px] font-bold mb-1" style={{ color: 'var(--gold-hi)' }}>
                            {d.topic}
                          </div>
                          <p className="text-[11px] leading-snug line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                            {d.detail}
                          </p>
                        </div>

                        <div className="mt-2.5 pt-2 border-t text-[10px] space-y-0.5" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}>
                          <div className="flex items-center justify-between">
                            <span className="truncate">作业：{d.homework}</span>
                            {done && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--plus)' }} />}
                          </div>
                          <div className="flex items-center justify-between">
                            <span>{d.reviewer}</span>
                            {d.is_big_class && (
                              <span className="font-extrabold flex items-center gap-0.5" style={{ color: 'var(--minus)' }}>
                                <AlertTriangle className="w-3 h-3" /> 红线
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )
          )}
        </div>
      )}

      {/* Day Detail Modal */}
      {detailDay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-md card-luxury rounded-2xl p-6">
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="text-xs font-bold" style={{ color: 'var(--gold)' }}>
                  {detailDay.date_key} · {detailDay.weekday} · {detailDay.week_code}
                </div>
                <h3 className="text-xl font-black mt-1">
                  {detailDay.title} · {detailDay.topic}
                </h3>
              </div>
              <button onClick={() => setDetailDay(null)} className="p-1.5 rounded-lg" style={{ background: 'var(--bg-surface-3)' }}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm leading-relaxed mb-4" style={{ color: 'var(--text-secondary)' }}>
              {detailDay.detail}
            </p>

            <div className="grid grid-cols-2 gap-2.5 mb-5 text-xs">
              <div className="card-inset rounded-xl p-3">
                <div style={{ color: 'var(--text-muted)' }} className="flex items-center gap-1 mb-1">
                  <Clock className="w-3.5 h-3.5" /> 时间安排
                </div>
                <div className="font-bold">{detailDay.time_range || '弹性安排'}</div>
              </div>
              <div className="card-inset rounded-xl p-3">
                <div style={{ color: 'var(--text-muted)' }} className="mb-1">作业与点评</div>
                <div className="font-bold" style={{ color: 'var(--gold-hi)' }}>
                  {detailDay.homework}（{detailDay.reviewer}）
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  setSelectedDate(detailDay.date_key);
                  setActiveTab('today');
                  setDetailDay(null);
                }}
                className="flex-1 px-4 py-2.5 rounded-xl text-xs font-extrabold whitespace-nowrap btn-skin-primary"
              >
                切到该日去打卡
              </button>
              <button
                onClick={() => {
                  launchPomodoroForTask(`${detailDay.title}：${detailDay.topic}`, detailDay.is_big_class ? 'deep' : 'pomodoro');
                  setDetailDay(null);
                }}
                className="px-3.5 py-2.5 rounded-xl text-xs font-bold border flex items-center gap-1 whitespace-nowrap"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--gold-hi)' }}
              >
                <Timer className="w-3.5 h-3.5 shrink-0" /> 开启番茄钟
              </button>
              <button
                onClick={() => {
                  const target = detailDay;
                  setDetailDay(null);
                  openEditorForDay(target);
                }}
                className="p-2.5 rounded-xl border"
                title="编辑该日日程"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <Edit3 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Monthly Schedule Editor & Bulk Import Modal */}
      {importOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="w-full max-w-2xl card-luxury rounded-2xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <h3 className="text-lg font-extrabold">月度作战日程更新中心（2027 全年支持）</h3>
              <button onClick={() => setImportOpen(false)} className="p-1.5 rounded-lg" style={{ background: 'var(--bg-surface-3)' }}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-2 mb-4">
              <button
                onClick={() => setImportTab('single')}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold border"
                style={{
                  background: importTab === 'single' ? 'var(--gold-bg)' : 'var(--bg-surface-3)',
                  borderColor: importTab === 'single' ? 'var(--gold)' : 'var(--border-subtle)',
                  color: importTab === 'single' ? 'var(--gold-hi)' : 'var(--text-secondary)',
                }}
              >
                单日新增 / 编辑
              </button>
              <button
                onClick={() => setImportTab('bulk')}
                className="px-3.5 py-1.5 rounded-lg text-xs font-bold border"
                style={{
                  background: importTab === 'bulk' ? 'var(--gold-bg)' : 'var(--bg-surface-3)',
                  borderColor: importTab === 'bulk' ? 'var(--gold)' : 'var(--border-subtle)',
                  color: importTab === 'bulk' ? 'var(--gold-hi)' : 'var(--text-secondary)',
                }}
              >
                整月 JSON 批量导入（推荐）
              </button>
            </div>

            {importTab === 'single' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block mb-1 font-bold" style={{ color: 'var(--text-muted)' }}>日期 (YYYY-MM-DD)</label>
                  <input
                    type="date"
                    value={formDay.date_key}
                    onChange={(e) => setFormDay({ ...formDay, date_key: e.target.value, month_key: e.target.value.slice(0, 7) })}
                    className="w-full rounded-xl px-3 py-2 border outline-none"
                    style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold" style={{ color: 'var(--text-muted)' }}>归属月份 (YYYY-MM)</label>
                  <input
                    value={formDay.month_key}
                    onChange={(e) => setFormDay({ ...formDay, month_key: e.target.value })}
                    className="w-full rounded-xl px-3 py-2 border outline-none"
                    style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold" style={{ color: 'var(--text-muted)' }}>周次 / 星期</label>
                  <div className="flex gap-2">
                    <input
                      value={formDay.week_code}
                      onChange={(e) => setFormDay({ ...formDay, week_code: e.target.value })}
                      placeholder="W05"
                      className="w-1/2 rounded-xl px-3 py-2 border outline-none"
                      style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                    />
                    <input
                      value={formDay.weekday}
                      onChange={(e) => setFormDay({ ...formDay, weekday: e.target.value })}
                      placeholder="周一"
                      className="w-1/2 rounded-xl px-3 py-2 border outline-none"
                      style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                    />
                  </div>
                </div>
                <div>
                  <label className="block mb-1 font-bold" style={{ color: 'var(--text-muted)' }}>科目类型</label>
                  <select
                    value={formDay.type}
                    onChange={(e) => setFormDay({ ...formDay, type: e.target.value as ScheduleType })}
                    className="w-full rounded-xl px-3 py-2 border outline-none"
                    style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                  >
                    {ALL_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-bold" style={{ color: 'var(--text-muted)' }}>主标题</label>
                  <input
                    value={formDay.title}
                    onChange={(e) => setFormDay({ ...formDay, title: e.target.value })}
                    placeholder="如：主讲直播讲解"
                    className="w-full rounded-xl px-3 py-2 border outline-none"
                    style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold" style={{ color: 'var(--text-muted)' }}>课程主题</label>
                  <input
                    value={formDay.topic}
                    onChange={(e) => setFormDay({ ...formDay, topic: e.target.value })}
                    placeholder="如：《原子习惯》"
                    className="w-full rounded-xl px-3 py-2 border outline-none"
                    style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block mb-1 font-bold" style={{ color: 'var(--text-muted)' }}>详细任务说明</label>
                  <input
                    value={formDay.detail}
                    onChange={(e) => setFormDay({ ...formDay, detail: e.target.value })}
                    className="w-full rounded-xl px-3 py-2 border outline-none"
                    style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                  />
                </div>
                <div>
                  <label className="block mb-1 font-bold" style={{ color: 'var(--text-muted)' }}>时间 / 作业</label>
                  <div className="flex gap-2">
                    <input
                      value={formDay.time_range}
                      onChange={(e) => setFormDay({ ...formDay, time_range: e.target.value })}
                      className="w-1/2 rounded-xl px-3 py-2 border outline-none"
                      style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                    />
                    <input
                      value={formDay.homework}
                      onChange={(e) => setFormDay({ ...formDay, homework: e.target.value })}
                      className="w-1/2 rounded-xl px-3 py-2 border outline-none"
                      style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                    />
                  </div>
                </div>
                <div className="flex items-end justify-between gap-2">
                  <div className="flex-1">
                    <label className="block mb-1 font-bold" style={{ color: 'var(--text-muted)' }}>点评人</label>
                    <input
                      value={formDay.reviewer}
                      onChange={(e) => setFormDay({ ...formDay, reviewer: e.target.value })}
                      className="w-full rounded-xl px-3 py-2 border outline-none"
                      style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                    />
                  </div>
                  <label className="flex items-center gap-1.5 pb-2 cursor-pointer font-bold" style={{ color: 'var(--minus)' }}>
                    <input
                      type="checkbox"
                      checked={formDay.is_big_class}
                      onChange={(e) => setFormDay({ ...formDay, is_big_class: e.target.checked })}
                    />
                    大课红线日
                  </label>
                </div>
                <div className="sm:col-span-2 pt-2">
                  <button
                    onClick={handleSaveSingle}
                    className="px-5 py-2.5 rounded-xl font-extrabold text-xs"
                    style={{ background: 'linear-gradient(135deg, #F0CE7D, #C69332)', color: '#0D1410' }}
                  >
                    保存该日日程并同步全班
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  下个月官方发布新日程表图时，直接把图发给 AI 转成下方 JSON 格式粘贴进来，点击一键导入即可整月更新并云端推送给全班 10 人：
                </p>
                <textarea
                  rows={12}
                  value={bulkJson}
                  onChange={(e) => setBulkJson(e.target.value)}
                  className="w-full rounded-xl p-3 font-mono text-xs border outline-none"
                  style={{ background: 'var(--bg-surface-3)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                />
                <button
                  onClick={handleBulkImport}
                  className="px-5 py-2.5 rounded-xl font-extrabold text-xs"
                  style={{ background: 'linear-gradient(135deg, #F0CE7D, #C69332)', color: '#0D1410' }}
                >
                  一键批量导入并同步全班
                </button>
              </div>
            )}

            {importMsg && (
              <div className="mt-4 rounded-xl px-3.5 py-2.5 text-xs font-bold" style={{ background: 'var(--gold-bg)', color: 'var(--gold-hi)' }}>
                {importMsg}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
