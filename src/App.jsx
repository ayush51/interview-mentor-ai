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
  const draftKey = `${problem.id}:${language}`;
  const code = drafts[draftKey] ?? problem.starter[language];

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
  }, [draftKey]);
  useEffect(() => setSeconds(0), [problem.id]);

  async function ask(mode) {
    if (busy) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(mode); setError('');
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
        {problems.map((p) => (
          <button key={p.id} className={p.id === problem.id ? 'active' : ''} onClick={() => setProblemId(p.id)}>
            <i className={`dot ${p.level}`} />{p.title}{solved[p.id] && <b aria-label="solved">✓</b>}
          </button>
        ))}
      </nav>

      <main>
        <section className="panel problem">
          <div className="tags"><span className={`tag ${problem.level}`}>{problem.level}</span><span className="tag">{problem.topic}</span></div>
          <h1>{problem.title}</h1>
          <p>{problem.prompt}</p>
          {problem.examples.map(([input, output]) => (
            <pre key={input}><em>Input</em> {input}{'\n'}<em>Output</em> {output}</pre>
          ))}
        </section>

        <section className="panel code">
          <div className="bar">
            <div className="segmented">
              {LANGUAGES.map(([id, name]) => (
                <button key={id} className={id === language ? 'active' : ''} onClick={() => setLanguage(id)}>{name}</button>
              ))}
            </div>
            <button className="ghost" onClick={reset}>Reset</button>
          </div>
          <Suspense fallback={<div className="editor loading">Loading editor…</div>}>
            <Editor key={draftKey} ref={editor} language={language} code={code} comments={review?.comments ?? []}
              onChange={(value) => setDrafts((d) => ({ ...d, [draftKey]: value }))} />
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
