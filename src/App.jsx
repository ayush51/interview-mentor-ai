import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { problems } from './problems.js';

const Editor = lazy(() => import('./Editor.jsx'));
const LANGUAGES = [['python', 'Python'], ['java', 'Java'], ['cpp', 'C++']];
const VERDICTS = { correct: 'Correct', close: 'Almost there', needs_work: 'Needs work', incomplete: 'Incomplete' };
const KINDS = { bug: 'Bug', improve: 'Improve', good: 'Good' };

const load = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
function useStored(key, fallback) {
  const [value, setValue] = useState(() => load(key, fallback));
  useEffect(() => localStorage.setItem(key, JSON.stringify(value)), [key, value]);
  return [value, setValue];
}

const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export default function App() {
  const [problemId, setProblemId] = useStored('im.problem', problems[0].id);
  const [language, setLanguage] = useStored('im.language', 'python');
  const [drafts, setDrafts] = useStored('im.drafts', {});
  const [solved, setSolved] = useStored('im.solved', {});
  const problem = problems.find((p) => p.id === problemId) || problems[0];
  const index = problems.indexOf(problem);
  const draftKey = `${problem.id}:${language}`;
  const code = drafts[draftKey] ?? problem.starter[language];

  const [live, setLive] = useStored('im.live', true);
  const [tip, setTip] = useState(null);
  const typed = useRef(null);
  const liveTimer = useRef(null);
  const liveRequest = useRef(null);
  const lastLive = useRef(0);
  const [review, setReview] = useState(null);
  const [hints, setHints] = useState([]);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [seconds, setSeconds] = useState(0);
  const editor = useRef(null);
  const request = useRef(null);

  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [problem.id]);

  // Feedback belongs to one problem and language, so drop it (and any pending request) on switch.
  useEffect(() => {
    request.current?.abort();
    setReview(null); setHints([]); setError(''); setBusy('');
    stopLive();
  }, [draftKey]);
  useEffect(() => setSeconds(0), [problem.id]);

  function stopLive() {
    clearTimeout(liveTimer.current);
    liveRequest.current?.abort();
    typed.current = null;
    setTip(null);
  }

  // Checks the code shortly after a new line is finished, at most once every 6 seconds.
  function onType(value) {
    setDrafts((d) => ({ ...d, [draftKey]: value }));
    const lines = value.split('\n').length;
    const finishedLine = lines > (typed.current ?? code.split('\n').length);
    typed.current = lines;
    // With a tip on screen, any edit re-checks so a fixed mistake does not leave a stale tip.
    if (!live || (!finishedLine && !liveTimer.current && !tip)) return;
    clearTimeout(liveTimer.current);
    const wait = Math.max(900, 6000 - (Date.now() - lastLive.current));
    liveTimer.current = setTimeout(() => checkLive(value), wait);
  }

  async function checkLive(value) {
    liveTimer.current = null;
    lastLive.current = Date.now();
    liveRequest.current?.abort();
    const controller = new AbortController();
    liveRequest.current = controller;
    try {
      const response = await fetch('/api/review', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'live', problemId: problem.id, language, code: value }),
      });
      if (!response.ok) return; // Live tips are optional, so failures stay quiet.
      const data = await response.json();
      setTip(data.tip && data.line > 0 ? { line: data.line, text: data.tip } : null);
    } catch {
      // Aborted or offline.
    }
  }

  async function ask(mode) {
    if (busy) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(mode); setError('');
    stopLive();
    try {
      const response = await fetch('/api/review', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, problemId: problem.id, language, code, previousHints: hints }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Something went wrong. Try again.');
      if (mode === 'hint') setHints((h) => [...h, data.hint]);
      else {
        setReview(data);
        if (data.verdict === 'correct') setSolved((s) => ({ ...s, [problem.id]: true }));
      }
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message);
    }
    if (request.current === controller) setBusy('');
  }

  const onKeyDown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); ask('review'); }
  };
  const reset = () => {
    setDrafts(({ [draftKey]: _, ...rest }) => rest);
    setReview(null);
    stopLive();
  };

  return (
    <div className="app" onKeyDownCapture={onKeyDown}>
      <header>
        <div className="brand"><img src="/favicon.svg" alt="" />InterviewMentor <span>AI</span></div>
        <div className="meta">
          <span>{Object.keys(solved).length} of {problems.length} solved</span>
          <span className="timer">{clock(seconds)}</span>
          <a href="https://github.com/ayush51/interview-mentor-ai" target="_blank" rel="noreferrer">GitHub</a>
        </div>
      </header>

      <nav aria-label="Problems">
        <button disabled={index === 0} onClick={() => setProblemId(problems[index - 1].id)}>← Previous</button>
        <select aria-label="Choose a problem" value={problem.id} onChange={(e) => setProblemId(e.target.value)}>
          {['Easy', 'Medium', 'Hard'].map((level) => (
            <optgroup key={level} label={level}>
              {problems.filter((p) => p.level === level).map((p) => (
                <option key={p.id} value={p.id}>{solved[p.id] ? '✓ ' : ''}{p.title}</option>
              ))}
            </optgroup>
          ))}
        </select>
        <button disabled={index === problems.length - 1} onClick={() => setProblemId(problems[index + 1].id)}>Next →</button>
      </nav>

      <main>
        <section className="panel problem">
          <div className="tags"><span className={`tag ${problem.level}`}>{problem.level}</span><span className="tag">{problem.topic}</span></div>
          <h1>{problem.title}</h1>
          <p>{problem.prompt}</p>
          {problem.examples.map(([input, output]) => (
            <pre key={input}><em>Input</em> {input}{'\n'}<em>Output</em> {output}</pre>
          ))}
          <h2 className="constraints">Constraints</h2>
          <ul>{problem.constraints.map((c) => <li key={c}><code>{c}</code></li>)}</ul>
        </section>

        <section className="panel code">
          <div className="bar">
            <div className="segmented">
              {LANGUAGES.map(([id, name]) => (
                <button key={id} className={id === language ? 'active' : ''} onClick={() => setLanguage(id)}>{name}</button>
              ))}
            </div>
            <label className="live">
              <input type="checkbox" checked={live} onChange={(e) => { setLive(e.target.checked); stopLive(); }} />
              Live tips
            </label>
            <button className="ghost" onClick={reset}>Reset</button>
          </div>
          <Suspense fallback={<div className="editor loading">Loading editor…</div>}>
            <Editor key={draftKey} ref={editor} language={language} code={code} comments={review?.comments ?? []}
              tip={tip} onCloseTip={() => setTip(null)} onChange={onType} />
          </Suspense>
          <div className="bar actions">
            <span className="shortcut">⌘/Ctrl + Enter to review</span>
            <button className="secondary" disabled={!!busy} onClick={() => ask('hint')}>{busy === 'hint' ? 'Thinking…' : 'Hint'}</button>
            <button className="primary" disabled={!!busy} onClick={() => ask('review')}>{busy === 'review' ? 'Reviewing…' : 'Review my code'}</button>
          </div>
        </section>

        <aside className="panel feedback" aria-live="polite">
          <h2>Interviewer</h2>
          {error && <div className="error">{error}</div>}
          {!review && !hints.length && !error && (
            <p className="muted">Write your solution, then ask for a review. If you're stuck, take a hint first. You get guidance, not the answer.</p>
          )}
          {review && (
            <>
              <div className={`verdict ${review.verdict}`}>{VERDICTS[review.verdict]}</div>
              <p>{review.summary}</p>
              <div className="complexity"><div><small>Time</small>{review.time}</div><div><small>Space</small>{review.space}</div></div>
              {review.comments.map((c, i) => (
                <button key={i} className={`comment ${c.kind}`} onClick={() => editor.current?.goTo(c.line)}>
                  <small>Line {c.line} · {KINDS[c.kind]}</small>{c.text}
                </button>
              ))}
              <div className="followup"><small>Follow-up question</small>{review.followUp}</div>
            </>
          )}
          {hints.map((h, i) => <div key={i} className="hint"><small>Hint {i + 1}</small>{h}</div>)}
        </aside>
      </main>
    </div>
  );
}
