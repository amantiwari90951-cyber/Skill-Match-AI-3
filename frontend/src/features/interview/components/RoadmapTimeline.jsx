import { useMemo, useState } from "react";

function readStoredProgress(storageKey) {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

/**
 * Interactive day-by-day preparation roadmap with localStorage-persisted task completion.
 */
export default function RoadmapTimeline({ preparationPlan = [], reportKey = "default" }) {
  const storageKey = `skillmatch_roadmap_${reportKey}`;
  const [state, setState] = useState(() => ({
    key: storageKey,
    map: readStoredProgress(storageKey),
  }));

  const checkedMap = useMemo(
    () => (state.key === storageKey ? state.map : readStoredProgress(storageKey)),
    [state, storageKey]
  );

  const totalTasks = useMemo(
    () => preparationPlan.reduce((sum, day) => sum + (day.tasks?.length || 0), 0),
    [preparationPlan]
  );

  const completedTasks = useMemo(() => {
    let count = 0;
    preparationPlan.forEach((dayPlan, dayIdx) => {
      (dayPlan.tasks || []).forEach((_, taskIdx) => {
        if (checkedMap[`${dayIdx}-${taskIdx}`]) {
          count += 1;
        }
      });
    });
    return count;
  }, [preparationPlan, checkedMap]);

  const progressPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const toggleTask = (dayIdx, taskIdx) => {
    const taskKey = `${dayIdx}-${taskIdx}`;
    setState((prev) => {
      const currentMap = prev.key === storageKey ? prev.map : readStoredProgress(storageKey);
      const nextMap = { ...currentMap, [taskKey]: !currentMap[taskKey] };
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(nextMap));
      } catch {
        // Ignore storage quota or private-mode errors gracefully.
      }
      return { key: storageKey, map: nextMap };
    });
  };

  if (!preparationPlan.length) {
    return <p className="empty-state">No preparation roadmap available for this report.</p>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div className="roadmap-progress" aria-label="Study plan progress">
        <div className="roadmap-progress__top">
          <span>
            {completedTasks} of {totalTasks} tasks done
          </span>
          <span>{progressPct}%</span>
        </div>
        <div
          className="roadmap-progress__track"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="roadmap-progress__fill" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      <div className="roadmap-list">
        {preparationPlan.map((dayPlan, dayIdx) => (
          <div key={`${dayPlan.day}-${dayPlan.focus}-${dayIdx}`} className="roadmap-day">
            <div className="roadmap-day__card">
              <div className="roadmap-day__header">
                <span className="roadmap-day__badge">Day {dayPlan.day}</span>
                <h3>{dayPlan.focus}</h3>
              </div>
              <ul className="roadmap-day__tasks">
                {(dayPlan.tasks || []).map((task, taskIdx) => {
                  const id = `${storageKey}-${dayIdx}-${taskIdx}`;
                  const isDone = Boolean(checkedMap[`${dayIdx}-${taskIdx}`]);
                  return (
                    <li key={`${task}-${taskIdx}`}>
                      <label
                        htmlFor={id}
                        className={`roadmap-day__task ${isDone ? "roadmap-day__task--done" : ""}`}
                      >
                        <input
                          id={id}
                          type="checkbox"
                          checked={isDone}
                          onChange={() => toggleTask(dayIdx, taskIdx)}
                        />
                        <span>{task}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
