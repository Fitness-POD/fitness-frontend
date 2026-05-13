import React, { useCallback, useEffect, useState } from "react";
import { Section, Icon, Empty, Pill, Modal, BadgeChip, XpBar } from "../components/Primitives.jsx";

export const HabitSection = ({ apis, notify }) => {
  const [today, setToday] = useState(null);
  const [habits, setHabits] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyData, setHistoryData] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    const results = await Promise.allSettled([
      apis.habit.today(),
      apis.habit.list(),
      apis.habit.templates(),
      apis.habit.gamification(),
    ]);
    const [t, list, tpl, g] = results;
    if (t.status === "fulfilled") setToday(t.value);
    if (list.status === "fulfilled") setHabits(list.value.habits || []);
    if (tpl.status === "fulfilled") setTemplates(tpl.value.templates || []);
    if (g.status === "fulfilled") setProfile(g.value.profile);

    const errs = results.filter((r) => r.status === "rejected");
    if (errs.length) {
      const first = errs[0].reason;
      const msg = first?.response?.data?.msg || first?.response?.data?.error || first?.message;
      if (first?.response?.status === 429) {
        notify?.("Rate limit hit — please wait a few seconds.", "warn");
      } else {
        notify?.(`Couldn't load ${errs.length} of ${results.length} sections${msg ? `: ${msg}` : ""}`);
      }
    }
    setLoading(false);
  }, [apis, notify]);

  useEffect(() => { refresh(); }, [refresh]);

  const checkIn = async (habit) => {
    try {
      const res = await apis.habit.checkIn(habit._id);
      if (res.alreadyChecked) {
        notify?.("Already checked in today", "warn");
      } else {
        const newBadges = res.xpResult?.newBadges?.length || 0;
        notify?.(
          `+${res.xpResult?.xpEarned || 0} XP${res.xpResult?.leveledUp ? " · Level up!" : ""}${newBadges ? ` · ${newBadges} new badge` : ""}${res.perfectDay ? " · Perfect day!" : ""}`,
          "success"
        );
      }
      refresh();
    } catch (e) {
      notify?.(e.response?.data?.error || "Check-in failed");
    }
  };

  const uncheck = async (habit) => {
    try {
      await apis.habit.uncheck(habit._id);
      refresh();
    } catch (e) {
      notify?.(e.response?.data?.error || "Uncheck failed");
    }
  };

  const archive = async (habit) => {
    if (!window.confirm(`Archive "${habit.name}"?`)) return;
    await apis.habit.archive(habit._id);
    notify?.("Habit archived", "success");
    refresh();
  };

  const remove = async (habit) => {
    if (!window.confirm(`Delete "${habit.name}" and all its history?`)) return;
    await apis.habit.remove(habit._id);
    notify?.("Habit deleted", "success");
    refresh();
  };

  const createFromTemplate = async (name) => {
    try {
      await apis.habit.createFromTemplate(name);
      notify?.(`Added "${name}"`, "success");
      refresh();
    } catch (e) {
      notify?.(e.response?.data?.error || "Failed to add template");
    }
  };

  const openHistory = async (habit) => {
    try {
      const data = await apis.habit.history(habit._id, { days: 30 });
      setHistoryData({ habit, data });
      setHistoryOpen(true);
    } catch (e) {
      notify?.(e.response?.data?.error || "Failed to load history");
    }
  };

  const completedToday = today?.completedCount || 0;
  const totalToday = today?.totalCount || 0;
  const completionPct = totalToday ? Math.round((completedToday / totalToday) * 100) : 0;

  return (
    <div className="cc-habit">
      <div className="cc-action-bar">
        <button className="cc-cta cc-cta-primary" onClick={() => setCreateOpen(true)}>
          <Icon name="plus" /> New habit
        </button>
        <div className="cc-action-spacer" />
        <Pill tone="gold">{completedToday}/{totalToday} done today · {completionPct}%</Pill>
      </div>

      <div className="cc-gamification-hero">
        <div className="cc-gamification-left">
          <Pill tone="gold"><Icon name="sparkles" size={14} /> Gamification</Pill>
          <h3>Level {profile?.level || 1}</h3>
          <XpBar
            current={profile?.xpInCurrentLevel || 0}
            total={(profile?.xpInCurrentLevel || 0) + (profile?.xpToNextLevel || 100)}
            level={profile?.level || 1}
          />
          <div className="cc-gamification-stats">
            <div><strong>{profile?.totalXP || 0}</strong><span>Total XP</span></div>
            <div><strong>{profile?.overallStreak || 0}</strong><span>Streak</span></div>
            <div><strong>{profile?.longestOverallStreak || 0}</strong><span>Longest</span></div>
            <div><strong>{profile?.stats?.perfectDays || 0}</strong><span>Perfect days</span></div>
          </div>
        </div>
        <div className="cc-gamification-right">
          <div className="cc-flame">
            <div className="cc-flame-emoji">🔥</div>
            <div className="cc-flame-count">{profile?.overallStreak || 0}</div>
            <div className="cc-flame-label">day streak</div>
          </div>
        </div>
      </div>

      <Section title="Today's habits" subtitle={`${completedToday} of ${totalToday} completed`}>
        {loading && !today ? (
          <div className="cc-loading">Loading…</div>
        ) : !today?.habits?.length ? (
          <Empty
            icon="🎯"
            title="No habits scheduled today"
            hint="Create one from the templates or tap “New habit” to get started."
          />
        ) : (
          <ul className="cc-habit-list">
            {today.habits.map((h) => (
              <li
                key={h._id}
                className={`cc-habit-row${h.completedToday ? " is-done" : ""}`}
                style={{ "--habit-color": h.color }}
              >
                <button
                  className="cc-habit-check"
                  onClick={() => (h.completedToday ? uncheck(h) : checkIn(h))}
                  aria-label={h.completedToday ? "Uncheck" : "Check in"}
                >
                  {h.completedToday ? <Icon name="check" /> : <Icon name="plus" />}
                </button>
                <div className="cc-habit-meta">
                  <div className="cc-habit-name">
                    <Icon name={h.icon} />
                    <span>{h.name}</span>
                    <span className="cc-tag">{h.category}</span>
                  </div>
                  <div className="cc-habit-sub">
                    <span>🔥 {h.currentStreak}d streak</span>
                    <span>+{h.xpPerCheckIn} XP</span>
                    <span>Best: {h.longestStreak}d</span>
                  </div>
                </div>
                <div className="cc-habit-actions">
                  <button className="cc-icon-btn" title="History" onClick={() => openHistory(h)}>📅</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Templates" subtitle="One-tap habits curated for retention">
        <div className="cc-template-grid">
          {templates.map((t) => {
            const alreadyAdded = habits.some((h) => h.name.toLowerCase() === t.name.toLowerCase());
            return (
              <button
                key={t.name}
                className={`cc-template-card${alreadyAdded ? " disabled" : ""}`}
                style={{ "--tpl-color": t.color }}
                onClick={() => !alreadyAdded && createFromTemplate(t.name)}
                disabled={alreadyAdded}
              >
                <div className="cc-template-icon"><Icon name={t.icon} size={20} /></div>
                <div className="cc-template-name">{t.name}</div>
                <div className="cc-template-meta">
                  <span>+{t.xpPerCheckIn} XP</span>
                  <span>{t.category}</span>
                </div>
                {alreadyAdded && <span className="cc-template-added">✓ Added</span>}
              </button>
            );
          })}
        </div>
      </Section>

      <Section
        title="All habits"
        action={<span className="cc-stat-sub">{habits.length} active</span>}
      >
        {habits.length === 0 ? (
          <Empty icon="📋" title="No habits yet" hint="Add a template or create your own habit." />
        ) : (
          <ul className="cc-habit-manage-list">
            {habits.map((h) => (
              <li key={h._id} className="cc-habit-manage-row" style={{ "--habit-color": h.color }}>
                <div className="cc-habit-name">
                  <Icon name={h.icon} />
                  <span>{h.name}</span>
                  <span className="cc-tag">{h.category}</span>
                </div>
                <div className="cc-habit-stats">
                  <span>🔥 {h.currentStreak}d</span>
                  <span>Best {h.longestStreak}d</span>
                  <span>{h.totalCheckIns} check-ins</span>
                </div>
                <div className="cc-habit-manage-actions">
                  <button className="cc-link" onClick={() => openHistory(h)}>History</button>
                  <button className="cc-link" onClick={() => archive(h)}>Archive</button>
                  <button className="cc-link danger" onClick={() => remove(h)}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Badge wall" subtitle="All achievements unlocked">
        {profile?.badges?.length ? (
          <div className="cc-badge-wall">
            {[...profile.badges].reverse().map((b, i) => <BadgeChip key={`${b.code}-${i}`} badge={b} />)}
          </div>
        ) : (
          <Empty icon="🏅" title="No badges yet" hint="Earn them by streaking, hitting PRs, and completing perfect days." />
        )}
      </Section>

      <CreateHabitModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        apis={apis}
        onCreated={() => { setCreateOpen(false); notify?.("Habit created", "success"); refresh(); }}
      />

      <Modal
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title={historyData?.habit?.name || "Habit history"}
        size="md"
        footer={<button className="cc-cta cc-cta-primary" onClick={() => setHistoryOpen(false)}>Close</button>}
      >
        {historyData?.data && <HabitCalendar data={historyData.data} habit={historyData.habit} />}
      </Modal>
    </div>
  );
};

const HabitCalendar = ({ data, habit }) => {
  const calendar = data.calendar || [];
  return (
    <div className="cc-cal">
      <div className="cc-cal-summary">
        <div><strong>{(data.completionRate * 100).toFixed(0)}%</strong><span>30-day rate</span></div>
        <div><strong>{habit.currentStreak}d</strong><span>Current streak</span></div>
        <div><strong>{habit.longestStreak}d</strong><span>Best streak</span></div>
        <div><strong>{habit.totalCheckIns}</strong><span>Total check-ins</span></div>
      </div>
      <div className="cc-cal-grid">
        {calendar.map((d) => (
          <div
            key={d.date}
            className={`cc-cal-day${d.completed ? " done" : ""}${!d.scheduled ? " off" : ""}`}
            title={d.date}
            style={{ "--cell-color": habit.color }}
          >
            {new Date(d.date).getDate()}
          </div>
        ))}
      </div>
      <div className="cc-cal-legend">
        <span><span className="cc-cal-dot done" /> completed</span>
        <span><span className="cc-cal-dot" /> missed</span>
        <span><span className="cc-cal-dot off" /> off day</span>
      </div>
    </div>
  );
};

const CATEGORY_OPTS = ["workout", "nutrition", "sleep", "hydration", "mindfulness", "productivity", "custom"];
const ICON_OPTS = ["target", "dumbbell", "flame", "moon", "droplet", "brain", "drumstick", "x-circle", "check-circle", "heart"];

const CreateHabitModal = ({ open, onClose, apis, onCreated }) => {
  const [form, setForm] = useState({
    name: "", category: "custom", icon: "target", color: "#22c55e",
    xpPerCheckIn: 10, targetStreak: 21, reminderTime: "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) setForm({ name: "", category: "custom", icon: "target", color: "#22c55e", xpPerCheckIn: 10, targetStreak: 21, reminderTime: "" });
  }, [open]);

  const update = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const submit = async () => {
    if (form.name.trim().length < 2) return;
    setSaving(true);
    try {
      await apis.habit.create({
        ...form,
        xpPerCheckIn: Number(form.xpPerCheckIn) || 10,
        targetStreak: Number(form.targetStreak) || 21,
      });
      onCreated();
    } catch (e) {
      alert(e.response?.data?.error || "Failed to create");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create habit"
      footer={
        <>
          <button className="cc-cta cc-cta-ghost" onClick={onClose}>Cancel</button>
          <button className="cc-cta cc-cta-primary" onClick={submit} disabled={saving || form.name.trim().length < 2}>{saving ? "Saving…" : "Create"}</button>
        </>
      }
    >
      <div className="cc-quick-form">
        <label><span>Name</span><input value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Read 20 pages" /></label>
        <label>
          <span>Category</span>
          <select value={form.category} onChange={(e) => update("category", e.target.value)}>
            {CATEGORY_OPTS.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <label>
          <span>Icon</span>
          <div className="cc-icon-picker">
            {ICON_OPTS.map((ic) => (
              <button
                key={ic}
                type="button"
                className={`cc-icon-pick${form.icon === ic ? " active" : ""}`}
                onClick={() => update("icon", ic)}
              >
                <Icon name={ic} />
              </button>
            ))}
          </div>
        </label>
        <label>
          <span>Color</span>
          <input type="color" value={form.color} onChange={(e) => update("color", e.target.value)} />
        </label>
        <label><span>XP per check-in</span><input type="number" min={1} max={100} value={form.xpPerCheckIn} onChange={(e) => update("xpPerCheckIn", e.target.value)} /></label>
        <label><span>Target streak (days)</span><input type="number" min={1} value={form.targetStreak} onChange={(e) => update("targetStreak", e.target.value)} /></label>
        <label><span>Reminder time</span><input type="time" value={form.reminderTime} onChange={(e) => update("reminderTime", e.target.value)} /></label>
      </div>
    </Modal>
  );
};
