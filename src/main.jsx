import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const sample = {
  detectedChapter: 'Sample: Cell — The Unit of Life',
  overview: 'This is a preview of the kind of structured study material Nova AI creates after processing a supported YouTube lecture. Paste a real lecture link to generate notes from its captions.',
  estimatedLectureCoverage: 'Demo content only',
  topicMap: [
    { topic: 'Cell theory and basic cell structure', priority: 'High', timestamp: '04:20', whyImportant: 'Foundational idea connecting cell structure and function.' },
    { topic: 'Prokaryotic vs eukaryotic cells', priority: 'High', timestamp: '18:35', whyImportant: 'Compare organization, nucleus and membrane-bound organelles.' },
    { topic: 'Cell organelles and their functions', priority: 'High', timestamp: '32:10', whyImportant: 'Know structure-function relationships and distinguishing features.' },
    { topic: 'Ribosomes and endomembrane system', priority: 'Medium', timestamp: '48:05', whyImportant: 'Understand protein synthesis and coordinated transport.' }
  ],
  completeNotes: [
    { heading: '1. Cell: basic idea', points: ['The cell is the basic structural and functional unit of living organisms.', 'Cells differ in size, shape and internal organization according to their functions.', 'Cell theory is a foundation for understanding continuity of life.'] },
    { heading: '2. Prokaryotic and eukaryotic organization', points: ['Prokaryotic cells do not have a membrane-bound nucleus.', 'Eukaryotic cells have a membrane-bound nucleus and specialized organelles.', 'Use a comparison table while revising: nucleus, DNA organization, ribosomes and organelles.'] },
    { heading: '3. Organelles', points: ['Relate every organelle to its main function rather than memorizing names alone.', 'Pay attention to structure-function pairs, exceptions and diagram labels.', 'Cross-check detailed facts and terminology with your current NCERT textbook.'] }
  ],
  mustRemember: ['Learn definitions precisely in your own words.', 'Compare similar structures in a two-column table.', 'Revise diagrams with labels and functions.'],
  formulasAndReactions: [], diagramChecklist: ['Label a typical prokaryotic cell.', 'Label a typical plant and animal cell.'],
  commonConfusions: [{ confusion: 'Treating all cells as having the same internal organization.', correct: 'Compare prokaryotic and eukaryotic cells carefully.' }],
  revisionChecklist: ['Can I define the key terms?', 'Can I compare the major categories?', 'Can I explain the function of each named structure?'],
  practiceQuestions: [{ question: 'Which revision method best helps distinguish two similar cell structures?', options: ['A. Memorize names only', 'B. Compare structure and function', 'C. Skip diagrams', 'D. Study only headings'], answer: 'B', explanation: 'A structure-function comparison helps separate similar terms and their roles.' }],
  coverageGaps: ['This is sample preview material, not extracted from a real lecture.'],
  disclaimer: 'Demo only. Verify facts and syllabus coverage with the current NCERT textbook and official NEET syllabus.'
};

function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('nova-theme') || 'dark');
  const [subject, setSubject] = useState('Biology');
  const [url, setUrl] = useState('');
  const [chapter, setChapter] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [tab, setTab] = useState('notes');
  const [saved, setSaved] = useState(() => JSON.parse(localStorage.getItem('nova-saved') || '[]'));
  const [historyOpen, setHistoryOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('nova-theme', theme); }, [theme]);
  useEffect(() => { localStorage.setItem('nova-saved', JSON.stringify(saved)); }, [saved]);

  const currentNotes = result?.notes;
  const videoLink = result?.videoId ? `https://www.youtube.com/watch?v=${result.videoId}` : '';
  const totalTopics = currentNotes?.topicMap?.length || 0;
  const highTopics = currentNotes?.topicMap?.filter(x => x.priority === 'High').length || 0;

  async function analyze(e) {
    e.preventDefault(); setError(''); setResult(null);
    if (!/^https?:\/\/(www\.)?(youtube\.com|youtu\.be)/i.test(url.trim())) { setError('Enter a valid YouTube video link.'); return; }
    setBusy(true);
    try {
      const response = await fetch('/api/analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: url.trim(), subject, chapter: chapter.trim() }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not analyze this lecture.');
      setResult(data); setTab('notes');
    } catch (err) { setError(err.message || 'Something went wrong.'); }
    finally { setBusy(false); }
  }

  function saveNotes() {
    if (!currentNotes) return;
    const item = { id: Date.now(), title: currentNotes.detectedChapter || 'NEET notes', subject, videoLink, notes: currentNotes, savedAt: new Date().toISOString() };
    setSaved(old => [item, ...old.filter(x => x.videoLink !== videoLink)].slice(0, 30));
  }
  function loadSaved(item) { setResult({ notes: item.notes, videoId: item.videoLink?.split('v=')[1] || '' }); setSubject(item.subject); setHistoryOpen(false); setTab('notes'); }
  function downloadNotes() {
    if (!currentNotes) return;
    const n = currentNotes;
    const lines = [`# ${n.detectedChapter}`, `Subject: ${subject}`, '', n.overview || '', '', '## Topic map', ...(n.topicMap || []).map(t => `- [${t.priority}] ${t.topic} (${t.timestamp}) — ${t.whyImportant}`), '', '## Complete notes', ...(n.completeNotes || []).flatMap(s => [`### ${s.heading}`, ...(s.points || []).map(p => `- ${p}`), '']), '## Must remember', ...(n.mustRemember || []).map(x => `- ${x}`), '## Formulas and reactions', ...(n.formulasAndReactions || []).map(x => `- ${x}`), '## Diagram checklist', ...(n.diagramChecklist || []).map(x => `- ${x}`), '## Common confusions', ...(n.commonConfusions || []).map(x => `- ${x.confusion} Correct: ${x.correct}`), '## Practice questions', ...(n.practiceQuestions || []).flatMap((q,i) => [`${i+1}. ${q.question}`, ...(q.options || []), `Answer: ${q.answer}`, q.explanation || '', '']), '## Coverage gaps', ...(n.coverageGaps || []).map(x => `- ${x}`), '', n.disclaimer || ''];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'nova-ai-neet-notes.md'; a.click(); URL.revokeObjectURL(a.href);
  }

  const demo = () => { setResult({ notes: sample, videoId: '' }); setSubject('Biology'); setTab('notes'); setError(''); };
  const n = currentNotes;

  return <div className="app-shell">
    <aside className={`sidebar ${mobileMenu ? 'mobile-open' : ''}`}>
      <a className="brand" href="#top"><span className="brand-mark">✦</span><span>NOVA<span className="brand-ai">AI</span><small>NEET STUDY SPACE</small></span></a>
      <div className="side-label">WORKSPACE</div>
      <button className="side-link active" onClick={() => { setResult(null); setMobileMenu(false); }}><span>⌂</span> Dashboard</button>
      <button className="side-link" onClick={() => { setHistoryOpen(true); setMobileMenu(false); }}><span>▤</span> My notes <span className="count">{saved.length}</span></button>
      <div className="side-label subject-label">SUBJECTS</div>
      {['Biology','Chemistry','Physics'].map((s,i)=><button key={s} className={`side-link ${subject===s?'subject-active':''}`} onClick={()=>{setSubject(s);setMobileMenu(false)}}><span className={`subject-dot dot-${i}`}></span>{s}</button>)}
      <div className="sidebar-bottom"><div className="mini-card"><div className="mini-spark">✧</div><b>Study smarter</b><p>Turn long lectures into structured revision notes.</p><button onClick={demo}>Explore sample notes ↗</button></div><div className="profile-row"><div className="avatar">N</div><div><b>NEET Learner</b><small>Free workspace</small></div><span className="online-dot"></span></div></div>
    </aside>
    <main className="main" id="top">
      <header className="topbar"><button className="mobile-toggle" onClick={()=>setMobileMenu(!mobileMenu)}>☰</button><div className="breadcrumb">Workspace <span>/</span> <b>Dashboard</b></div><div className="top-actions"><span className="free-pill"><i></i> Free access</span><button className="icon-btn" title="Toggle theme" onClick={()=>setTheme(theme==='dark'?'light':'dark')}>{theme==='dark'?'☼':'☾'}</button><div className="avatar small-avatar">N</div></div></header>
      <div className="content-wrap">
        <section className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line"></span> YOUR AI STUDY COMPANION</div><h1>Make every minute <span>count.</span></h1><p>Turn NEET one-shot lectures into complete, organized chapter notes.</p></div><div className="date-chip">✧ &nbsp; Learn with clarity</div></section>
        <section className="hero-grid">
          <div className="input-card"><div className="card-heading"><div><div className="step-label">START LEARNING <span>01</span></div><h2>Analyze a lecture</h2><p>Paste a YouTube one-shot link to create your study pack.</p></div><div className="youtube-icon">▶</div></div>
            <form onSubmit={analyze}>
              <label className="field-label">YOUTUBE VIDEO LINK</label><div className="url-input"><span>▶</span><input value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." aria-label="YouTube video URL"/><button type="button" className="clear-btn" onClick={()=>setUrl('')} aria-label="Clear link">×</button></div>
              <div className="field-grid"><div><label className="field-label">SUBJECT</label><select value={subject} onChange={e=>setSubject(e.target.value)}><option>Biology</option><option>Chemistry</option><option>Physics</option></select></div><div><label className="field-label">CHAPTER (OPTIONAL)</label><input className="chapter-input" value={chapter} onChange={e=>setChapter(e.target.value)} placeholder="e.g. Human Reproduction"/></div></div>
              {error && <div className="error-box">⚠ {error}</div>}
              <button className="analyze-btn" type="submit" disabled={busy || !url.trim()}>{busy?<><span className="spinner"></span> Analyzing lecture…</>:<>Generate my study notes <span>↗</span></>}</button>
              <div className="privacy-note"><span>♧</span> Only accessible captions are processed. No video download.</div>
            </form>
          </div>
          <div className="hero-side"><div className="orb-card"><div className="orb-glow"></div><div className="orb">✦</div><div className="orb-caption"><span>POWERED BY AI</span><b>Your lecture, made clear.</b><small>Understand the concepts. Focus on what matters.</small></div><div className="orb-stat"><b>01</b><span>LECTURE IN</span><i>→</i><b>∞</b><span>WAYS TO REVISE</span></div></div><div className="tip-card"><span className="tip-icon">✧</span><div><b>Study tip</b><p>Use the topic map to jump straight to the sections you need to revise.</p></div></div></div>
        </section>
        {n ? <section className="results-section" id="results"><div className="results-heading"><div><div className="eyebrow"><span className="eyebrow-line"></span> YOUR STUDY PACK</div><h2>{n.detectedChapter || 'Your chapter notes'}</h2><p>{subject} · {n.estimatedLectureCoverage || 'AI-generated notes'} {videoLink && <>· <a href={videoLink} target="_blank" rel="noreferrer">Open lecture ↗</a></>}</p></div><div className="result-actions"><button className="outline-btn" onClick={saveNotes}>＋ Save notes</button><button className="download-btn" onClick={downloadNotes}>↓ Export notes</button></div></div>
          <div className="stats-grid"><div className="stat-card"><span>TOPICS IDENTIFIED</span><b>{totalTopics}</b><small>From the lecture transcript</small></div><div className="stat-card"><span>HIGH PRIORITY</span><b>{highTopics}</b><small>Conceptually important topics</small></div><div className="stat-card"><span>SUBJECT</span><b className="stat-subject">{subject}</b><small>Selected study area</small></div></div>
          <div className="tab-bar">{[['notes','Complete notes'],['topics','Important topics'],['practice','Practice MCQs'],['revision','Quick revision']].map(([id,label])=><button key={id} className={tab===id?'selected':''} onClick={()=>setTab(id)}>{label}</button>)}</div>
          {tab==='notes' && <div className="notes-layout"><article className="notes-main"><div className="overview-box"><span className="overview-icon">✦</span><div><b>Chapter overview</b><p>{n.overview}</p></div></div>{(n.completeNotes||[]).map((section,i)=><section className="note-section" key={i}><h3>{section.heading}</h3><ul>{(section.points||[]).map((p,j)=><li key={j}>{p}</li>)}</ul></section>)}{(n.formulasAndReactions||[]).length>0&&<section className="note-section"><h3>Formulas & reactions</h3><ul>{n.formulasAndReactions.map((x,i)=><li key={i}>{x}</li>)}</ul></section>}</article><aside className="notes-aside"><div className="aside-box"><h3>Must remember</h3>{(n.mustRemember||[]).map((x,i)=><p className="check-line" key={i}><span>✓</span>{x}</p>)}</div><div className="aside-box"><h3>Diagram checklist</h3>{(n.diagramChecklist||[]).map((x,i)=><p className="check-line" key={i}><span>◇</span>{x}</p>)}</div><div className="aside-box"><h3>Coverage gaps</h3>{(n.coverageGaps||[]).map((x,i)=><p className="gap-line" key={i}>{x}</p>)}</div></aside></div>}
          {tab==='topics'&&<div className="topic-list">{(n.topicMap||[]).map((t,i)=><div className="topic-row" key={i}><div className="topic-number">{String(i+1).padStart(2,'0')}</div><div className="topic-info"><b>{t.topic}</b><p>{t.whyImportant}</p></div><span className={`priority ${t.priority?.toLowerCase()}`}>{t.priority}</span><span className="timestamp">{t.timestamp}</span></div>)}</div>}
          {tab==='practice'&&<div className="question-list">{(n.practiceQuestions||[]).map((q,i)=><Question key={i} q={q} index={i}/>)}</div>}
          {tab==='revision'&&<div className="revision-grid"><div className="aside-box"><h3>Quick revision checklist</h3>{(n.revisionChecklist||[]).map((x,i)=><p className="check-line" key={i}><span>□</span>{x}</p>)}</div><div className="aside-box"><h3>Common confusions</h3>{(n.commonConfusions||[]).map((x,i)=><div className="confusion" key={i}><b>{x.confusion}</b><p>{x.correct}</p></div>)}</div></div>}
          <div className="disclaimer">ⓘ {n.disclaimer || 'AI-generated study aid. Verify facts and syllabus coverage with the current NCERT textbook and official NEET syllabus.'}</div>
        </section> : <section className="empty-state"><div className="empty-icon">✧</div><div><b>Your study pack will appear here</b><p>Paste a lecture link above, or explore sample notes to see how Nova AI organizes a chapter.</p></div><button onClick={demo}>View sample notes ↗</button></section>}
        <footer className="footer"><span>✦ NOVA AI</span><span>Built for focused NEET preparation · AI can make mistakes; always verify with NCERT.</span></footer>
      </div>
    </main>
    {historyOpen&&<div className="drawer-backdrop" onClick={()=>setHistoryOpen(false)}><div className="history-drawer" onClick={e=>e.stopPropagation()}><div className="drawer-head"><div><span className="eyebrow">YOUR LIBRARY</span><h2>Saved notes</h2></div><button className="icon-btn" onClick={()=>setHistoryOpen(false)}>×</button></div>{saved.length===0?<div className="no-saved">No saved notes yet.<br/>Generate a study pack and tap “Save notes”.</div>:saved.map(item=><div className="saved-item" key={item.id}><div className="saved-subject">{item.subject}</div><b>{item.title}</b><small>{new Date(item.savedAt).toLocaleDateString()}</small><div className="saved-actions"><button onClick={()=>loadSaved(item)}>Open notes →</button><button onClick={()=>setSaved(old=>old.filter(x=>x.id!==item.id))}>Delete</button></div></div>)}</div></div>}
  </div>;
}
function Question({q,index}) { const [choice,setChoice]=useState(''); const [show,setShow]=useState(false); return <div className="question-card"><div className="question-top"><span>QUESTION {String(index+1).padStart(2,'0')}</span><span>NEET PRACTICE</span></div><h3>{q.question}</h3><div className="options">{(q.options||[]).map((o,i)=><button key={i} className={`${choice===o[0]?'chosen':''} ${show&&o[0]===q.answer?'correct':''}`} onClick={()=>{setChoice(o[0]);setShow(false)}}>{o}</button>)}</div><div className="question-bottom"><button disabled={!choice} onClick={()=>setShow(true)}>Check answer</button>{show&&<p className={choice===q.answer?'correct-text':'wrong-text'}>{choice===q.answer?'Correct!':'Not quite.'} {q.explanation}</p>}</div></div>; }

createRoot(document.getElementById('root')).render(<App/>);
