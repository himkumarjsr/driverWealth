import { useEffect, useState } from "react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from "recharts";
import useDriverStore from "../store/useDriverStore";
export default function EarningsPage() {
  const [days, setDays] = useState(30);
  const { earnings, fetchEarnings } = useDriverStore();
  useEffect(() => {
    fetchEarnings(days);
  }, [days]);
  if (!earnings) return <div>Loading...</div>;
  return (
    <div className="stack">
      <div className="pill-row">
        <button className={days === 7 ? "pill active" : "pill"} onClick={() => setDays(7)}>
          7d
        </button>
        <button className={days === 30 ? "pill active" : "pill"} onClick={() => setDays(30)}>
          30d
        </button>
        <button className={days === 90 ? "pill active" : "pill"} onClick={() => setDays(90)}>
          90d
        </button>
      </div>
      <div className="card" style={{ height: 320 }}>
        <ResponsiveContainer>
          <AreaChart data={earnings.history}>
            <XAxis dataKey="date" hide />
            <YAxis />
            <Tooltip />
            <Area dataKey="earnings" stroke="#00B14F" fill="#00B14F55" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
