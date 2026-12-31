"use client";

import { useState } from "react";

type DrawnCard = { id: string; name: string; position: string; orientation: "upright" | "reversed"; keywords: string[] };\ntype Interpretation = { summary: string; card_interpretations: { card_id: string; position: string; interpretation: string }[]; relationships: string; overall_interpretation: string; guidance: string[]; reflection_questions: string[]; disclaimer: string };

const topics = ["自我成长", "爱情关系", "事业发展", "重要决策"];
const topicValues = ["Personal growth", "Love", "Career", "Decision"];
const positions: Record<string, string> = { Past: "过去", Present: "现在", Future: "未来" };

export default function Home() {
  const [question, setQuestion] = useState("");
  const [topic, setTopic] = useState("Personal growth");
  const [cards, setCards] = useState<DrawnCard[]>([]);\n  const [interpretation, setInterpretation] = useState<Interpretation | null>(null);\n  const [aiMode, setAiMode] = useState("unconfigured");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function drawCards() {
    setLoading(true); setError(""); setCards([]); setInterpretation(null);
    try {
      const response = await fetch("/api/v1/readings", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, topic })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "抽牌暂时不可用，请稍后重试。");
      setCards(data.cards); setInterpretation(data.interpretation || null); setAiMode(data.ai_mode || "unconfigured");
    } catch (e) {
      setError(e instanceof Error ? e.message : "发生未知错误。");
    } finally { setLoading(false); }
  }

  return (
    <main className="shell">
      <nav className="nav"><a className="brand" href="/">ARCANA</a><span className="nav-note">给思绪一个新的视角</span></nav>
      <section className="hero">
        <div className="eyebrow">你的 AI 塔罗陪伴者</div>
        <h1>有时，答案始于<br/> <span>换一个角度看见自己。</span></h1>
        <p className="lead">深呼吸，写下你正在思考的问题。让塔罗牌为你提供新的视角，帮助你梳理真正重要的事。</p>
        <div className="panel">
          <label htmlFor="question">此刻，你想探索什么？</label>
          <textarea id="question" value={question} onChange={e => setQuestion(e.target.value)} maxLength={600} placeholder="写下一个问题、一份心愿，或最近一直萦绕在你心头的事情……" />
          <div className="actions">
            <div className="topics">{topics.map((item, i) => <button key={item} className={topic === topicValues[i] ? "topic active" : "topic"} onClick={() => setTopic(topicValues[i])}>{item}</button>)}</div>
            <button className="primary" onClick={drawCards} disabled={loading}>{loading ? "正在抽牌…" : "抽取三张牌  →"}</button>
          </div>
          {error && <p role="alert" style={{color:"#e9a6a6",fontSize:13}}>{error}</p>}
        </div>
      </section>
      {cards.length > 0 && <section className="reading" aria-live="polite">
        <div className="eyebrow" style={{textAlign:"center",marginBottom:18}}>你的三张牌阵</div>
        <div className="cards">{cards.map(card => <article className="card" key={card.id}>
          <div className="position">{positions[card.position] || card.position}</div><div className="symbol">✧</div>
          <h3>{card.name}</h3><p>{card.orientation === "upright" ? "正位" : "逆位"} · {card.keywords.join(" · ")}</p>
        </article>)}</div>
      </section>}
      {cards.length > 0 && <section className="reading">
        {interpretation ? <div className="panel" style={{marginTop:22}}>
          <div className="eyebrow">AI 深度解读</div>
          <h2 style={{fontFamily:"'Playfair Display',serif",fontWeight:500}}>{interpretation.summary}</h2>
          {interpretation.card_interpretations.map(item => <div key={item.card_id} style={{borderTop:"1px solid var(--border)",padding:"14px 0"}}>
            <strong>{positions[item.position] || item.position}</strong>
            <p className="lead" style={{textAlign:"left",fontSize:14}}>{item.interpretation}</p>
          </div>)}
          <h3>牌与牌之间</h3><p className="lead" style={{textAlign:"left",fontSize:14}}>{interpretation.relationships}</p>
          <h3>整体启示</h3><p className="lead" style={{textAlign:"left",fontSize:14}}>{interpretation.overall_interpretation}</p>
          <h3>行动建议</h3><ul>{interpretation.guidance.map((item,i) => <li key={i} style={{margin:"8px 0",color:"var(--muted)"}}>{item}</li>)}</ul>
          <h3>留给自己的问题</h3><ul>{interpretation.reflection_questions.map((item,i) => <li key={i} style={{margin:"8px 0",color:"var(--muted)"}}>{item}</li>)}</ul>
          <p style={{color:"var(--muted)",fontSize:12}}>{interpretation.disclaimer}</p>
        </div> : <p style={{textAlign:"center",color:"var(--muted)",fontSize:13,marginTop:18}}>{aiMode === "fallback" ? "AI 暂时无法响应，牌已成功抽取。请稍后重试解读。" : "AI 解读服务尚未配置，当前展示抽牌结果。"}</p>}
      </section>}
      <footer className="foot">Arcana 用于自我探索与娱乐，不构成医疗、法律、财务或其他专业建议。<br/>© {new Date().getFullYear()} Arcana</footer>
    </main>
  );
}
