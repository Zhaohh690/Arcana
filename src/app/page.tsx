"use client";

import { useEffect, useState } from "react";
import { getCardImage } from "@/lib/tarot/card-images";

type DrawnCard = { id: string; name: string; position: string; orientation: "upright" | "reversed"; keywords: string[] };
type Interpretation = { summary: string; card_interpretations: { card_id: string; position: string; interpretation: string }[]; relationships: string; overall_interpretation: string; guidance: string[]; reflection_questions: string[]; disclaimer: string };
type HistoryEntry = { id: string; question: string; topic: string; cards: DrawnCard[]; interpretation: Interpretation | null; ai_mode: string; created_at: string };
type FollowupEntry = { id: string; question: string; answer: { answer: string; reflection_questions: string[] }; created_at: string };
type DailyCard = { date: string; timezone: string; card: DrawnCard; reflection: string; message: string };

type Language = "zh" | "en";
const copy = {
  zh: {
    tagline:"给思绪一个新的视角", daily:"每日一牌", dailyTitle:"今天的专属提示牌", dailyLoading:"正在抽取今日提示牌…", dailyButton:"抽取今日一牌", dailyMessage:"今天的反思提示", history:"历史记录", historyEyebrow:"你的探索记录", historyTitle:"历史牌阵",
    loadingHistory:"正在加载…", emptyHistory:"暂时没有可查看的记录。完成一次抽牌并配置数据库后，记录会保存在这里。",
    heroEyebrow:"你的 AI 塔罗陪伴者", heroTitle:"有时，答案始于", heroHighlight:"换一个角度看见自己。",
    intro:"深呼吸，写下你正在思考的问题。让塔罗牌为你提供新的视角，帮助你梳理真正重要的事。",
    questionLabel:"此刻，你想探索什么？", questionPlaceholder:"写下一个问题、一份心愿，或最近一直萦绕在你心头的事情……",
    draw:"抽取三张牌  →", drawing:"正在抽牌…", spread:"你的三张牌阵", upright:"正位", reversed:"逆位",
    aiTitle:"AI 深度解读", relationships:"牌与牌之间", overall:"整体启示", guidance:"行动建议", reflection:"留给自己的问题",
    aiUnavailable:"AI 暂时无法响应，牌已成功抽取。请稍后重试解读。", aiNotConfigured:"AI 解读服务尚未配置，当前展示抽牌结果。",
    continue:"继续探索", followupTitle:"你还想深入了解什么？", followupPlaceholder:"基于这次牌阵继续提问……",
    thinking:"正在思考…", ask:"继续追问 →", followupLimit:"配置数据库后即可保存牌阵并使用连续追问。",
    yourQuestion:"你的追问：", noQuestion:"一次自我探索", loadError:"无法读取这次牌阵。", drawError:"抽牌暂时不可用，请稍后重试。",
    unknownError:"发生未知错误。", footer:"Arcana 用于自我探索与娱乐，不构成医疗、法律、财务或其他专业建议。",
    topics:["自我成长","爱情关系","事业发展","重要决策"], positions:{Past:"过去",Present:"现在",Future:"未来"}
  },
  en: {
    tagline:"A new perspective for your thoughts", daily:"Daily card", dailyTitle:"Your card for today", dailyLoading:"Drawing your daily card…", dailyButton:"Reveal today’s card", dailyMessage:"A prompt for reflection", history:"History", historyEyebrow:"YOUR JOURNEY", historyTitle:"Past readings",
    loadingHistory:"Loading…", emptyHistory:"No readings yet. Your readings will appear here after you draw cards and configure the database.",
    heroEyebrow:"YOUR AI TAROT COMPANION", heroTitle:"Sometimes, clarity begins", heroHighlight:"with seeing things differently.",
    intro:"Take a breath and write down what's on your mind. Let the cards offer a fresh perspective and help you focus on what matters.",
    questionLabel:"What would you like to explore?", questionPlaceholder:"Write a question, a wish, or something that has been on your mind…",
    draw:"Draw three cards  →", drawing:"Drawing…", spread:"YOUR THREE-CARD SPREAD", upright:"Upright", reversed:"Reversed",
    aiTitle:"AI INTERPRETATION", relationships:"How the cards connect", overall:"The bigger picture", guidance:"Guidance", reflection:"Questions to reflect on",
    aiUnavailable:"The cards were drawn, but AI is temporarily unavailable. Please try again later.", aiNotConfigured:"AI interpretation is not configured yet. Your cards are shown above.",
    continue:"CONTINUE EXPLORING", followupTitle:"What would you like to explore further?", followupPlaceholder:"Ask a follow-up based on this reading…",
    thinking:"Thinking…", ask:"Ask a follow-up →", followupLimit:"Configure the database to save readings and continue the conversation.",
    yourQuestion:"Your question:", noQuestion:"A moment of reflection", loadError:"Unable to load this reading.", drawError:"Unable to draw cards right now. Please try again.",
    unknownError:"Something went wrong.", footer:"Arcana is for reflection and entertainment, not medical, legal, financial, or other professional advice.",
    topics:["Personal growth","Love","Career","Decision"], positions:{Past:"Past",Present:"Present",Future:"Future"}
  }
} as const;


const topicValues = ["Personal growth", "Love", "Career", "Decision"];


const majorNamesZh: Record<string, string> = {
  "The Fool":"愚者", "The Magician":"魔术师", "The High Priestess":"女祭司", "The Empress":"皇后",
  "The Emperor":"皇帝", "The Hierophant":"教皇", "The Lovers":"恋人", "The Chariot":"战车",
  "Strength":"力量", "The Hermit":"隐者", "Wheel of Fortune":"命运之轮", "Justice":"正义",
  "The Hanged Man":"倒吊人", "Death":"死神", "Temperance":"节制", "The Devil":"恶魔",
  "The Tower":"高塔", "The Star":"星星", "The Moon":"月亮", "The Sun":"太阳",
  "Judgement":"审判", "The World":"世界"
};
const rankNamesZh: Record<string, string> = {
  Ace:"王牌", Two:"二", Three:"三", Four:"四", Five:"五", Six:"六", Seven:"七",
  Eight:"八", Nine:"九", Ten:"十", Page:"侍从", Knight:"骑士", Queen:"王后", King:"国王"
};
const suitNamesZh: Record<string, string> = { Wands:"权杖", Cups:"圣杯", Swords:"宝剑", Pentacles:"星币" };
function displayCardName(name: string, language: Language = "zh") {
  if (language === "en") return name;
  if (majorNamesZh[name]) return majorNamesZh[name];
  const parts = name.split(" of ");
  if (parts.length === 2 && rankNamesZh[parts[0]] && suitNamesZh[parts[1]]) {
    return suitNamesZh[parts[1]] + rankNamesZh[parts[0]];
  }
  return name;
}

export default function Home() {
  const [language, setLanguage] = useState<Language>("zh");
  useEffect(() => { const saved = window.localStorage.getItem("arcana-language"); if (saved === "en" || saved === "zh") setLanguage(saved); }, []);
  useEffect(() => { document.documentElement.lang = language === "zh" ? "zh-CN" : "en"; window.localStorage.setItem("arcana-language", language); }, [language]);
  const t = copy[language];
  const topics = t.topics;
  const [question, setQuestion] = useState("");
  const [dailyCard, setDailyCard] = useState<DailyCard | null>(null);
  const [dailyLoading, setDailyLoading] = useState(false);
  const [dailyError, setDailyError] = useState("");
  const [topic, setTopic] = useState("Personal growth");
  const [cards, setCards] = useState<DrawnCard[]>([]);
  const [interpretation, setInterpretation] = useState<Interpretation | null>(null);
  const [aiMode, setAiMode] = useState("unconfigured");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [readingId, setReadingId] = useState("");
  const [followupQuestion, setFollowupQuestion] = useState("");
  const [followupAnswer, setFollowupAnswer] = useState<{ answer: string; reflection_questions: string[] } | null>(null);
  const [followupLoading, setFollowupLoading] = useState(false);
  const [followupError, setFollowupError] = useState("");
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [followupHistory, setFollowupHistory] = useState<FollowupEntry[]>([]);



  async function revealDailyCard(selectedLanguage: Language = language) {
    setDailyLoading(true); setDailyError("");
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      const response = await fetch("/api/v1/daily?language=" + selectedLanguage + "&timezone=" + encodeURIComponent(timezone), { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t.unknownError);
      setDailyCard(data);
    } catch (e) {
      setDailyError(e instanceof Error ? e.message : t.unknownError);
    } finally {
      setDailyLoading(false);
    }
  }

  async function loadHistory() {
    setHistoryLoading(true);
    try {
      const response = await fetch("/api/v1/readings", { cache: "no-store" });
      if (!response.ok) return;
      const data = await response.json();
      setHistory(Array.isArray(data.readings) ? data.readings : []);
    } catch {
      // History is optional until database setup is complete.
    } finally {
      setHistoryLoading(false);
    }
  }

  useEffect(() => { void loadHistory(); }, []);

  async function openHistoryEntry(id: string) {
    setError(""); setFollowupError(""); setFollowupAnswer(null);
    try {
      const response = await fetch("/api/v1/readings/" + id, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t.loadError);
      const reading = data.reading;
      setReadingId(reading.id);
      setQuestion(reading.question || "");
      setTopic(reading.topic || "Personal growth");
      setCards(reading.cards || []);
      setInterpretation(reading.interpretation || null);
      setAiMode(reading.ai_mode || "unconfigured");
      setFollowupHistory(Array.isArray(reading.followups) ? reading.followups : []);
      setHistoryOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : t.loadError);
    }
  }

  async function drawCards() {
    setLoading(true); setError(""); setCards([]); setInterpretation(null); setReadingId(""); setFollowupAnswer(null); setFollowupError("");
    try {
      const response = await fetch("/api/v1/readings", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, topic, language })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t.drawError);
      setCards(data.cards); setInterpretation(data.interpretation || null); setAiMode(data.ai_mode || "unconfigured"); setReadingId(data.persistence === "saved" ? (data.reading_id || "") : ""); setFollowupHistory([]);
      if (data.persistence === "saved") void loadHistory();
    } catch (e) {
      setError(e instanceof Error ? e.message : t.unknownError);
    } finally { setLoading(false); }
  }


  async function submitFollowup() {
    if (!readingId || !followupQuestion.trim()) return;
    setFollowupLoading(true); setFollowupError(""); setFollowupAnswer(null);
    try {
      const response = await fetch("/api/v1/readings/" + readingId + "/followups", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: followupQuestion, language })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || t.unknownError);
      setFollowupHistory(previous => [...previous, data.followup]);
      setFollowupAnswer(null);
      setFollowupQuestion("");
    } catch (e) {
      setFollowupError(e instanceof Error ? e.message : "发生未知错误。");
    } finally { setFollowupLoading(false); }
  }

  return (
    <main className="shell">
      <nav className="nav"><a className="brand" href="/">ARCANA</a><div style={{display:"flex",alignItems:"center",gap:16}}><span className="nav-note">{t.tagline}</span><button className="topic" onClick={() => { const nextLanguage = language === "zh" ? "en" : "zh"; setLanguage(nextLanguage); if (dailyCard) void revealDailyCard(nextLanguage); }}>{language === "zh" ? "EN" : "中文"}</button><button className="topic" onClick={() => { setHistoryOpen(!historyOpen); if (!historyOpen) void loadHistory(); }}>{t.history}</button></div></nav>
      {historyOpen && <section className="reading"><div className="panel"><div className="eyebrow">{t.historyEyebrow}</div><h3>{t.historyTitle}</h3>{historyLoading ? <p className="lead">{t.loadingHistory}</p> : history.length === 0 ? <p className="lead">{t.emptyHistory}</p> : <div>{history.map(item => <button key={item.id} onClick={() => openHistoryEntry(item.id)} style={{display:"block",width:"100%",textAlign:"left",padding:"14px 0",background:"transparent",border:0,borderTop:"1px solid var(--border)",color:"var(--fg)",cursor:"pointer"}}><strong>{item.question || t.noQuestion}</strong><span style={{display:"block",fontSize:12,color:"var(--muted)",marginTop:5}}>{new Date(item.created_at).toLocaleString()} · {(item.cards || []).map(card => displayCardName(card.name, language)).join(" / ")}</span></button>)}</div>}</div></section>}

      <section className="reading">
        <div className="panel" style={{marginBottom:22}}>
          <div className="eyebrow">{t.daily}</div><h3>{t.dailyTitle}</h3>
          <button className="primary" onClick={() => revealDailyCard()} disabled={dailyLoading}>{dailyLoading ? t.dailyLoading : t.dailyButton}</button>
          {dailyError && <p role="alert" style={{color:"#e9a6a6",fontSize:13}}>{dailyError}</p>}
          {dailyCard && <div style={{borderTop:"1px solid var(--border)",marginTop:18,paddingTop:16}}>
            <div className="eyebrow">{dailyCard.date}</div>
            <h2 style={{fontFamily:"'Playfair Display',serif",fontWeight:500}}>{displayCardName(dailyCard.card.name, language)}</h2>
            <p style={{color:"var(--gold)",fontSize:13}}>{dailyCard.card.orientation === "upright" ? t.upright : t.reversed}</p>
            <p className="lead" style={{textAlign:"left",fontSize:14}}>{t.dailyMessage}: {dailyCard.reflection}</p>
            <p style={{color:"var(--muted)",fontSize:12}}>{dailyCard.message}</p>
          </div>}
        </div>
      </section>
      <section className="hero">
        <div className="eyebrow">{t.heroEyebrow}</div>
        <h1>{t.heroTitle}<br/> <span>{t.heroHighlight}</span></h1>
        <p className="lead">{t.intro}</p>
        <div className="panel">
          <label htmlFor="question">{t.questionLabel}</label>
          <textarea id="question" value={question} onChange={e => setQuestion(e.target.value)} maxLength={600} placeholder={t.questionPlaceholder} />
          <div className="actions">
            <div className="topics">{topics.map((item, i) => <button key={item} className={topic === topicValues[i] ? "topic active" : "topic"} onClick={() => setTopic(topicValues[i])}>{item}</button>)}</div>
            <button className="primary" onClick={drawCards} disabled={loading}>{loading ? t.drawing : t.draw}</button>
          </div>
          {error && <p role="alert" style={{color:"#e9a6a6",fontSize:13}}>{error}</p>}
        </div>
      </section>
      {cards.length > 0 && <section className="reading" aria-live="polite">
        <div className="eyebrow" style={{textAlign:"center",marginBottom:18}}>{t.spread}</div>
        <div className="cards">{cards.map((card, index) => <article className="card" key={card.id} style={{animationDelay: `${index * 220}ms`}}>
          <div className="position">{t.positions[card.position as keyof typeof t.positions] || card.position}</div>
          <div className="card-art-frame">
            {getCardImage(card.id) ? <img className={card.orientation === "reversed" ? "card-art reversed" : "card-art"} src={getCardImage(card.id)} alt={displayCardName(card.name, language)} loading="eager" /> : <div className="card-art-placeholder">✧</div>}
          </div>
          <h3>{displayCardName(card.name, language)}</h3><p className="card-meta">{card.orientation === "upright" ? t.upright : t.reversed}</p><p>{card.keywords.join(" · ")}</p>
        </article>)}</div>
      </section>}
      {cards.length > 0 && <section className="reading">
        {interpretation ? <div className="panel" style={{marginTop:22}}>
          <div className="eyebrow">{t.aiTitle}</div>
          <h2 style={{fontFamily:"'Playfair Display',serif",fontWeight:500}}>{interpretation.summary}</h2>
          {interpretation.card_interpretations.map(item => <div key={item.card_id} style={{borderTop:"1px solid var(--border)",padding:"14px 0"}}>
            <strong>{t.positions[item.position as keyof typeof t.positions] || item.position}</strong>
            <p className="lead" style={{textAlign:"left",fontSize:14}}>{item.interpretation}</p>
          </div>)}
          <h3>{t.relationships}</h3><p className="lead" style={{textAlign:"left",fontSize:14}}>{interpretation.relationships}</p>
          <h3>{t.overall}</h3><p className="lead" style={{textAlign:"left",fontSize:14}}>{interpretation.overall_interpretation}</p>
          <h3>{t.guidance}</h3><ul>{interpretation.guidance.map((item,i) => <li key={i} style={{margin:"8px 0",color:"var(--muted)"}}>{item}</li>)}</ul>
          <h3>{t.reflection}</h3><ul>{interpretation.reflection_questions.map((item,i) => <li key={i} style={{margin:"8px 0",color:"var(--muted)"}}>{item}</li>)}</ul>
          <p style={{color:"var(--muted)",fontSize:12}}>{interpretation.disclaimer}</p>
        </div> : <p style={{textAlign:"center",color:"var(--muted)",fontSize:13,marginTop:18}}>{aiMode === "fallback" ? t.aiUnavailable : t.aiNotConfigured}</p>}
      </section>}
      {cards.length > 0 && <section className="reading">
        <div className="panel" style={{marginTop:22}}>
          <div className="eyebrow">{t.continue}</div>
          <h3>{t.followupTitle}</h3>
          <textarea value={followupQuestion} onChange={e => setFollowupQuestion(e.target.value)} maxLength={600} placeholder={t.followupPlaceholder} />
          <button className="primary" onClick={submitFollowup} disabled={followupLoading || !readingId || !followupQuestion.trim()}>
            {followupLoading ? t.thinking : t.ask}
          </button>
          {followupError && <p role="alert" style={{color:"#e9a6a6",fontSize:13}}>{followupError}</p>}
          {followupHistory.map(item => <div key={item.id} style={{borderTop:"1px solid var(--border)",marginTop:18,paddingTop:16}}><p style={{color:"var(--gold)",fontSize:13}}>{t.yourQuestion}{item.question}</p><p className="lead" style={{textAlign:"left",fontSize:14,whiteSpace:"pre-wrap"}}>{item.answer?.answer}</p>{item.answer?.reflection_questions?.map((q,i) => <p key={i} style={{color:"var(--muted)",fontSize:13}}>· {q}</p>)}</div>)}
          {followupAnswer && <div style={{borderTop:"1px solid var(--border)",marginTop:18,paddingTop:16}}>
            <p className="lead" style={{textAlign:"left",fontSize:14,whiteSpace:"pre-wrap"}}>{followupAnswer.answer}</p>
            {followupAnswer.reflection_questions.length > 0 && <ul>{followupAnswer.reflection_questions.map((item,i) => <li key={i} style={{margin:"8px 0",color:"var(--muted)"}}>{item}</li>)}</ul>}
          </div>}
          {!readingId && <p style={{color:"var(--muted)",fontSize:12}}>{t.followupLimit}</p>}
        </div>
      </section>}
      <footer className="foot">{t.footer}<br/>© {new Date().getFullYear()} Arcana</footer>
    </main>
  );
}
