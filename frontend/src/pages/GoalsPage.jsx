import { useEffect, useMemo } from "react";
import useDriverStore from "../store/useDriverStore";
export default function GoalsPage() {
  const { dashboard, fetchDashboard } = useDriverStore();
  useEffect(() => {
    fetchDashboard();
  }, []);
  if (!dashboard) return <div>Loading...</div>;

  const { achieved, pending } = useMemo(() => {
    const achievedStatuses = new Set(["covered", "ready"]);
    const a = [];
    const p = [];
    for (const item of dashboard.waterfall || []) {
      (achievedStatuses.has(item.status) ? a : p).push(item);
    }
    return { achieved: a, pending: p };
  }, [dashboard.waterfall]);

  return (
    <div className="stack">
      <div className="card">
        <h3 className="card-title">Still Needed</h3>
        {pending.length === 0 ? (
          <p className="muted">All goals are covered for now.</p>
        ) : (
          pending.map((w) => (
            <div key={w.priority} className="goal-item pending">
              <div className="goal-top">
                <span className="goal-title">
                  {w.icon} {w.label}
                </span>
                <span className="goal-amount muted">
                  {w.currency} {w.amount}
                </span>
              </div>
              <p className="muted">{w.detail}</p>
              <span className="goal-chip">{w.status}</span>
            </div>
          ))
        )}
      </div>

      <div className="card">
        <h3 className="card-title">Achieved</h3>
        {achieved.length === 0 ? (
          <p className="muted">No achieved goals yet. Keep going!</p>
        ) : (
          achieved.map((w) => (
            <div key={w.priority} className="goal-item achieved">
              <div className="goal-top">
                <span className="goal-title">
                  {w.icon} {w.label}
                </span>
                <span className="goal-amount muted">
                  {w.currency} {w.amount}
                </span>
              </div>
              <p className="muted">{w.detail}</p>
              <span className="goal-chip achieved-chip">{w.status}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
