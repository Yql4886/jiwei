import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import HabitIcon, { HABIT_ICON_CHOICES } from '../components/HabitIcon';
import InlineBanner from '../components/InlineBanner';
import Sprout from '../components/Sprout';
import { SkeletonRows } from '../components/Skeleton';
import { useHabits } from '../hooks/useHabits';
import { useSubmit } from '../hooks/useSubmit';
import { useToast } from '../hooks/useToast';
import { api } from '../api';
import type { Habit, Template } from '../types';
import { weekdayNames, weekdaySummary } from '../lib/date';
import { extractDurationMinutes, replaceDurationMinutes } from '../lib/habitDuration';
import { isNative } from '../lib/native';

/* 图标选择器显示的是线性图标，但**存进数据的仍然是 emoji 字符串**：
   已有用户的习惯与系统模板都是 emoji，改字段要写数据迁移，收益为零。 */
const ICON_LABELS: Record<string, string> = {
  '🌱': '小苗',
  '💧': '喝水',
  '📖': '阅读',
  '🏃': '跑步',
  '🧘': '冥想',
  '✍️': '写作',
  '🗣️': '口语',
  '🌙': '早睡',
  '📵': '少刷手机',
  '🎯': '目标',
  '🍎': '饮食',
  '🧠': '记忆',
};

function habitIconLabel(icon: string): string {
  return ICON_LABELS[icon] ?? '习惯';
}

interface HabitFormState {
  id?: number;
  name: string;
  durationMinutes: number | null;
  icon: string;
  frequencyType: 'daily' | 'weekly' | 'weekdays';
  weeklyTarget: number;
  weekdays: number[];
  reminderTime: string;
  reminderEnabled: boolean;
}

const EMPTY_FORM: HabitFormState = {
  name: '',
  durationMinutes: null,
  icon: '🌱',
  frequencyType: 'daily',
  weeklyTarget: 3,
  weekdays: [1, 2, 3, 4, 5],
  reminderTime: '20:00',
  reminderEnabled: false,
};

/** 只含零宽字符/空白也算"看起来是空的"（测试方案 TC-HAB-030） */
const ZERO_WIDTH = /[\u200B-\u200D\u2060\uFEFF]/g;

type FieldName = 'name' | 'weekdays' | 'reminder';

/**
 * 专注时长的「− 数字 +」（TC-31）。
 *
 * 旧版中间是个只读的 `<strong>`，用户只能在 1 分钟一档里点几百下；
 * 现在点数字直接弹数字键盘，失焦即校验并夹到 1–180。
 */
function DurationStepper({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (minutes: number | null) => void;
}) {
  const [draft, setDraft] = useState(value === null ? '' : String(value));

  useEffect(() => {
    setDraft(value === null ? '' : String(value));
  }, [value]);

  const clamp = (minutes: number) => Math.min(180, Math.max(1, Math.round(minutes)));

  return (
    <div className="stepper stepper-input">
      <button
        type="button"
        aria-label="减少专注时长"
        onClick={() => onChange(value === null ? 25 : clamp(value - 1))}
      >
        −
      </button>
      <span className="stepper-value">
        <input
          className="input num stepper-number"
          type="number"
          inputMode="numeric"
          min={1}
          max={180}
          value={draft}
          placeholder="未设置"
          aria-label="专注时长（分钟），可直接输入"
          onChange={(event) => setDraft(event.target.value)}
          onFocus={(event) => event.currentTarget.select()}
          onBlur={() => {
            if (draft.trim() === '') {
              onChange(null);
              return;
            }
            const next = clamp(Number(draft) || 25);
            setDraft(String(next));
            onChange(next);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
        />
        <span className="muted">分钟</span>
      </span>
      <button
        type="button"
        aria-label="增加专注时长"
        onClick={() => onChange(value === null ? 25 : clamp(value + 1))}
      >
        +
      </button>
    </div>
  );
}

export default function HabitsPage() {
  const { habits, error: habitsError, refresh, upsert, remove, addFromTemplate } = useHabits();
  const { showToast } = useToast();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [templatesLoading, setTemplatesLoading] = useState(true);
  const [templatesError, setTemplatesError] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [form, setForm] = useState<HabitFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<{ field: FieldName; message: string } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Habit | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [pendingTemplateId, setPendingTemplateId] = useState<number | null>(null);

  const offline = typeof navigator !== 'undefined' && !navigator.onLine;

  /* 保存带硬时限：到点必须离开「保存中」，落到一个终态（方案 §5.1 硬规则 2） */
  const saveSubmit = useSubmit<void>(
    () =>
      upsert({
        id: form.id,
        name: replaceDurationMinutes(form.name, form.durationMinutes).trim(),
        icon: form.icon,
        frequencyType: form.frequencyType,
        weeklyTarget: form.weeklyTarget,
        weekdays: form.weekdays,
        reminderTime: form.reminderEnabled ? form.reminderTime : null,
        reminderEnabled: form.reminderEnabled,
      }),
    { deadlineMs: 15_000 }
  );
  const saving = saveSubmit.isPending;

  const loadTemplates = useCallback(async () => {
    setTemplatesLoading(true);
    try {
      const data = await api.get<{ templates: Template[] }>('/templates');
      setTemplates(data.templates);
      setTemplatesError(false);
    } catch {
      setTemplatesError(true);
    } finally {
      setTemplatesLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTemplates();
  }, [loadTemplates]);

  function openCreate() {
    setForm({ ...EMPTY_FORM });
    setFormError(null);
    saveSubmit.reset();
    setSheetOpen(true);
  }

  function openEdit(habit: Habit) {
    setForm({
      id: habit.id,
      name: habit.name,
      durationMinutes: extractDurationMinutes(habit.name),
      icon: habit.icon,
      frequencyType: habit.frequencyType,
      weeklyTarget: habit.weeklyTarget,
      weekdays: habit.weekdays,
      reminderTime: habit.reminderTime ?? '20:00',
      reminderEnabled: habit.reminderEnabled,
    });
    setFormError(null);
    saveSubmit.reset();
    setSheetOpen(true);
  }

  /** 字段级校验：定位到字段 + 说明规则 + 实际值，不弹全局「保存失败」 */
  function validate(): boolean {
    const name = form.name.trim();
    if (!name) {
      setFormError({ field: 'name', message: '名称不能为空' });
      return false;
    }
    if (!name.replace(ZERO_WIDTH, '').trim()) {
      setFormError({ field: 'name', message: '名称里看不到有效文字，请换一个' });
      return false;
    }
    if (name.length > 40) {
      setFormError({ field: 'name', message: `名称最多 40 个字符，现在 ${name.length} 个` });
      return false;
    }
    if (form.frequencyType === 'weekdays' && form.weekdays.length === 0) {
      setFormError({ field: 'weekdays', message: '请至少选择一个星期' });
      return false;
    }
    if (form.reminderEnabled && !form.reminderTime) {
      setFormError({ field: 'reminder', message: '开启提醒后需要选择提醒时间' });
      return false;
    }
    setFormError(null);
    return true;
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    const outcome = await saveSubmit.run();
    if (outcome.ok) {
      setSheetOpen(false);
      showToast(form.id ? '习惯已更新' : '习惯已创建', { variant: 'success' });
      return;
    }
    if (outcome.state === 'canceled') return;

    const message =
      outcome.state === 'timeout'
        ? `保存超时：服务器没在 ${saveSubmit.deadlineSeconds} 秒内确认，请重试。`
        : outcome.state === 'offline'
          ? '保存失败：没有网络。填写的内容还在，联网后重试即可。'
          : outcome.state === 'invalid'
            ? `保存被拒绝：${outcome.message ?? '请检查填写内容'}`
            : '保存失败：服务器内部错误，请稍后重试。';
    showToast(message, { variant: 'danger' });
  }

  /** 删除走应用内确认弹层：原生 window.confirm 在嵌入式预览里会被静默拦截 */
  function requestDelete(habit: Habit | undefined) {
    if (!habit) return;
    setPendingDelete(habit);
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await remove(pendingDelete.id);
      showToast(`已删除「${pendingDelete.name}」`, { variant: 'success' });
      setPendingDelete(null);
    } catch {
      // 失败时保留弹层，用户可以直接重试
      showToast(
        offline ? '删除失败：没有网络，这条还在。' : '删除失败：服务器没有响应，请重试。',
        { variant: 'danger' }
      );
    } finally {
      setDeleting(false);
    }
  }

  async function useTemplate(template: Template) {
    if (pendingTemplateId !== null) return;
    setPendingTemplateId(template.id);
    try {
      await addFromTemplate(template.id);
      showToast(`已添加「${template.name}」`, { variant: 'success' });
    } catch {
      showToast(offline ? '添加失败：没有网络。' : '添加失败：服务器没有响应。', {
        variant: 'danger',
      });
    } finally {
      setPendingTemplateId(null);
    }
  }

  function setDuration(minutes: number | null) {
    setForm((prev) => ({
      ...prev,
      durationMinutes: minutes,
      name: replaceDurationMinutes(prev.name, minutes),
    }));
  }

  const listFailed = Boolean(habitsError) && habits.length === 0;

  return (
    <div className="page">
      <section className="section">
        <div className="section-head">
          <h2>我的习惯</h2>
          <button className="btn btn-primary btn-small" onClick={openCreate}>
            <Plus size={16} aria-hidden="true" />
            新建
          </button>
        </div>

        {listFailed ? (
          <ErrorState
            kind={offline ? 'offline' : 'server'}
            title="习惯列表没能加载"
            message={offline ? '当前没有网络，无法读取习惯列表。' : '读取习惯列表时出错，可以重试。'}
            hint="你的数据存在本机数据库里，这次失败不会丢。"
            onRetry={() => void refresh()}
          />
        ) : habits.length === 0 ? (
          <EmptyState
            illustration={<Sprout stage={2} size={120} />}
            title="还没有习惯"
            description="先种下一件 2 分钟能完成的小事：设好频率，每天打卡，就会长成统计页的热力图。也可以从下面的模板一键创建。"
            primary={{ label: '新建习惯', onClick: openCreate }}
          />
        ) : (
          <div className="habit-group">
            {habits.map((habit) => (
              <div key={habit.id} className="habit-manage-row">
                <span className="habit-icon" aria-hidden="true">
                  <HabitIcon icon={habit.icon} />
                </span>
                <div className="habit-manage-main">
                  <span className="habit-name">{habit.name}</span>
                  <span className="habit-meta">
                    {habit.frequencyType === 'daily' && '每天'}
                    {habit.frequencyType === 'weekly' && `每周 ${habit.weeklyTarget} 次`}
                    {habit.frequencyType === 'weekdays' && weekdaySummary(habit.weekdays)}
                    {habit.reminderEnabled && habit.reminderTime ? (
                      <>
                        {' · '}
                        <span className="num">{habit.reminderTime}</span> 提醒
                      </>
                    ) : (
                      ''
                    )}
                  </span>
                </div>
                <button
                  className="icon-button"
                  onClick={() => openEdit(habit)}
                  aria-label={`编辑：${habit.name}`}
                >
                  <Pencil size={17} aria-hidden="true" />
                </button>
                <button
                  className="icon-button danger"
                  onClick={() => requestDelete(habit)}
                  aria-label={`删除：${habit.name}`}
                >
                  <Trash2 size={17} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <div className="section-head">
          <h2>习惯模板</h2>
        </div>

        {templatesLoading ? (
          <SkeletonRows count={3} />
        ) : templatesError ? (
          <ErrorState
            kind={offline ? 'offline' : 'server'}
            title="模板没能加载"
            message={offline ? '当前没有网络，读不到模板。' : '读取模板时出错，可以重试。'}
            onRetry={() => void loadTemplates()}
          />
        ) : (
          <div className="entry-group">
            {templates.map((template) => (
              <button
                key={template.id}
                className="entry-row"
                onClick={() => void useTemplate(template)}
                disabled={pendingTemplateId !== null}
                aria-busy={pendingTemplateId === template.id}
              >
                <span className="entry-icon" aria-hidden="true">
                  {pendingTemplateId === template.id ? (
                    <span className="spinner" />
                  ) : (
                    <HabitIcon icon={template.icon} size={20} />
                  )}
                </span>
                <span className="entry-main">
                  <strong>{template.name}</strong>
                  <span>{template.description}</span>
                </span>
                <Plus size={18} className="entry-chevron" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </section>

      <BottomSheet
        open={sheetOpen}
        title={form.id ? '编辑习惯' : '新建习惯'}
        onClose={() => setSheetOpen(false)} dismissOnOverlay={!saving}
      >
        <form onSubmit={save} className="habit-form" noValidate>
          {saveSubmit.error && !saving && (
            <InlineBanner variant="warn" title="这次没有保存成功">
              {saveSubmit.error} 填写的内容还在，可以直接重试。
            </InlineBanner>
          )}

          <div className="group form-group">
          <label className="field" htmlFor="habit-name">
            <span>名称</span>
            <input
              id="habit-name"
              className="input"
              value={form.name}
              onChange={(e) => {
                const nextName = e.target.value;
                setForm({ ...form, name: nextName, durationMinutes: extractDurationMinutes(nextName) });
                if (formError?.field === 'name') setFormError(null);
              }}
              placeholder="例如：喝水 8 杯"
              maxLength={40}
              aria-invalid={formError?.field === 'name'}
              aria-describedby={formError?.field === 'name' ? 'habit-name-error' : undefined}
            />
            {formError?.field === 'name' && (
              <span className="field-error" id="habit-name-error" role="alert">
                {formError.message}
              </span>
            )}
          </label>

          <div className="field">
            <span id="icon-label">图标</span>
            {/* 选择器显示线性图标；写进数据的仍然是原来的 emoji 字符串，
                渲染时由 HabitIcon 统一映射（见 components/HabitIcon.tsx） */}
            <div className="icon-picker" role="group" aria-labelledby="icon-label">
              {HABIT_ICON_CHOICES.map((icon) => (
                <button
                  type="button"
                  key={icon}
                  className={form.icon === icon ? 'active' : ''}
                  onClick={() => setForm({ ...form, icon })}
                  aria-pressed={form.icon === icon}
                  aria-label={`选择图标：${habitIconLabel(icon)}`}
                >
                  <HabitIcon icon={icon} size={22} />
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span id="freq-label">频率</span>
            <div className="segmented" role="group" aria-labelledby="freq-label">
              <button
                type="button"
                className={form.frequencyType === 'daily' ? 'active' : ''}
                aria-pressed={form.frequencyType === 'daily'}
                onClick={() => setForm({ ...form, frequencyType: 'daily' })}
              >
                每天
              </button>
              <button
                type="button"
                className={form.frequencyType === 'weekly' ? 'active' : ''}
                aria-pressed={form.frequencyType === 'weekly'}
                onClick={() => setForm({ ...form, frequencyType: 'weekly' })}
              >
                每周 N 次
              </button>
              <button
                type="button"
                className={form.frequencyType === 'weekdays' ? 'active' : ''}
                aria-pressed={form.frequencyType === 'weekdays'}
                onClick={() => setForm({ ...form, frequencyType: 'weekdays' })}
              >
                指定星期
              </button>
            </div>
          </div>

          {form.frequencyType === 'weekly' && (
            <div className="field stepper-field">
              <span>每周目标</span>
              <div className="stepper">
                <button
                  type="button"
                  aria-label="减少每周目标"
                  onClick={() =>
                    setForm({ ...form, weeklyTarget: Math.max(1, form.weeklyTarget - 1) })
                  }
                >
                  −
                </button>
                <strong className="num">{form.weeklyTarget} 次</strong>
                <button
                  type="button"
                  aria-label="增加每周目标"
                  onClick={() =>
                    setForm({ ...form, weeklyTarget: Math.min(7, form.weeklyTarget + 1) })
                  }
                >
                  +
                </button>
              </div>
            </div>
          )}

          {form.frequencyType === 'weekdays' && (
            <div className="field">
              <span id="weekday-label">计划日</span>
              <div className="weekday-picker" role="group" aria-labelledby="weekday-label">
                {weekdayNames().map((w, i) => (
                  <button
                    type="button"
                    key={w}
                    className={form.weekdays.includes(i) ? 'active' : ''}
                    aria-pressed={form.weekdays.includes(i)}
                    aria-label={`周${w}`}
                    onClick={() => {
                      setForm({
                        ...form,
                        weekdays: form.weekdays.includes(i)
                          ? form.weekdays.filter((d) => d !== i)
                          : [...form.weekdays, i].sort(),
                      });
                      if (formError?.field === 'weekdays') setFormError(null);
                    }}
                  >
                    {w}
                  </button>
                ))}
              </div>
              {formError?.field === 'weekdays' && (
                <span className="field-error" role="alert">
                  {formError.message}
                </span>
              )}
            </div>
          )}

          <div className="field stepper-field">
            <span>专注时长（分钟）</span>
            <DurationStepper
              value={form.durationMinutes}
              onChange={(minutes) => setDuration(minutes)}
            />
            <span className="field-hint">
              点数字可直接用键盘输入，范围 1–180；留空表示不设固定时长。
            </span>
          </div>

          <div className="field reminder-field">
            <span>每日提醒</span>
            <div className="reminder-row">
              <input
                className="input"
                type="time"
                value={form.reminderTime}
                onChange={(e) => {
                  setForm({ ...form, reminderTime: e.target.value });
                  if (formError?.field === 'reminder') setFormError(null);
                }}
                disabled={!form.reminderEnabled}
                aria-label="提醒时间"
              />
              <label className="switch">
                <input
                  type="checkbox"
                  checked={form.reminderEnabled}
                  aria-label="开启每日提醒"
                  onChange={(e) => setForm({ ...form, reminderEnabled: e.target.checked })}
                />
                <span />
              </label>
            </div>
            {formError?.field === 'reminder' && (
              <span className="field-error" role="alert">
                {formError.message}
              </span>
            )}
            {/* 能力边界必须写在界面上：它不是系统通知 */}
            <span className="field-hint">
              {isNative()
                ? '到点会发送系统通知；首次使用会请求通知权限。'
                : '提醒只在积微页面打开时以横幅出现——关掉页面或切到别的应用就收不到，这不是系统通知。'}
            </span>
          </div>

          </div>

          <div className="form-actions">
            {form.id && (
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  const target = habits.find((h) => h.id === form.id);
                  setSheetOpen(false);
                  requestDelete(target);
                }}
              >
                <Trash2 size={16} aria-hidden="true" />
                删除
              </button>
            )}
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving}
              aria-busy={saving}
            >
              {saving && <span className="spinner" aria-hidden="true" />}
              {saving ? '保存中…' : '保存'}
            </button>
          </div>
        </form>
      </BottomSheet>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="删除习惯"
        message={
          pendingDelete
            ? `将同时删除「${pendingDelete.name}」的全部 ${pendingDelete.stats.totalCheckins} 条打卡记录` +
              (pendingDelete.stats.streak > 0 ? `，以及 ${pendingDelete.stats.streak} 天的连续记录` : '') +
              '。此操作不可撤销。'
            : ''
        }
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
