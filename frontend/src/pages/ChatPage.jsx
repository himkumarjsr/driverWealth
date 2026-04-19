import { useState } from "react";
import api from "../api/client";
import useDriverStore from "../store/useDriverStore";
export default function ChatPage() {
  const { driverId } = useDriverStore();
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const send = async () => {
    if (!message.trim()) return;
    const input = message;
    setMessages((m) => [...m, { role: "user", text: input }]);
    setMessage("");
    setLoading(true);
    try {
      const { data } = await api.post(`/chat/${driverId}`, { message: input });
      setMessages((m) => [...m, { role: "ai", text: data.reply }]);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="stack">
      <div className="card" style={{ minHeight: 280, overflow: "auto" }}>
        {messages.map((m, i) => (
          <p key={i}>
            <b>{m.role}:</b> {m.text}
          </p>
        ))}
        {loading && <p>Thinking...</p>}
      </div>
      <div className="row">
        <input
          className="input"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Ask DriverWealth AI..."
        />
        <button className="btn" onClick={send}>
          Send
        </button>
      </div>
    </div>
  );
}
