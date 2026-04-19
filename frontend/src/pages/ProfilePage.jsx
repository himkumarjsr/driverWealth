import { useEffect, useState } from "react";
import useDriverStore from "../store/useDriverStore";
export default function ProfilePage() {
  const { dashboard, fetchDashboard, updateProfile } = useDriverStore();
  const [savePct, setSavePct] = useState(10);
  useEffect(() => {
    fetchDashboard();
  }, []);
  useEffect(() => {
    if (dashboard) setSavePct(dashboard.driver.wallet.auto_save_percent);
  }, [dashboard]);
  if (!dashboard) return <div>Loading...</div>;
  return (
    <div className="card">
      <h3>Wallet Auto Save %</h3>
      <input
        className="input"
        type="range"
        min="0"
        max="30"
        value={savePct}
        onChange={(e) => setSavePct(Number(e.target.value))}
      />
      <p>{savePct}%</p>
      <button
        className="btn"
        onClick={() => updateProfile({ wallet: { auto_save_percent: savePct } })}
      >
        Save
      </button>
    </div>
  );
}
