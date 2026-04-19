import { useEffect, useState } from "react";
import api from "../api/client";
export default function LeaderboardPage() {
  const [rows, setRows] = useState([]);
  useEffect(() => {
    api.get("/leaderboard").then((r) => setRows(r.data));
  }, []);
  return (
    <div className="card table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Rank</th>
            <th>Name</th>
            <th>City</th>
            <th>Score</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.driver_id}>
              <td>{r.rank}</td>
              <td>{r.name}</td>
              <td>{r.city}</td>
              <td>{r.health_score}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
