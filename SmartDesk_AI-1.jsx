import { useState, useRef, useEffect } from "react";

const mockDB = {
  orders: {
    "ORD-1042": { id: "ORD-1042", product: "Wireless Headphones Pro", status: "Shipped", eta: "July 3, 2026", amount: "$89.99" },
    "ORD-1087": { id: "ORD-1087", product: "Smart Watch Ultra", status: "Processing", eta: "July 8, 2026", amount: "$249.99" },
    "ORD-1023": { id: "ORD-1023", product: "Ergonomic Laptop Stand", status: "Delivered", eta: "June 28, 2026", amount: "$45.00" },
  },
  tickets: [
    { id: "TKT-0091", issue: "Refund request for ORD-1023", status: "Open", priority: "High", created: "June 30" },
    { id: "TKT-0078", issue: "Missing accessory in shipment", status: "Resolved", priority: "Medium", created: "June 25" },
  ],
  user: { name: "Alex Johnson", email: "alex.j@example.com", tier: "Premium", since: "2023" }
};

const SYSTEM_PROMPT = `You are SmartDesk AI, a smart and empathetic customer care assistant for an e-commerce platform.

You have real-time access to this customer's data:
Customer Profile: ${JSON.stringify(mockDB.user)}
Active Orders: ${JSON.stringify(mockDB.orders)}
Support Tickets: ${JSON.stringify(mockDB.tickets)}

Behavioral Rules:
- Be warm, concise, and proactively helpful. Address customer by first name.
- Reference actual order/ticket data when relevant. Don't make up data.
- You CAN perform actions: initiate returns, update ticket status, apply discount codes, reschedule deliveries — just confirm the action as completed.
- If the user is very frustrated, upset, or explicitly asks for a human agent, append [ESCALATE] at the very end of your message.
- Always append exactly one sentiment tag at the very end: [SENTIMENT:positive], [SENTIMENT:neutral], or [SENTIMENT:negative]
- Respond in the same language the user writes in (English, Hindi, Spanish etc.)
- Keep responses under 90 words. Be direct and action-oriented.`;

const suggestions = [
  "Where is my order ORD-1042?",
  "Track order ORD-1087",
  "I want to return my laptop stand",
  "What is the status of my open ticket?",
  "Cancel my order ORD-1087",
  "Apply a discount to my next order",
  "I am frustrated with my delivery",
  "Connect me to a human agent",
  "What orders have I placed?",
  "Reschedule my delivery",
];

const C = {
  bg: "#FFFFFF",
  card: "#F8F9FA",
  border: "#E5E7EB",
  accent: "#111827",
  text: "#374151",
  muted: "#9CA3AF",
  light: "#6B7280",
};

export default function SmartDeskAI() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Hi Alex, welcome to SmartDesk AI. I can help you track orders, manage returns, and handle support tickets. How can I help you today?",
      sentiment: "positive",
      escalated: false,
      rating: null,
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [escalated, setEscalated] = useState(false);
  const [tab, setTab] = useState("chat");
  const [typing, setTyping] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const rateMessage = (index, value) => {
    setMessages(prev => prev.map((m, i) => i === index ? { ...m, rating: m.rating === value ? null : value } : m));
  };

  const sendMessage = async (text) => {
    const content = text || input.trim();
    if (!content || loading) return;
    setInput("");

    const userMsg = { role: "user", content };
    const history = [...messages, userMsg];
    setMessages(history);
    setLoading(true);
    setTyping(true);

    try {
      const apiMessages = history.map(m => ({ role: m.role, content: m.content }));
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: apiMessages,
        }),
      });

      const data = await res.json();
      let raw = data.content?.map(c => c.text || "").join("") || "I'm having trouble connecting right now. Please try again.";

      let sentiment = "neutral";
      let doEscalate = false;

      if (raw.includes("[ESCALATE]")) {
        doEscalate = true;
        raw = raw.replace("[ESCALATE]", "").trim();
        setEscalated(true);
      }

      if (raw.includes("[SENTIMENT:positive]")) {
        sentiment = "positive";
        raw = raw.replace("[SENTIMENT:positive]", "").trim();
      } else if (raw.includes("[SENTIMENT:negative]")) {
        sentiment = "negative";
        raw = raw.replace("[SENTIMENT:negative]", "").trim();
      } else {
        raw = raw.replace("[SENTIMENT:neutral]", "").trim();
      }

      setMessages([...history, { role: "assistant", content: raw, sentiment, escalated: doEscalate, rating: null }]);
    } catch {
      setMessages([...history, { role: "assistant", content: "Connection error — please retry.", sentiment: "neutral", escalated: false, rating: null }]);
    } finally {
      setLoading(false);
      setTyping(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: "'Inter', system-ui, sans-serif", color: C.text, display: "flex", flexDirection: "column" }}>

      {/* Header */}
      <header style={{ borderBottom: `1px solid ${C.border}`, padding: "0 24px", height: 52, display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
        <span style={{ fontWeight: 600, fontSize: 14, color: C.accent }}>SmartDesk AI</span>
        <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
          {escalated && <span style={{ fontSize: 12, color: C.light }}>Escalated to human agent</span>}
          <span style={{ fontSize: 12, color: C.muted }}>Online</span>
        </div>
      </header>

      {/* Customer bar */}
      <div style={{ borderBottom: `1px solid ${C.border}`, padding: "10px 24px", display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
        <div style={{ width: 30, height: 30, borderRadius: "50%", background: C.card, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 600, fontSize: 11, color: C.light }}>AJ</div>
        <div>
          <div style={{ fontWeight: 500, fontSize: 13, color: C.accent }}>{mockDB.user.name}</div>
          <div style={{ fontSize: 11, color: C.muted }}>{mockDB.user.email}</div>
        </div>
        <div style={{ marginLeft: "auto", fontSize: 11, color: C.muted }}>Premium · 3 Orders · 1 Open Ticket</div>
      </div>

      {/* Tabs */}
      <div style={{ borderBottom: `1px solid ${C.border}`, display: "flex", flexShrink: 0 }}>
        {["chat", "orders", "tickets"].map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: "9px 20px", background: "none", border: "none",
            borderBottom: tab === t ? `2px solid ${C.accent}` : "2px solid transparent",
            color: tab === t ? C.accent : C.muted,
            fontWeight: tab === t ? 600 : 400,
            fontSize: 13, cursor: "pointer", textTransform: "capitalize"
          }}>
            {t === "chat" ? "Chat" : t === "orders" ? "Orders" : "Tickets"}
          </button>
        ))}
      </div>

      {/* Chat Tab */}
      {tab === "chat" && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px", display: "flex", flexDirection: "column", gap: 14 }}>
            {messages.map((m, i) => (
              <div key={i} style={{ display: "flex", flexDirection: m.role === "user" ? "row-reverse" : "row", gap: 8, alignItems: "flex-end" }}>
                {m.role === "assistant" && (
                  <div style={{ width: 26, height: 26, borderRadius: "50%", background: C.card, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={C.light} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="8" width="18" height="12" rx="3"/>
                      <path d="M9 12h.01M15 12h.01"/>
                      <path d="M12 2v3"/>
                      <circle cx="12" cy="5" r="1.5"/>
                      <path d="M8 20v2M16 20v2"/>
                    </svg>
                  </div>
                )}
                <div style={{ maxWidth: "68%", display: "flex", flexDirection: "column", gap: 4 }}>
                  <div style={{
                    padding: "10px 14px",
                    borderRadius: m.role === "user" ? "16px 16px 4px 16px" : "16px 16px 16px 4px",
                    background: m.role === "user" ? C.accent : C.card,
                    border: m.role === "assistant" ? `1px solid ${C.border}` : "none",
                    fontSize: 13.5, lineHeight: 1.6,
                    color: m.role === "user" ? "#fff" : C.text,
                    wordBreak: "break-word",
                  }}>
                    {m.content}
                  </div>

                  {/* Rating + escalation for AI messages */}
                  {m.role === "assistant" && (
                    <div style={{ display: "flex", alignItems: "center", gap: 6, paddingLeft: 2 }}>
                      <button onClick={() => rateMessage(i, "like")} title="Helpful" style={{ background: "none", border: "none", cursor: "pointer", padding: "2px", display: "flex", alignItems: "center" }}>
                        <svg width="13" height="13" viewBox="0 0 24 24" fill={m.rating === "like" ? C.accent : "none"} stroke={m.rating === "like" ? C.accent : C.muted} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z"/>
                          <path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/>
                        </svg>
                      </button>
                      <button onClick={() => rateMessage(i, "dislike")} title="Not helpful" style={{ background: "none", border: "none", cursor: "pointer", padding: "2px", display: "flex", alignItems: "center" }}>
                        <svg width="13" height="13" viewBox="0 0 24 24" fill={m.rating === "dislike" ? C.accent : "none"} stroke={m.rating === "dislike" ? C.accent : C.muted} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3H10z"/>
                          <path d="M17 2h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"/>
                        </svg>
                      </button>
                      {m.rating && (
                        <span style={{ fontSize: 11, color: C.muted }}>{m.rating === "like" ? "Helpful" : "Not helpful"}</span>
                      )}
                      {m.escalated && (
                        <span style={{ fontSize: 11, color: C.muted }}>{m.rating ? "·" : ""} Connecting to human agent...</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {typing && (
              <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
                <div style={{ width: 26, height: 26, borderRadius: "50%", background: C.card, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={C.light} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="8" width="18" height="12" rx="3"/>
                    <path d="M9 12h.01M15 12h.01"/>
                    <path d="M12 2v3"/>
                    <circle cx="12" cy="5" r="1.5"/>
                    <path d="M8 20v2M16 20v2"/>
                  </svg>
                </div>
                <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: "16px 16px 16px 4px", padding: "12px 16px", display: "flex", gap: 4, alignItems: "center" }}>
                  {[0, 1, 2].map(i => (
                    <div key={i} style={{ width: 5, height: 5, borderRadius: "50%", background: C.muted, animation: `bounce 1.2s ${i * 0.2}s infinite` }} />
                  ))}
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Suggestions */}
          <div style={{ padding: "10px 24px 12px", display: "flex", gap: 8, flexWrap: "wrap", borderTop: `1px solid ${C.border}` }}>
            {suggestions.slice(0, 5).map((s, i) => (
              <button key={i} onClick={() => sendMessage(s)} disabled={loading} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 20, padding: "5px 13px", fontSize: 12, color: C.light, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.5 : 1 }}>
                {s}
              </button>
            ))}
          </div>

          {/* Input */}
          <div style={{ padding: "12px 24px", borderTop: `1px solid ${C.border}`, display: "flex", gap: 8, alignItems: "center", flexShrink: 0 }}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && !e.shiftKey && sendMessage()}
              placeholder="Type your message..."
              style={{ flex: 1, background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "10px 14px", fontSize: 13.5, color: C.text, outline: "none" }}
              onFocus={e => e.target.style.borderColor = C.accent}
              onBlur={e => e.target.style.borderColor = C.border}
            />
            <button
              onClick={() => sendMessage()}
              disabled={loading || !input.trim()}
              style={{ padding: "10px 20px", borderRadius: 10, background: loading || !input.trim() ? C.card : C.accent, border: `1px solid ${C.border}`, cursor: loading || !input.trim() ? "not-allowed" : "pointer", fontSize: 13, color: loading || !input.trim() ? C.muted : "#fff", fontWeight: 500 }}
            >
              {loading ? "..." : "Send"}
            </button>
          </div>
        </div>
      )}

      {/* Orders Tab */}
      {tab === "orders" && (
        <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px", display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ fontSize: 12, color: C.muted, marginBottom: 4 }}>Orders for {mockDB.user.name}</div>
          {Object.values(mockDB.orders).map(o => (
            <div key={o.id} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontWeight: 500, fontSize: 13, color: C.accent }}>{o.product}</div>
                <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{o.id} · ETA: {o.eta}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontWeight: 600, fontSize: 13, color: C.accent }}>{o.amount}</div>
                <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>{o.status}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tickets Tab */}
      {tab === "tickets" && (
        <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px", display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ fontSize: 12, color: C.muted, marginBottom: 4 }}>Tickets for {mockDB.user.name}</div>
          {mockDB.tickets.map(t => (
            <div key={t.id} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "14px 16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <div style={{ fontWeight: 500, fontSize: 13, color: C.accent }}>{t.issue}</div>
                  <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>{t.id} · Created {t.created}</div>
                </div>
                <div style={{ fontSize: 11, color: C.muted, textAlign: "right" }}>
                  <div>{t.status}</div>
                  <div style={{ marginTop: 2 }}>{t.priority} Priority</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <style>{`
        @keyframes bounce {
          0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
          40% { transform: scale(1); opacity: 1; }
        }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #E5E7EB; border-radius: 4px; }
        input::placeholder { color: #9CA3AF; }
      `}</style>
    </div>
  );
}
