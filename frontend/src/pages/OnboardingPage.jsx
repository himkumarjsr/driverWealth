import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import useDriverStore from "../store/useDriverStore";

function num(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function isProfileComplete(driver) {
  const wallet = driver?.wallet || {};
  const budget = driver?.budget || {};
  const hasEmergencyTarget = num(wallet.emergency_fund_target, 0) > 0;
  const hasAutoSave = num(wallet.auto_save_percent, -1) >= 0;
  const hasBalance = num(wallet.gxs_balance, -1) >= 0;
  const hasLiving = num(budget.monthly_living_expenses, 0) > 0;
  return hasEmergencyTarget && hasAutoSave && hasBalance && hasLiving;
}

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { dashboard, fetchDashboard, savePersonalProfileAndRegeneratePlan } = useDriverStore();
  const driver = dashboard?.driver;
  const vehicleEmi = num(driver?.vehicle?.loan_emi, 0);
  const vehicleLoanMonthsLeft = num(driver?.vehicle?.loan_months_left, 0);
  const vehicleLoanBank = String(driver?.vehicle?.loan_bank || "");

  const initial = useMemo(() => {
    const family = driver?.family || {};
    const wallet = driver?.wallet || {};
    const otherDebts = Array.isArray(driver?.other_debts) ? driver.other_debts : [];
    const budget = driver?.budget || {};
    const vehicle = driver?.vehicle || {};
    return {
      married: Boolean(family.married),
      kids: Array.isArray(family.kids) ? family.kids : [],
      gxs_balance: wallet.gxs_balance ?? 0,
      emergency_fund_target: wallet.emergency_fund_target ?? 0,
      auto_save_percent: wallet.auto_save_percent ?? 10,
      other_debts: otherDebts,
      monthly_living_expenses: budget.monthly_living_expenses ?? 0,
      service_monthly: budget.service_monthly ?? 0,
      insurance_yearly: budget.insurance_yearly ?? vehicle.insurance_premium ?? 0,
      road_tax_yearly: budget.road_tax_yearly ?? 0,
    };
  }, [driver]);

  const [married, setMarried] = useState(false);
  const [hasKids, setHasKids] = useState(false);
  const [kids, setKids] = useState([]);
  const [gxsBalance, setGxsBalance] = useState("0");
  const [emergencyTarget, setEmergencyTarget] = useState("0");
  const [autoSavePercent, setAutoSavePercent] = useState("10");
  const [livingMonthly, setLivingMonthly] = useState("0");
  const [serviceMonthly, setServiceMonthly] = useState("0");
  const [insuranceYearly, setInsuranceYearly] = useState("0");
  const [roadTaxYearly, setRoadTaxYearly] = useState("0");
  const [otherDebts, setOtherDebts] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const emergencyManuallyEditedRef = useRef(false);
  const lastAutoEmergencyRef = useRef(null);

  useEffect(() => {
    if (!dashboard) fetchDashboard();
  }, []);

  useEffect(() => {
    setMarried(Boolean(initial.married));
    const initialKids = initial.kids || [];
    setHasKids(Array.isArray(initialKids) && initialKids.length > 0);
    setKids(initialKids);
    setGxsBalance(String(initial.gxs_balance ?? 0));
    setEmergencyTarget(String(initial.emergency_fund_target ?? 0));
    emergencyManuallyEditedRef.current = false;
    lastAutoEmergencyRef.current = null;
    setAutoSavePercent(String(initial.auto_save_percent ?? 10));
    setLivingMonthly(String(initial.monthly_living_expenses ?? 0));
    setServiceMonthly(String(initial.service_monthly ?? 0));
    setInsuranceYearly(String(initial.insurance_yearly ?? 0));
    setRoadTaxYearly(String(initial.road_tax_yearly ?? 0));
    setOtherDebts(initial.other_debts || []);
  }, [initial]);

  const complete = useMemo(() => isProfileComplete(driver), [driver]);

  const recommendedEmergencyTarget = useMemo(() => {
    const living = num(livingMonthly, 0);
    const service = num(serviceMonthly, 0);
    const insuranceM = num(insuranceYearly, 0) / 12;
    const roadTaxM = num(roadTaxYearly, 0) / 12;
    const schoolM = hasKids
      ? (kids || []).reduce((sum, k) => sum + num(k?.school_fee_monthly, 0), 0)
      : 0;
    const emiVehicle = num(driver?.vehicle?.loan_emi, 0);
    const emiOther = (otherDebts || []).reduce((sum, d) => sum + num(d?.emi, 0), 0);
    const fixedMonthly = living + service + insuranceM + roadTaxM + schoolM + emiVehicle + emiOther;
    return Math.max(0, Math.round(fixedMonthly * 6));
  }, [livingMonthly, serviceMonthly, insuranceYearly, roadTaxYearly, hasKids, kids, otherDebts, driver?.vehicle?.loan_emi]);

  // Auto-complete emergency target based on recommended 6 months.
  // If user hasn't manually edited it (or it was previously auto-set), keep it in sync with expenses.
  useEffect(() => {
    if (!recommendedEmergencyTarget) return;
    const current = num(emergencyTarget, 0);
    const lastAuto = lastAutoEmergencyRef.current;
    const shouldAuto =
      !emergencyManuallyEditedRef.current || current === 0 || (lastAuto !== null && current === lastAuto);
    if (shouldAuto) {
      lastAutoEmergencyRef.current = recommendedEmergencyTarget;
      setEmergencyTarget(String(recommendedEmergencyTarget));
    }
  }, [recommendedEmergencyTarget]);

  const addKid = () => setKids([...(kids || []), { name: "", age: 0, school_fee_monthly: 0 }]);
  const removeKid = (idx) => setKids(kids.filter((_, i) => i !== idx));
  const updateKid = (idx, patch) => setKids(kids.map((k, i) => (i === idx ? { ...k, ...patch } : k)));

  const addDebt = () => setOtherDebts([...(otherDebts || []), { name: "", emi: 0 }]);
  const removeDebt = (idx) => setOtherDebts(otherDebts.filter((_, i) => i !== idx));
  const updateDebt = (idx, patch) =>
    setOtherDebts(otherDebts.map((d, i) => (i === idx ? { ...d, ...patch } : d)));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const payload = {
      family: {
        married,
        kids: hasKids
          ? (kids || []).map((k) => ({
              name: String(k?.name || "").trim(),
              age: num(k?.age, 0),
              school_fee_monthly: num(k?.school_fee_monthly, 0),
            }))
          : [],
      },
      wallet: {
        gxs_balance: num(gxsBalance, 0),
        emergency_fund_target: num(emergencyTarget, 0),
        auto_save_percent: num(autoSavePercent, 10),
      },
      budget: {
        monthly_living_expenses: num(livingMonthly, 0),
        service_monthly: num(serviceMonthly, 0),
        insurance_yearly: num(insuranceYearly, 0),
        road_tax_yearly: num(roadTaxYearly, 0),
      },
      other_debts: (otherDebts || [])
        .map((d) => ({ name: String(d?.name || "").trim(), emi: num(d?.emi, 0) }))
        .filter((d) => d.name || d.emi > 0),
    };

    if (payload.wallet.emergency_fund_target <= 0) {
      setError("Emergency Fund target (recommended: 6 months of expenses).");
      return;
    }
    if (recommendedEmergencyTarget > 0 && payload.wallet.emergency_fund_target < recommendedEmergencyTarget) {
      setError(
        `Emergency Fund target should be 6 months of expenses. Recommended target is ${recommendedEmergencyTarget}.`
      );
      return;
    }

    setSaving(true);
    try {
      await savePersonalProfileAndRegeneratePlan(payload);
      navigate("/plan");
    } catch (err) {
      setError("Could not save your details. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="stack">
      <div className="card">
        <h2 style={{ margin: 0 }}>Plan My Finance</h2>
        <p className="muted" style={{ marginTop: 8 }}>
          Add your personal details once. Then your 1‑year plan becomes truly personalized.
        </p>
        {complete ? (
          <p className="due-badge" style={{ marginTop: 12 }}>
            Your profile looks complete. You can update it anytime.
          </p>
        ) : null}
      </div>

      <form className="card" onSubmit={onSubmit}>
        <h3 className="card-title">Personal Profile</h3>

        {error ? (
          <p className="due-badge" style={{ background: "rgba(255, 77, 77, 0.12)", borderColor: "rgba(255,77,77,0.35)" }}>
            {error}
          </p>
        ) : null}

        <div className="stack" style={{ gap: 12 }}>
          <label className="muted" style={{ fontWeight: 800 }}>
            Marital status
          </label>
          <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              className={married ? "pill active" : "pill"}
              onClick={() => setMarried(true)}
            >
              Married
            </button>
            <button
              type="button"
              className={!married ? "pill active" : "pill"}
              onClick={() => setMarried(false)}
            >
              Single
            </button>
          </div>

          <label className="muted" style={{ fontWeight: 800 }}>
            Kids
          </label>
          <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              className={hasKids ? "pill active" : "pill"}
              onClick={() => {
                setHasKids(true);
                if ((kids || []).length === 0) addKid();
              }}
            >
              Yes
            </button>
            <button
              type="button"
              className={!hasKids ? "pill active" : "pill"}
              onClick={() => setHasKids(false)}
            >
              No
            </button>
          </div>

          <div className="dashboard-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))" }}>
            <div>
              <label className="muted" style={{ fontWeight: 800 }}>
                Vehicle EMI (from vehicle data)
              </label>
              <input
                className="input"
                type="number"
                value={vehicleEmi}
                readOnly
                style={{ opacity: 0.85 }}
              />
              <p className="muted" style={{ marginTop: 8 }}>
                This comes from your vehicle profile (not editable here).
              </p>
            </div>
            <div>
              <label className="muted" style={{ fontWeight: 800 }}>
                Current savings / liquid fund (wallet)
              </label>
              <input
                className="input"
                type="number"
                min="0"
                value={gxsBalance}
                onChange={(e) => setGxsBalance(e.target.value)}
                placeholder="0"
              />
            </div>
            <div>
              <label className="muted" style={{ fontWeight: 800 }}>
                Monthly living expenses (rent/food/bills)
              </label>
              <input
                className="input"
                type="number"
                min="0"
                value={livingMonthly}
                onChange={(e) => setLivingMonthly(e.target.value)}
                placeholder="e.g. 1200"
              />
            </div>
            <div>
              <label className="muted" style={{ fontWeight: 800 }}>
                Car service (monthly)
              </label>
              <input
                className="input"
                type="number"
                min="0"
                value={serviceMonthly}
                onChange={(e) => setServiceMonthly(e.target.value)}
                placeholder="e.g. 80"
              />
            </div>
            <div>
              <label className="muted" style={{ fontWeight: 800 }}>
                Car insurance (yearly)
              </label>
              <input
                className="input"
                type="number"
                min="0"
                value={insuranceYearly}
                onChange={(e) => setInsuranceYearly(e.target.value)}
                placeholder="e.g. 1800"
              />
            </div>
            <div>
              <label className="muted" style={{ fontWeight: 800 }}>
                Road tax (yearly)
              </label>
              <input
                className="input"
                type="number"
                min="0"
                value={roadTaxYearly}
                onChange={(e) => setRoadTaxYearly(e.target.value)}
                placeholder="e.g. 700"
              />
            </div>
            <div>
              <label className="muted" style={{ fontWeight: 800 }}>
                Emergency fund target
              </label>
              <input
                className="input"
                type="number"
                min="0"
                value={emergencyTarget}
                onChange={(e) => {
                  emergencyManuallyEditedRef.current = true;
                  setEmergencyTarget(e.target.value);
                }}
                placeholder={`Recommended: ${recommendedEmergencyTarget || 0}`}
              />
              <div className="row" style={{ gap: 10, marginTop: 10, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    emergencyManuallyEditedRef.current = false;
                    lastAutoEmergencyRef.current = recommendedEmergencyTarget || 0;
                    setEmergencyTarget(String(recommendedEmergencyTarget || 0));
                  }}
                >
                  Use recommended (6 months)
                </button>
                <p className="muted" style={{ margin: 0 }}>
                  Recommended target = 6 × monthly fixed expenses.
                </p>
              </div>
            </div>
            <div>
              <label className="muted" style={{ fontWeight: 800 }}>
                Auto‑save %
              </label>
              <input
                className="input"
                type="number"
                min="0"
                max="50"
                value={autoSavePercent}
                onChange={(e) => setAutoSavePercent(e.target.value)}
                placeholder="10"
              />
              <p className="muted" style={{ marginTop: 8 }}>
                Auto‑save % means: the system assumes you save this % of earnings into your wallet automatically each
                month (used in plan + score calculations).
              </p>
            </div>
          </div>

          {hasKids ? (
            <div className="card" style={{ padding: 14, background: "rgba(255,255,255,0.03)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
                <p style={{ margin: 0, fontWeight: 900 }}>Kids details</p>
                <button type="button" className="btn btn-secondary" onClick={addKid}>
                  Add kid
                </button>
              </div>
              <div className="stack" style={{ marginTop: 10 }}>
                {(kids || []).length === 0 ? <p className="muted">Add at least one kid.</p> : null}
                {(kids || []).map((k, idx) => (
                  <div key={idx} className="goal-item" style={{ margin: 0 }}>
                    <div className="tracker-inputs" style={{ gridTemplateColumns: "1.5fr 0.8fr 1fr" }}>
                      <input
                        className="tracker-input"
                        placeholder="Name"
                        value={k?.name || ""}
                        onChange={(e) => updateKid(idx, { name: e.target.value })}
                      />
                      <input
                        className="tracker-input"
                        type="number"
                        min="0"
                        placeholder="Age"
                        value={String(k?.age ?? 0)}
                        onChange={(e) => updateKid(idx, { age: e.target.value })}
                      />
                      <input
                        className="tracker-input"
                        type="number"
                        min="0"
                        placeholder="School fee / month"
                        value={String(k?.school_fee_monthly ?? 0)}
                        onChange={(e) => updateKid(idx, { school_fee_monthly: e.target.value })}
                      />
                    </div>
                    <div className="tracker-actions" style={{ marginTop: 10 }}>
                      <button type="button" className="tracker-btn secondary" onClick={() => removeKid(idx)}>
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {vehicleEmi > 0 ? (
            <div className="card" style={{ padding: 14, background: "rgba(255,255,255,0.03)" }}>
              <p style={{ margin: 0, fontWeight: 900 }}>Vehicle loan (auto)</p>
              <p className="muted" style={{ marginTop: 8 }}>
                This is automatically included in your mandatory expenses and emergency fund recommendation.
              </p>
              <div
                className="dashboard-grid"
                style={{ gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", marginTop: 10 }}
              >
                <div>
                  <label className="muted" style={{ fontWeight: 800 }}>
                    Monthly EMI
                  </label>
                  <input className="input" type="number" value={vehicleEmi} readOnly style={{ opacity: 0.85 }} />
                </div>
                <div>
                  <label className="muted" style={{ fontWeight: 800 }}>
                    Bank / lender
                  </label>
                  <input className="input" value={vehicleLoanBank || "—"} readOnly style={{ opacity: 0.85 }} />
                </div>
                <div>
                  <label className="muted" style={{ fontWeight: 800 }}>
                    Months left
                  </label>
                  <input
                    className="input"
                    type="number"
                    value={vehicleLoanMonthsLeft}
                    readOnly
                    style={{ opacity: 0.85 }}
                  />
                </div>
              </div>
            </div>
          ) : null}

          <div className="card" style={{ padding: 14, background: "rgba(255,255,255,0.03)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}>
              <p style={{ margin: 0, fontWeight: 900 }}>Other debts (optional)</p>
              <button type="button" className="btn btn-secondary" onClick={addDebt}>
                Add debt
              </button>
            </div>
            <div className="stack" style={{ marginTop: 10 }}>
              {(otherDebts || []).length === 0 ? <p className="muted">No other debts added.</p> : null}
              {(otherDebts || []).map((d, idx) => (
                <div key={idx} className="goal-item" style={{ margin: 0 }}>
                  <div className="tracker-inputs" style={{ gridTemplateColumns: "1.6fr 1fr" }}>
                    <input
                      className="tracker-input"
                      placeholder="Debt name (e.g. Credit card)"
                      value={d?.name || ""}
                      onChange={(e) => updateDebt(idx, { name: e.target.value })}
                    />
                    <input
                      className="tracker-input"
                      type="number"
                      min="0"
                      placeholder="Monthly EMI"
                      value={String(d?.emi ?? 0)}
                      onChange={(e) => updateDebt(idx, { emi: e.target.value })}
                    />
                  </div>
                  <div className="tracker-actions" style={{ marginTop: 10 }}>
                    <button type="button" className="tracker-btn secondary" onClick={() => removeDebt(idx)}>
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="row" style={{ gap: 10, flexWrap: "wrap" }}>
            <button className="btn" type="submit" disabled={saving}>
              {saving ? "Saving & generating…" : "Save and generate plan"}
            </button>
            <button className="btn btn-secondary" type="button" onClick={() => navigate("/dashboard")} disabled={saving}>
              Back to dashboard
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

