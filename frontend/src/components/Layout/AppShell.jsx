import { Link, useLocation } from "react-router-dom";
import useDriverStore from "../../store/useDriverStore";

function isProfileComplete(driver) {
  const wallet = driver?.wallet || {};
  const budget = driver?.budget || {};
  const emergencyTarget = Number(wallet.emergency_fund_target || 0);
  const living = Number(budget.monthly_living_expenses || 0);
  const autoSave = wallet.auto_save_percent;
  const balance = wallet.gxs_balance;
  return (
    emergencyTarget > 0 &&
    living > 0 &&
    autoSave !== undefined &&
    autoSave !== null &&
    balance !== undefined &&
    balance !== null
  );
}

export default function AppShell({ children }) {
  const { pathname } = useLocation();
  const { notifCount, logout, dashboard } = useDriverStore();
  const profileComplete = isProfileComplete(dashboard?.driver);
  const nav = [
    ["/dashboard", "Dashboard"],
    [profileComplete ? "/plan" : "/onboarding", profileComplete ? "My 1‑Year Plan" : "Plan My Finance"],
    ["/earnings", "Earnings"],
    ["/goals", "Goals"],
    ["/chat", "Chat"],
    ["/leaderboard", "Leaderboard"],
    ["/profile", "Profile"],
  ];
  return (
    <div className="app-shell">
      <div className="top-nav">
        <div className="top-nav-links">
          {nav.map(([to, label]) => (
            <Link
              key={to}
              to={to}
              className={pathname === to ? "top-nav-link active" : "top-nav-link"}
            >
              {label}
            </Link>
          ))}
        </div>
        <div className="top-nav-right">
          <span className="muted">Alerts: {notifCount}</span>
          <button className="btn btn-secondary" onClick={logout}>
            Logout
          </button>
        </div>
      </div>
      <main className="app-main">{children}</main>
    </div>
  );
}
