import { useEffect, useState } from 'react';
import {
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Clock,
  Send,
  Mic,
  CheckSquare,
  Square,
  HelpCircle,
  Play,
  Pause,
  RotateCcw,
} from 'lucide-react';
import { askCookGPT } from '../services/api';

const SAMPLE_RECIPE = {
  name: 'Classic Jeera Aloo',
  ingredients: [
    { item: 'Boiled Potatoes', quantity: '4 medium' },
    { item: 'Cumin Seeds (Jeera)', quantity: '1.5 tsp' },
    { item: 'Turmeric & Chili Powder', quantity: '1/2 tsp each' },
    { item: 'Fresh Coriander', quantity: '2 tbsp' },
  ],
  steps: [
    { stepNumber: 1, instruction: 'Heat 2 tbsp oil in a pan and crackle cumin seeds until aromatic.', timerMinutes: 2, tip: 'Keep flame medium so cumin does not burn.' },
    { stepNumber: 2, instruction: 'Add cubed boiled potatoes, turmeric, chili powder, and salt. Toss gently.', timerMinutes: 5, tip: 'Let potatoes crisp slightly before stirring.' },
    { stepNumber: 3, instruction: 'Garnish with fresh coriander and a squeeze of lemon juice.', timerMinutes: 1, tip: 'Serve hot with roti or dal-rice.' },
  ],
};

export default function CookGPTPage({ activeRecipe, lang, t }) {
  const recipe = activeRecipe || SAMPLE_RECIPE;
  const steps = recipe.steps?.length ? recipe.steps : SAMPLE_RECIPE.steps;
  const [stepIdx, setStepIdx] = useState(0);
  const [checked, setChecked] = useState({});
  const [secondsLeft, setSecondsLeft] = useState((steps[0]?.timerMinutes || 3) * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  const [messages, setMessages] = useState([
    { role: 'assistant', text: lang === 'hi' ? `नमस्ते! मैं CookGPT हूँ। आइए "${recipe.name}" साथ में बनाते हैं।` : `Hi! I'm CookGPT. Let's cook "${recipe.name}" together—ask me anything!` },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  const currentStep = steps[stepIdx] || steps[0];
  const progress = Math.round(((stepIdx + 1) / steps.length) * 100);

  useEffect(() => {
    setSecondsLeft((currentStep?.timerMinutes || 3) * 60);
    setTimerRunning(false);
  }, [stepIdx, recipe]);

  useEffect(() => {
    if (!timerRunning || secondsLeft <= 0) return;
    const id = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [timerRunning, secondsLeft]);

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const sendMessage = async (textOverride) => {
    const msg = (textOverride ?? input).trim();
    if (!msg || sending) return;
    if (!textOverride) setInput('');

    const nextHistory = [...messages, { role: 'user', text: msg }];
    setMessages(nextHistory);
    setSending(true);
    try {
      const res = await askCookGPT({
        message: msg,
        recipeContext: recipe,
        currentStep: stepIdx + 1,
        history: nextHistory,
        language: lang,
      });
      setMessages((prev) => [...prev, { role: 'assistant', text: res.reply }]);
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'assistant', text: `Error: ${err.message}` }]);
    } finally {
      setSending(false);
    }
  };

  const startVoiceAsk = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return;
    const rec = new SpeechRec();
    rec.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    rec.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript;
      if (transcript) setInput(transcript);
    };
    rec.start();
  };

  return (
    <div>
      <header className="hero-header">
        <div className="hero-badge">
          <ChefHat size={14} />
          <span>{t.cookgpt.badge}</span>
        </div>
        <h1>{t.cookgpt.title}</h1>
        <p>{t.cookgpt.subtitle}</p>
      </header>

      <div className="cookgpt-grid">
        {/* Left: Step-by-Step Cooking Mode + Timer + Checklist */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="panel-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '1.35rem' }}>{recipe.name}</h2>
              <span className="meta-pill">
                {t.cookgpt.stepLabel} {stepIdx + 1} {t.cookgpt.of} {steps.length}
              </span>
            </div>

            <div className="progress-bar-bg">
              <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
            </div>

            <div
              style={{
                padding: 20,
                borderRadius: 16,
                background: 'var(--warm-cream)',
                border: '1px solid var(--border-warm)',
                marginBottom: 18,
              }}
            >
              <p style={{ fontSize: '1.08rem', fontWeight: 600, marginBottom: 8 }}>
                {currentStep.instruction}
              </p>
              {currentStep.tip && (
                <p style={{ fontSize: '0.88rem', color: 'var(--olive-dark)' }}>
                  💡 {currentStep.tip}
                </p>
              )}
            </div>

            {/* Timer */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 16px',
                borderRadius: 14,
                background: 'var(--mustard-soft)',
                marginBottom: 18,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '1.15rem' }}>
                <Clock size={18} />
                <span>{formatTime(secondsLeft)}</span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn-olive" onClick={() => setTimerRunning((r) => !r)}>
                  {timerRunning ? <Pause size={14} /> : <Play size={14} />}
                  <span>{timerRunning ? t.cookgpt.pauseTimer : t.cookgpt.startTimer}</span>
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => {
                    setTimerRunning(false);
                    setSecondsLeft((currentStep?.timerMinutes || 3) * 60);
                  }}
                >
                  <RotateCcw size={14} />
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between' }}>
              <button
                type="button"
                className="btn-outline"
                disabled={stepIdx === 0}
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              >
                <ChevronLeft size={16} /> {t.cookgpt.prevStep}
              </button>

              <button
                type="button"
                className="btn-outline"
                onClick={() => sendMessage(`${t.cookgpt.askAboutStep}: "${currentStep.instruction}"`)}
              >
                <HelpCircle size={16} /> {t.cookgpt.askAboutStep}
              </button>

              <button
                type="button"
                className="btn-primary"
                style={{ padding: '10px 18px' }}
                disabled={stepIdx >= steps.length - 1}
                onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
              >
                {t.cookgpt.nextStep} <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div className="panel-card">
            <h3 style={{ marginBottom: 12 }}>{t.cookgpt.checklist}</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(recipe.ingredients || []).map((ing, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setChecked((c) => ({ ...c, [idx]: !c[idx] }))}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: '1px solid var(--border-warm)',
                    background: 'var(--warm-cream)',
                    cursor: 'pointer',
                    textDecoration: checked[idx] ? 'line-through' : 'none',
                    opacity: checked[idx] ? 0.6 : 1,
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                    {checked[idx] ? <CheckSquare size={16} color="var(--olive)" /> : <Square size={16} />}
                    {ing.item}
                  </span>
                  <span style={{ color: 'var(--olive-dark)', fontSize: '0.88rem' }}>{ing.quantity}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Conversational AI Companion */}
        <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', height: '620px' }}>
          <h3 style={{ marginBottom: 12 }}>{t.cookgpt.chatTitle}</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
            {t.cookgpt.quickTips.map((q, i) => (
              <button
                key={i}
                type="button"
                className="btn-outline"
                style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                onClick={() => sendMessage(q)}
              >
                {q}
              </button>
            ))}
          </div>

          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              padding: 12,
              borderRadius: 14,
              background: 'var(--warm-cream)',
              border: '1px solid var(--border-warm)',
              marginBottom: 12,
            }}
          >
            {messages.map((m, i) => (
              <div
                key={i}
                style={{
                  alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '85%',
                  padding: '10px 14px',
                  borderRadius: 14,
                  background: m.role === 'user' ? 'var(--terracotta)' : 'var(--warm-cream-soft)',
                  color: m.role === 'user' ? '#fff' : 'var(--text-primary)',
                  border: m.role === 'user' ? 'none' : '1px solid var(--border-warm)',
                  fontSize: '0.92rem',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {m.text}
              </div>
            ))}
            {sending && <div style={{ fontSize: '0.85rem', color: 'var(--olive)' }}>CookGPT is thinking...</div>}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <input
              className="text-area-input"
              style={{ minHeight: 'auto', padding: '10px 14px' }}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
              placeholder={t.cookgpt.chatPlaceholder}
            />
            <button type="button" className="btn-outline" onClick={startVoiceAsk} title={t.cookgpt.voiceAsk}>
              <Mic size={16} />
            </button>
            <button type="button" className="btn-primary" style={{ padding: '10px 18px' }} onClick={() => sendMessage()}>
              <Send size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
