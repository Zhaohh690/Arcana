"use client";

import { useState } from "react";

type DrawnCard = { id: string; name: string; position: string; orientation: "upright" | "reversed"; keywords: string[] };

const topics = ["Personal growth", "Love", "Career", "Decision"];
const positions = ["Past", "Present", "Future"];

export default function Home() {
  const [question, setQuestion] = useState("");
  const [topic, setTopic] = useState("Personal growth");
  const [cards, setCards] = useState<DrawnCard[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function drawCards() {
    setLoading(true); setError(""); setCards([]);
    try {
      const response = await fetch("/api/v1/readings", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, topic })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to draw cards.");
      setCards(data.cards);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally { setLoading(false); }
  }

  return (
    <main className="shell">
      <nav className="nav"><a className="brand" href="/">ARCANA</a><span className="nav-note">A MOMENT OF CLARITY</span></nav>
      <section className="hero">
        <div className="eyebrow">Your personal tarot companion</div>
        <h1>Sometimes, clarity begins<br/> with <span>a different perspective.</span></h1>
        <p className="lead">Take a breath. Bring the question on your mind. Let the cards offer a new way to see what matters.</p>
        <div className="panel">
          <label htmlFor="question">What would you like to explore?</label>
          <textarea id="question" value={question} onChange={e => setQuestion(e.target.value)} maxLength={600} placeholder="Write a question, intention, or something you have been thinking about..." />
          <div className="actions">
            <div className="topics">{topics.map(item => <button key={item} className={topic === item ? "topic active" : "topic"} onClick={() => setTopic(item)}>{item}</button>)}</div>
            <button className="primary" onClick={drawCards} disabled={loading}>{loading ? "Drawing..." : "Draw three cards  →"}</button>
          </div>
          {error && <p role="alert" style={{color:"#e9a6a6",fontSize:13}}>{error}</p>}
        </div>
      </section>
      {cards.length > 0 && <section className="reading" aria-live="polite">
        <div className="eyebrow" style={{textAlign:"center",marginBottom:18}}>Your three-card spread</div>
        <div className="cards">{cards.map(card => <article className="card" key={card.id}>
          <div className="position">{card.position}</div><div className="symbol">✧</div>
          <h3>{card.name}</h3><p>{card.orientation === "upright" ? "Upright" : "Reversed"} · {card.keywords.join(" · ")}</p>
        </article>)}</div>
      </section>}
      <footer className="foot">Arcana is a tool for self-reflection and entertainment, not a substitute for professional medical, legal, or financial advice.<br/>© {new Date().getFullYear()} Arcana</footer>
    </main>
  );
}
