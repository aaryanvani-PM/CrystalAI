import React, { useEffect, useState } from 'react';
import type { InterfaceModel } from '../../types/visualLab';
import { Metrics } from './Primitives';
const button = 'min-h-11 rounded-xl border border-zinc-700 px-3 py-2 text-sm text-zinc-200 hover:border-emerald-400 disabled:opacity-40';
const pane = 'rounded-xl border border-zinc-700/70 bg-zinc-950/50 p-4';
function Highlight({ text, terms }: { text: string; terms: string[] }) {
  if (!terms.length) return <>{text}</>;
  const escaped = terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return <>{text.split(new RegExp(`(${escaped.join('|')})`, 'gi')).map((part, i) => terms.some(term => term.toLowerCase() === part.toLowerCase()) ? <mark key={i} className="bg-amber-300/25 text-amber-100 rounded px-0.5">{part}</mark> : part)}</>;
}
export function InterfaceExploration({ model }: { model: InterfaceModel }) {
  const [choice, setChoice] = useState(0), [position, setPosition] = useState(0), [playing, setPlaying] = useState(false);
  const [query, setQuery] = useState(model.examples[0].input), [enabled, setEnabled] = useState(model.examples.map(() => true));
  const [request, setRequest] = useState(model.examples[0].input), [response, setResponse] = useState<{ status: number; body: string } | null>(null);
  const [origin, setOrigin] = useState(0), [cache, setCache] = useState<string | null>(null), [shown, setShown] = useState<string | null>(null), [hits, setHits] = useState(0), [misses, setMisses] = useState(0), [lastSource, setLastSource] = useState('No request yet');
  const selected = model.examples[choice], pieces = selected.output.match(/\S+\s*/g) || [];
  useEffect(() => {
    if (!playing || position >= pieces.length) { if (playing) setPlaying(false); return; }
    const timer = window.setInterval(() => setPosition(p => Math.min(pieces.length, p + 1)), 300);
    return () => window.clearInterval(timer);
  }, [playing, position, pieces.length]);
  const reset = () => { setPosition(0); setPlaying(false); setResponse(null); setCache(null); setShown(null); setHits(0); setMisses(0); setOrigin(0); setLastSource('No request yet'); setEnabled(model.examples.map(() => true)); setQuery(model.examples[0].input); setRequest(model.examples[0].input); setChoice(0); };
  if (model.lab === 'tokens') return <div className="space-y-4">
    <div className="flex flex-wrap gap-2">{model.examples.map((item, i) => <button type="button" key={i} aria-pressed={choice === i} className={button} onClick={() => { setChoice(i); setPosition(0); setPlaying(false); }}>{item.title}</button>)}</div>
    <div className={pane}><p className="text-xs text-zinc-400 mb-2">Prompt and context</p><p className="text-sm text-zinc-200 whitespace-pre-wrap">{selected.input}</p></div>
    <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-5 min-h-40"><p className="text-xs text-emerald-400 mb-4">Generated continuation · teaching example</p><p className="text-lg leading-loose text-zinc-100">{pieces.slice(0, position).map((part, i) => <span key={i} className={i === position - 1 ? 'bg-emerald-400/20 rounded' : ''}>{part}</span>)}<span className="inline-block w-0.5 h-5 align-middle bg-emerald-300 animate-pulse" /></p></div>
    <div className="flex flex-wrap gap-2"><button type="button" className={button} disabled={position >= pieces.length || playing} onClick={() => setPosition(p => p + 1)}>Next piece</button><button type="button" className={button} disabled={position >= pieces.length} onClick={() => setPlaying(p => !p)}>{playing ? 'Pause' : 'Play generation'}</button><button type="button" className={button} onClick={reset}>Reset generation</button></div>
    <div className="flex flex-wrap gap-1.5" aria-label="Continuation pieces">{pieces.map((part, i) => <span key={i} className={`border rounded-lg px-2 py-1 text-xs ${i < position ? 'border-emerald-500/50 text-emerald-200' : 'border-zinc-800 text-zinc-600'}`}>{part.trim()}</span>)}</div>
    <p className="text-xs text-zinc-400">Each new piece joins the context for the next step. This authored, word-level replay illustrates autoregressive generation; it does not call a model or display real token probabilities.</p>
  </div>;
  if (model.lab === 'retrieval') {
    const stops = new Set(['what', 'when', 'where', 'which', 'does', 'about', 'have', 'with', 'that', 'this', 'long', 'the', 'and', 'for', 'are', 'how', 'can']);
    const terms = [...new Set(query.toLowerCase().match(/[a-z0-9]+/g) || [])].filter(t => t.length > 2 && !stops.has(t));
    const ranked = model.examples.map((doc, i) => ({ ...doc, i, matches: terms.filter(term => `${doc.title} ${doc.output}`.toLowerCase().includes(term)) })).filter(doc => enabled[doc.i] && doc.matches.length).sort((a, b) => b.matches.length - a.matches.length);
    const best = ranked[0];
    return <div className="space-y-4">
      <label className="block text-sm text-zinc-300">Ask the local document collection<input aria-label="Search document collection" value={query} onChange={e => setQuery(e.target.value)} maxLength={400} className="block mt-2 w-full rounded-xl border border-zinc-700 bg-zinc-950 p-3 text-zinc-100" /></label>
      <div className="flex flex-wrap gap-2">{model.examples.map((doc, i) => <button type="button" key={i} className={button} onClick={() => setQuery(doc.input)}>{doc.title} question</button>)}</div>
      <div className="grid md:grid-cols-2 gap-4"><div className={pane}><p className="text-xs uppercase tracking-wide text-zinc-400 mb-3">Available documents</p>{model.examples.map((doc, i) => <label key={i} className="flex gap-3 py-3 border-t border-zinc-800 text-sm"><input type="checkbox" aria-label={`Include ${doc.title}`} checked={enabled[i]} onChange={e => setEnabled(old => old.map((value, index) => index === i ? e.target.checked : value))} className="accent-emerald-400 mt-1" /><span><strong className="text-zinc-200">{doc.title}</strong><span className="block text-xs text-zinc-400 mt-1">{doc.output}</span></span></label>)}</div>
        <div className="space-y-3"><div className={pane}><p className="text-xs text-amber-300 mb-3">Retrieved passage</p>{best ? <p className="text-sm leading-relaxed text-zinc-200"><Highlight text={best.output} terms={best.matches} /></p> : <p role="status" className="text-sm text-zinc-400">No enabled document matches the meaningful query terms.</p>}</div><div className="rounded-xl border border-emerald-500/25 bg-emerald-950/20 p-4"><p className="text-xs text-emerald-300 mb-2">Evidence available to the answer</p><p className="text-sm text-zinc-200">{best ? `Source: ${best.title}. The passage above can be supplied as context; the answer still needs checking.` : 'No supporting passage. The system should say what information is missing.'}</p></div></div></div>
      <p className="text-xs text-zinc-400">This working local search uses literal word matches to expose the retrieval step. Production RAG often uses embeddings and other ranking methods. Turning off a document removes its evidence; no answer-generation claim is made here.</p>
    </div>;
  }
  if (model.lab === 'api') return <div className="space-y-4">
    <form onSubmit={e => { e.preventDefault(); const match = model.examples.find(item => item.input.toLowerCase() === request.trim().toLowerCase()); setResponse(!request.trim() ? { status: 400, body: JSON.stringify({ error: `${model.inputLabel || 'Request value'} is required` }) } : match ? { status: 200, body: match.output } : { status: 404, body: '{"error":"No local fixture for that location"}' }); }} className="space-y-3">
      <label className="block text-sm text-zinc-300">{model.inputLabel || 'Request value'}<input aria-label="API request value" value={request} maxLength={100} onChange={e => setRequest(e.target.value)} className="block w-full mt-2 bg-zinc-950 border border-zinc-700 rounded-xl p-3" /></label>
      <div className="flex flex-wrap gap-2">{model.examples.map((item, i) => <button key={i} type="button" className={button} onClick={() => setRequest(item.input)}>{item.title}</button>)}<button type="submit" className={`${button} border-emerald-500/50 text-emerald-200`}>Send local request</button></div>
    </form>
    <div className="grid md:grid-cols-2 gap-4"><div className={pane}><p className="text-xs text-sky-300 mb-3">Request</p><pre className="text-sm text-zinc-200 whitespace-pre-wrap break-all">GET {model.endpoint || '/lookup'}?{model.parameter || 'value'}={encodeURIComponent(request)}</pre></div><div className={pane}><p className={`text-xs mb-3 ${response?.status === 200 ? 'text-emerald-300' : 'text-amber-300'}`}>{response ? `HTTP ${response.status} · simulated response` : 'Response appears after sending'}</p><pre aria-live="polite" className="whitespace-pre-wrap break-words text-sm text-zinc-200">{response?.body || '—'}</pre></div></div>
    <p className="text-xs text-zinc-400">A local mock API with named fixtures, not a network request. Try an empty value to inspect a validation error, or an unknown value to inspect missing data.</p>
  </div>;
  return <div className="space-y-4">
    <div className="flex flex-wrap gap-2"><button type="button" className={`${button} border-emerald-500/50`} onClick={() => { if (cache !== null) { setShown(cache); setHits(n => n + 1); setLastSource('Cache hit'); } else { const text = model.examples[origin].output; setCache(text); setShown(text); setMisses(n => n + 1); setLastSource('Origin fetch · copy saved'); } }}>Request page</button><button type="button" className={button} onClick={() => setOrigin(i => (i + 1) % model.examples.length)}>Update origin content</button><button type="button" className={button} onClick={() => { setCache(null); setLastSource('Cache invalidated'); }}>Invalidate cache</button><button type="button" className={button} onClick={reset}>Reset cache lab</button></div>
    <div className="rounded-xl border border-zinc-700 overflow-hidden"><div className="bg-zinc-800/70 px-4 py-2 text-xs text-zinc-400">example.test{model.endpoint || '/page'} · local browser response</div><div className="p-5 min-h-32 bg-zinc-950/40"><p role="status" className="text-xs text-emerald-300 mb-3">{lastSource}</p><p className="text-xl text-zinc-100 whitespace-pre-wrap">{shown || 'Request the page to load its content.'}</p></div></div>
    <div className="grid md:grid-cols-2 gap-3"><div className={pane}><p className="text-xs text-sky-300 mb-2">Current origin · {model.examples[origin].title}</p><p className="text-sm text-zinc-200">{model.examples[origin].output}</p></div><div className={pane}><p className="text-xs text-amber-300 mb-2">Stored cache copy</p><p className="text-sm text-zinc-200">{cache || 'Empty'}</p>{cache !== null && cache !== model.examples[origin].output && <p className="text-xs text-amber-300 mt-2">The saved copy differs from the origin. Request again to see the stale response, then invalidate it.</p>}</div></div>
    <Metrics items={[{ label: 'Requests', value: String(hits + misses) }, { label: 'Served from cache', value: String(hits) }, { label: 'Origin fetches', value: String(misses) }]} />
    <p className="text-xs text-zinc-400">A real local copy-and-reuse experiment. No expiry timer, network latency or server performance is modeled; invalidation is explicit.</p>
  </div>;
}
