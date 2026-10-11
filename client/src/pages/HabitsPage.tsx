import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import BottomSheet from '../components/BottomSheet';
import ConfirmDialog from '../components/ConfirmDialog';
import { useHabits } from '../hooks/useHabits';
import { useToast } from '../hooks/useToast';
import { api } from '../api';
import type { Habit, Template } from '../types';
import { weekdayNames } from '../lib/date';
import { extractDurationMinutes, replaceDurationMinutes } from '../lib/habitDuration';

const ICONS = ['🌱', '💧', '📖', '🏃', '🧘', '✍️', '🗣️', '🌙', '📵', '🎯', '🍎', '🧠'];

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

export default function HabitsPage() {
  const { habits, upsert, remove, addFromTemplate } = useHabits();
  const { showToast } = useToast();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [form, setForm] = useState<HabitFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Habit | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    void api.get<{ templates: Template[] }>('/templates').then((data) => setTemplates(data.templates));
  }, []);

  function openCreate() {
    setForm({ ...EMPTY_FORM });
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
    setSheetOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return;
    const name = replaceDurationMinutes(form.name, form.durationMinutes);
    if (!name.trim()) return;
    setSaving(true);
    try {
      await upsert({
        id: form.id,
        name: name.trim(),
        icon: form.icon,
        frequencyType: form.frequencyType,
        weeklyTarget: form.weeklyTarget,
        weekdays: form.weekdays,
        reminderTime: form.reminderEnabled ? form.reminderTime : null,
        reminderEnabled: form.reminderEnabled,
      });
      setSheetOpen(false);
      showToast(form.id ? '习惯已更新' : '习惯已创建');
    } catch {
      showToast('保存失败，请稍后再试');
    } finally {
      setSaving(false);
    }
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
      showToast(`已删除「${pendingDelete.name}」`);
      setPendingDelete(null);
    } catch {
      showToast('删除失败，请稍后再试');
    } finally {
      setDeleting(false);
    }
  }

  async function useTemplate(template: Template) {
    try {
      await addFromTemplate(template.id);
      showToast(`已添加「${template.name}」`);
    } catch {
      showToast('添加失败');
    }
  }

  function setDuration(minutes: number | null) {
    setForm((prev) => ({
      ...prev,
      durationMinutes: minutes,
      name: replaceDurationMinutes(prev.name, minutes),
    }));
  }

  return (
    <div className="page">
      <section className="section">
        <div className="section-head">
          <h2>我的习惯</h2>
          <button className="btn btn-primary btn-small" onClick={openCreate}>
            <Plus size={16} />
            新建
          </button>
        </div>
        {habits.length === 0 ? (
          <p className="muted">还没有习惯，新建一个或从模板添加。</p>
        ) : (
          <div className="habit-manage-list">
            {habits.map((habit) => (
              <div key={habit.id} className="habit-manage-row glass-card">
                <span className="habit-icon">{habit.icon}</span>
                <div className="habit-manage-main">
                  <span className="habit-name">{habit.name}</span>
                  <span className="habit-meta">
                    {habit.frequencyType === 'daily' && '每天'}
                    {habit.frequencyType === 'weekly' && `每周 ${habit.weeklyTarget} 次`}
                    {habit.frequencyType === 'weekdays' &&
                      habit.weekdays.map((d) => `周${weekdayNames()[d]}`).join(' ')}
                    {habit.reminderEnabled && habit.reminderTime ? ` · ${habit.reminderTime} 提醒` : ''}
                  </span>
                </div>
                <button className="icon-button" onClick={() => openEdit(habit)} aria-label="编辑">
                  <Pencil size={17} />
                </button>
                <button className="icon-button danger" onClick={() => requestDelete(habit)} aria-label="删除">
                  <Trash2 size={17} />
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
        <div className="template-grid">
          {templates.map((template) => (
            <button key={template.id} className="template-card glass-card" onClick={() => void useTemplate(template)}>
              <span className="template-icon">{template.icon}</span>
              <span className="template-name">{template.name}</span>
              <span className="template-desc">{template.description}</span>
            </button>
          ))}
        </div>
      </section>

      <BottomSheet open={sheetOpen} title={form.id ? '编辑习惯' : '新建习惯'} onClose={() => setSheetOpen(false)}>
        <form onSubmit={save} className="habit-form">
          <label className="field">
            <span>名称</span>
            <input
              className="input"
              value={form.name}
              onChange={(e) => {
                const nextName = e.target.value;
                setForm({ ...form, name: nextName, durationMinutes: extractDurationMinutes(nextName) });
              }}
              placeholder="例如：喝水 8 杯"
              maxLength={40}
              required
            />
          </label>

          <div className="field">
            <span>图标</span>
            <div className="icon-picker">
              {ICONS.map((icon) => (
                <button
                  type="button"
                  key={icon}
                  className={form.icon === icon ? 'active' : ''}
                  onClick={() => setForm({ ...form, icon })}
                >
                  {icon}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span>频率</span>
            <div className="segmented">
              <button
                type="button"
                className={form.frequencyType === 'daily' ? 'active' : ''}
                onClick={() => setForm({ ...form, frequencyType: 'daily' })}
              >
                每天
              </button>
              <button
                type="button"
                className={form.frequencyType === 'weekly' ? 'active' : ''}
                onClick={() => setForm({ ...form, frequencyType: 'weekly' })}
              >
                每周 N 次
              </button>
              <button
                type="button"
                className={form.frequencyType === 'weekdays' ? 'active' : ''}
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
                  onClick={() => setForm({ ...form, weeklyTarget: Math.max(1, form.weeklyTarget - 1) })}
                >
                  −
                </button>
                <strong>{form.weeklyTarget} 次</strong>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, weeklyTarget: Math.min(7, form.weeklyTarget + 1) })}
                >
                  +
                </button>
              </div>
            </div>
          )}

          {form.frequencyType === 'weekdays' && (
            <div className="field">
              <span>计划日</span>
              <div className="weekday-picker">
                {weekdayNames().map((w, i) => (
                  <button
                    type="button"
                    key={w}
                    className={form.weekdays.includes(i) ? 'active' : ''}
                    onClick={() =>
                      setForm({
                        ...form,
                        weekdays: form.weekdays.includes(i)
                          ? form.weekdays.filter((d) => d !== i)
                          : [...form.weekdays, i].sort(),
                      })
                    }
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="field stepper-field">
            <span>专注时长（分钟）</span>
            <div className="stepper">
              <button
                type="button"
                onClick={() =>
                  setDuration(
                    form.durationMinutes === null
                      ? 1
                      : Math.max(1, form.durationMinutes - 1)
                  )
                }
              >
                -
              </button>
              <strong>{form.durationMinutes ? `${form.durationMinutes} 分钟` : '未设置'}</strong>
              <button
                type="button"
                onClick={() =>
                  setDuration(
                    form.durationMinutes === null
                      ? 25
                      : Math.min(240, form.durationMinutes + 1)
                  )
                }
              >
                +
              </button>
            </div>
          </div>

          <div className="field reminder-field">
            <span>每日提醒</span>
            <div className="reminder-row">
              <input
                className="input"
                type="time"
                value={form.reminderTime}
                onChange={(e) => setForm({ ...form, reminderTime: e.target.value })}
                disabled={!form.reminderEnabled}
              />
              <label className="switch">
                <input
                  type="checkbox"
                  checked={form.reminderEnabled}
                  onChange={(e) => setForm({ ...form, reminderEnabled: e.target.checked })}
                />
                <span />
              </label>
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
                <Trash2 size={16} />
                删除
              </button>
            )}
            <button type="submit" className="btn btn-primary" disabled={saving || !form.name.trim()}>
              保存
            </button>
          </div>
        </form>
      </BottomSheet>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="删除习惯"
        message={
          pendingDelete
            ? `确定删除「${pendingDelete.name}」吗？它的打卡记录会一并删除，无法撤销。`
            : ''
        }
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
