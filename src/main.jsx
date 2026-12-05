import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { processImage, similarity } from './image';
import { getSamples, saveSamples } from './db';
import './style.css';

function App() {
  const [samples, setSamples] = useState([]), [name, setName] = useState(''), [kind, setKind] = useState('Normal');
  const [files, setFiles] = useState([]), [query, setQuery] = useState(null), [result, setResult] = useState(null);
  const [notice, setNotice] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false), [inputKey, setInputKey] = useState(0);
  useEffect(() => { getSamples().then(setSamples).catch(e => setError(e.message)); }, []);
  const writers = new Set(samples.map(s => s.name.trim().toLowerCase())).size;
  async function enroll(e) {
    e.preventDefault(); setError(''); setNotice('');
    if (!name.trim() || !files.length) { setError('Enter a writer name and choose at least one photo.'); return; }
    setBusy(true);
    try {
      const processed = [];
      for (const file of files) processed.push({ ...(await processImage(file)), name: name.trim(), kind });
      await saveSamples(processed); setSamples(await getSamples()); setNotice(`${processed.length} ${processed.length === 1 ? 'sample' : 'samples'} saved for ${name.trim()}.`); setName(''); setFiles([]); setInputKey(k => k + 1);
    } catch (e) { setError(e.message || 'Could not process the image.'); } finally { setBusy(false); }
  }
  async function find(e) {
    e.preventDefault(); setError(''); setNotice(''); setResult(null);
    if (!samples.length) { setError('No writers enrolled yet. Add a writer and a handwriting sample first.'); return; }
    if (!query) { setError('Choose a handwriting photo to find a writer.'); return; }
    setBusy(true);
    try {
      const image = await processImage(query);
      const matches = samples.map(sample => ({ sample, score: similarity(image.features, sample.features) })).sort ( (a, b) => b.score - a.score);
      setResult({ image, ...matches[0] });
    } catch (e) { setError(e.message || 'Could not process the image.'); } finally { setBusy(false); }
  }
  return <><header className="topbar"><a className="brand" href="#top"><span className="brand-icon">âœ³</span><span>Script<span>ID</span></span></a><div className="top-right"><span className="status-dot"/> BROWSER-BASED DEMO</div></header>
    <main id="top"><section className="hero"><div className="hero-copy"><div className="eyebrow"><span/> AUTOMATIC EXAMINATION OF NORMAL AND MODIFIED HANDWRITING DATA FOR PERSON IDENTIFICATION</div><h1>Every hand has<br/><em>a story.</em></h1><p>Explore how handwriting patterns can help identify a writer. Enroll a few samples, then see whose writing comes closest.</p><div className="hero-actions"><a className="button primary" href="#add">Get started <span>â†—</span></a><a className="text-link" href="#find">Try identification <span>â†“</span></a></div></div><div className="hero-art" aria-hidden="true"><div className="art-label">A STUDY IN THE DETAILS <span>01 / 02</span></div><div className="paper"><div className="paper-top">WRITING SAMPLE <span>âœ³</span></div><div className="script">The quick brown fox<br/>jumps over the lazy dog.</div><div className="paper-line"/><div className="paper-bottom">A unique mark, in every stroke. <span>â†—</span></div></div><div className="art-foot"><span>OBSERVE THE PATTERN</span><span>âœ³ &nbsp; MADE TO BE CURIOUS</span></div></div></section>
    <div className="stats"><div><strong>{String(writers).padStart(2, '0')}</strong><span>ENROLLED WRITERS</span></div><div><strong>{String(samples.length).padStart(2, '0')}</strong><span>SAVED SAMPLES</span></div><p><span className="lock">â—ˆ</span> Your samples stay in this browser.</p></div>
    {(error || notice) && <div className={`alert ${error ? 'error' : ''}`} role="alert">{error || notice}<button type="button" aria-label="Dismiss message" onClick={() => { setError(''); setNotice(''); }}>Ã—</button></div>}
    <section className="workspace" id="add"><div className="section-intro"><div className="section-number">01 <span>/ ENROLL</span></div><h2>Add a writer<span>.</span></h2><p>Start a reference library by adding handwriting samples. You can add more photos for the same writer anytime.</p></div><form className="card" onSubmit={enroll}><div className="card-head"><div><h3>Writer details</h3><p>Build your handwriting library</p></div><span className="card-icon">âœŽ</span></div><label htmlFor="name">WRITER NAME</label><input id="name" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Alex Morgan" maxLength="100"/><fieldset><legend>HANDWRITING TYPE</legend><div className="choices">{['Normal', 'Modified'].map(k => <label className={`choice ${kind === k ? 'selected' : ''}`} key={k}><input type="radio" name="kind" checked={kind === k} onChange={() => setKind(k)}/><span className="radio"/><span><b>{k}</b><small>{k === 'Normal' ? 'Natural handwriting' : 'Intentionally changed'}</small></span></label>)}</div></fieldset><label htmlFor="samples">HANDWRITING PHOTOS</label><label className="upload" htmlFor="samples"><span className="upload-icon">â†‘</span><b>{files.length ? `${files.length} photo${files.length === 1 ? '' : 's'} selected` : 'Choose photos to upload'}</b><small>JPG, PNG or other image files Â· Multiple allowed</small></label><input key={inputKey} className="file-input" id="samples" type="file" accept="image/*" multiple onChange={e => setFiles(Array.from(e.target.files))}/><button className="button primary wide" disabled={busy}>{busy ? 'Processingâ€¦' : 'Save writer samples'} <span>â†’</span></button></form></section>
    <section className="workspace find-section" id="find"><div className="section-intro"><div className="section-number">02 <span>/ IDENTIFY</span></div><h2>Find a writer<span>.</span></h2><p>Upload a fresh handwriting photo and compare it against your saved samples.</p><div className="tip"><span>âœ³</span><div><b>A TIP FOR YOUR DEMO</b><p>Ask each writer to write the same sentence, and use a fresh photo for testing.</p></div></div></div><form className="card" onSubmit={find}><div className="card-head"><div><h3>Identify handwriting</h3><p>Compare a new sample</p></div><span className="card-icon">âŒ•</span></div><label htmlFor="query">TEST PHOTO</label><label className="upload query-upload" htmlFor="query"><span className="upload-icon">â†‘</span><b>{query ? query.name : 'Choose a photo to upload'}</b><small>Use a different photo from your reference samples</small></label><input className="file-input" id="query" type="file" accept="image/*" onChange={e => { setQuery(e.target.files[0] || null); setResult(null); }}/><button className="button primary wide" disabled={busy}>{busy ? 'Processingâ€¦' : 'Find closest writer'} <span>â†’</span></button><p className="card-note">The closest match is based on visual patterns, not a verified identity.</p></form></section>
    {result && <section className="results" aria-live="polite"><div className="results-heading"><div><div className="section-number">YOUR RESULTS <span>/ COMPARISON</span></div><h2>Hereâ€™s the closest match<span>.</span></h2></div><div className="match"><small>CLOSEST ENROLLED WRITER</small><strong>{result.sample.name}</strong><span>Similarity <b>{(result.score * 100).toFixed(1)}%</b> Â· {result.sample.kind} reference</span></div></div><div className="image-grid"><figure><div className="image-wrap"><img src={result.image.original} alt="Original test handwriting"/></div><figcaption><span>01</span><div><b>Original photo</b><small>Your uploaded test sample</small></div></figcaption></figure><figure><div className="image-wrap"><img src={result.image.cleaned} alt="Cleaned and normalized test handwriting"/></div><figcaption><span>02</span><div><b>Cleaned image</b><small>Cropped and normalized</small></div></figcaption></figure><figure><div className="image-wrap"><img src={result.sample.original} alt={`Matching reference handwriting by ${result.sample.name}`}/></div><figcaption><span>03</span><div><b>Matching reference</b><small>{result.sample.name} Â· {result.sample.kind}</small></div></figcaption></figure></div></section>}
    </main><footer><a className="brand" href="#top"><span className="brand-icon">âœ³</span><span>Script<span>ID</span></span></a><span>A LITTLE STUDY OF WHAT MAKES US UNIQUE.</span><span>MADE FOR EXPLORATION â†—</span></footer></>;
}
createRoot(document.getElementById('root')).render(<App/>);
