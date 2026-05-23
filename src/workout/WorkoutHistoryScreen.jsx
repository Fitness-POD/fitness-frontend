import React, { useCallback, useEffect, useMemo, useState } from "react";

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
      <path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function HistoryIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
      <path
        d="M12 8v5l3 2M21 12a9 9 0 11-9-9"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function formatRelativeDate(dateInput) {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "Unknown date";

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((startOfToday - startOfDate) / (24 * 60 * 60 * 1000));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) {
    return date.toLocaleDateString(undefined, { weekday: "long" });
  }

  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

function formatTime(dateInput) {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

function formatDuration(minutes) {
  const mins = Number(minutes) || 0;
  if (!mins) return null;
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

const PROGRESS_LABELS = {
  stronger: "Stronger",
  same: "Maintained",
  recovery: "Recovery",
};

const COMPLETION_LABELS = {
  full: "Completed",
  partial: "Partial",
  skipped: "Ended early",
};

function getStatusBadge(session) {
  const completion = session?.summary?.completionStatus;
  if (completion && COMPLETION_LABELS[completion]) {
    return { text: COMPLETION_LABELS[completion], kind: completion };
  }
  if (session.status === "completed") return { text: "Completed", kind: "full" };
  return { text: session.status, kind: session.status };
}

function SessionCard({ session, onSelect, isSelected }) {
  const exerciseCount = session.exercises?.length || 0;
  const duration = formatDuration(session.durationMinutes);
  const progress = PROGRESS_LABELS[session.progressIndicator];
  const statusBadge = getStatusBadge(session);

  return (
    <button
      type="button"
      className={`wk-history-card${isSelected ? " is-selected" : ""}`}
      onClick={() => onSelect(session)}
    >
      <div className="wk-history-card-top">
        <div>
          <h3 className="wk-history-card-title">{session.title || "Workout"}</h3>
          <p className="wk-history-card-meta">
            {formatRelativeDate(session.performedAt || session.createdAt)}
            {formatTime(session.performedAt || session.createdAt)
              ? ` · ${formatTime(session.performedAt || session.createdAt)}`
              : ""}
          </p>
        </div>
        <span className={`wk-history-status wk-history-status-${statusBadge.kind}`}>
          {statusBadge.text}
        </span>
      </div>

      <div className="wk-history-card-stats">
        {exerciseCount > 0 && (
          <span className="wk-history-stat">
            <strong>{exerciseCount}</strong> exercises
          </span>
        )}
        {session.totalSets > 0 && (
          <span className="wk-history-stat">
            <strong>{session.totalSets}</strong> sets
          </span>
        )}
        {session.totalVolume > 0 && (
          <span className="wk-history-stat">
            <strong>{Math.round(session.totalVolume)}</strong> kg vol
          </span>
        )}
        {duration && (
          <span className="wk-history-stat">
            <strong>{duration}</strong>
          </span>
        )}
      </div>

      {progress && <span className="wk-history-progress">{progress}</span>}

      {session.muscleGroupsHit?.length > 0 && (
        <div className="wk-history-muscles">
          {session.muscleGroupsHit.slice(0, 4).map((mg) => (
            <span key={mg} className="wk-history-muscle-chip">
              {mg.replace(/_/g, " ")}
            </span>
          ))}
        </div>
      )}
    </button>
  );
}

function SessionDetail({ session, onClose }) {
  if (!session) return null;

  return (
    <aside className="wk-history-detail">
      <div className="wk-history-detail-head">
        <h3>{session.title || "Workout"}</h3>
        <button type="button" className="wk-history-detail-close" onClick={onClose} aria-label="Close details">
          ×
        </button>
      </div>
      <p className="wk-history-detail-date">
        {formatRelativeDate(session.performedAt || session.createdAt)} ·{" "}
        {formatTime(session.performedAt || session.createdAt)}
      </p>

      {session.exercises?.length > 0 ? (
        <ul className="wk-history-exercise-list">
          {session.exercises.map((ex) => (
            <li key={`${ex.exerciseId}-${ex.exerciseName}`} className="wk-history-exercise-item">
              <div className="wk-history-exercise-name">{ex.exerciseName}</div>
              <div className="wk-history-exercise-sets">
                {ex.sets?.map((set, index) => (
                  <span key={index} className="wk-history-set-chip">
                    {set.weight > 0 ? `${set.weight}kg × ` : ""}
                    {set.reps} reps
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="wk-history-detail-empty">No exercises logged for this session.</p>
      )}

      {session.summary?.aiFeedback && (
        <p className="wk-history-ai-note">{session.summary.aiFeedback}</p>
      )}
    </aside>
  );
}

export default function WorkoutHistoryScreen({ apis, onBack }) {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);

  const limit = 15;
  const hasMore = items.length < total;

  const loadPage = useCallback(
    async (pageNum, append = false) => {
      if (pageNum === 1) setLoading(true);
      else setLoadingMore(true);

      try {
        const data = await apis.workout.history({ limit, page: pageNum });
        const nextItems = data.items || [];
        setItems((prev) => (append ? [...prev, ...nextItems] : nextItems));
        setTotal(data.total ?? nextItems.length);
        setError(null);
      } catch (e) {
        setError(e.response?.data?.msg || e.response?.data?.error || "Could not load workout history");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [apis]
  );

  useEffect(() => {
    loadPage(1, false);
  }, [loadPage]);

  const grouped = useMemo(() => {
    const groups = new Map();
    for (const session of items) {
      const key = formatRelativeDate(session.performedAt || session.createdAt);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(session);
    }
    return [...groups.entries()];
  }, [items]);

  const handleLoadMore = () => {
    const next = page + 1;
    setPage(next);
    loadPage(next, true);
  };

  return (
    <section className="cc-workout wk-history-screen">
      <div className="cc-action-bar">
        <button type="button" className="cc-cta cc-cta-ghost" onClick={onBack}>
          <BackIcon /> Back
        </button>
        <div className="cc-action-spacer" />
        <span className="cc-pill cc-pill-neutral">
          {total > 0 ? `${total} session${total === 1 ? "" : "s"}` : "No sessions yet"}
        </span>
      </div>

      <header className="wk-history-header cc-workout-history-head">
        <div className="wk-history-header-title">
          <span className="wk-history-header-icon" aria-hidden="true">
            <HistoryIcon />
          </span>
          <div>
            <h1>Workout history</h1>
            <p className="wk-history-header-sub">
              {total > 0 ? "Tap a session for full set details" : "Your completed sessions will appear here"}
            </p>
          </div>
        </div>
      </header>

      {loading && (
        <div className="wk-day-loading">
          <div className="wk-day-loading-ring" aria-hidden="true" />
          <p>Loading your workouts…</p>
        </div>
      )}

      {!loading && error && (
        <div className="wk-day-error">
          <p>{error}</p>
          <button type="button" className="wk-plan-cta" onClick={() => loadPage(1, false)}>
            Try again
          </button>
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <div className="wk-history-empty">
          <div className="wk-history-empty-icon" aria-hidden="true">
            <HistoryIcon />
          </div>
          <h2>No workouts yet</h2>
          <p>Complete a workout session and it will show up here.</p>
        </div>
      )}

      {!loading && !error && items.length > 0 && (
        <div className={`wk-history-layout${selected ? " has-detail" : ""}`}>
          <div className="wk-history-list">
            {grouped.map(([label, sessions]) => (
              <section key={label} className="wk-history-group">
                <h2 className="wk-history-group-label">{label}</h2>
                {sessions.map((session) => (
                  <SessionCard
                    key={session._id}
                    session={session}
                    isSelected={selected?._id === session._id}
                    onSelect={setSelected}
                  />
                ))}
              </section>
            ))}

            {hasMore && (
              <button
                type="button"
                className="wk-history-load-more"
                onClick={handleLoadMore}
                disabled={loadingMore}
              >
                {loadingMore ? "Loading…" : "Load more"}
              </button>
            )}
          </div>

          {selected && (
            <SessionDetail session={selected} onClose={() => setSelected(null)} />
          )}
        </div>
      )}
    </section>
  );
}
