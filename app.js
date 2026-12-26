// NCERT Atlas — Unified Static Study Platform (Local & Hosted)
(() => {
  const STAGES = ['Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Bridge', 'Class 11', 'Class 12'];
  const LANES = ['Maths', 'Physics', 'Chemistry', 'Biology'];
  const LANE_COLOR = { Maths: '#2563eb', Physics: '#7c3aed', Chemistry: '#d97706', Biology: '#059669' };
  const STATUS_CYCLE = ['none', 'learning', 'practiced', 'mastered'];
  const STATUS_LABEL = { none: 'To Study', learning: 'Learning', practiced: 'Practiced', mastered: 'Mastered' };

  let MANIFEST = null;
  let CH_GRAPH = null;
  let TOPIC_GRAPH = null;
  let noteCache = new Map();
  let libStage = 'Class 11';
  let libLane = 'All';
  let chPresets = new Set(['Maths', 'Physics', 'Chemistry', 'Biology']);
  let chSelected = null;
  let tgMode = 'topics';
  let tgLanes = new Set(['Maths', 'Physics', 'Chemistry', 'Biology']);
  let tgSelected = null;
  let tgQuery = '';

  const progKey = 'ncert_atlas_progress_v1';
  const loadProg = () => { try { return JSON.parse(localStorage.getItem(progKey) || '{}'); } catch { return {}; } };
  const saveProg = (p) => localStorage.setItem(progKey, JSON.stringify(p));
  const getStatus = (id) => loadProg()[id] || 'none';
  const cycleStatus = (id) => {
    const p = loadProg();
    const cur = p[id] || 'none';
    const next = STATUS_CYCLE[(STATUS_CYCLE.indexOf(cur) + 1) % STATUS_CYCLE.length];
    if (next === 'none') delete p[id]; else p[id] = next;
    saveProg(p);
    return next;
  };

  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // Theme
  if (localStorage.getItem('ncert_atlas_theme') === 'dark') document.body.classList.add('dark');
  document.getElementById('themeBtn').onclick = () => {
    document.body.classList.toggle('dark');
    localStorage.setItem('ncert_atlas_theme', document.body.classList.contains('dark') ? 'dark' : 'light');
  };

  // Mermaid init
  if (window.mermaid) mermaid.initialize({ startOnLoad: false, theme: 'default' });

  // Fullscreen Diagram Modal (shared)
  let mScale = 1, mFit = 1, mW = 800, mH = 500, mDrag = false, msx = 0, msy = 0, msl = 0, mst = 0;
  const diagModal = document.getElementById('diagModal');
  const dmBody = document.getElementById('dmBody');
  const dmInner = document.getElementById('dmInner');
  const mApply = () => {
    const s = dmInner.querySelector('svg');
    if (s) { s.style.width = Math.round(mW * mScale) + 'px'; s.style.height = Math.round(mH * mScale) + 'px'; }
    document.getElementById('dmRst').textContent = Math.round(mScale * 100) + '%';
  };
  document.getElementById('dmIn').onclick = () => { mScale = Math.min(5, +(mScale * 1.25).toFixed(2)); mApply(); };
  document.getElementById('dmOut').onclick = () => { mScale = Math.max(0.25, +(mScale / 1.25).toFixed(2)); mApply(); };
  document.getElementById('dmRst').onclick = () => { mScale = mFit; mApply(); };
  document.getElementById('dmClose').onclick = () => diagModal.classList.remove('open');
  diagModal.addEventListener('click', (e) => { if (e.target === diagModal) diagModal.classList.remove('open'); });
  dmBody.addEventListener('wheel', (e) => { e.preventDefault(); mScale = Math.max(0.25, Math.min(5, +(mScale * (e.deltaY < 0 ? 1.12 : 0.89)).toFixed(2))); mApply(); }, { passive: false });
  dmBody.addEventListener('mousedown', (e) => { mDrag = true; msx = e.clientX; msy = e.clientY; msl = dmBody.scrollLeft; mst = dmBody.scrollTop; });
  window.addEventListener('mouseup', () => { mDrag = false; });
  dmBody.addEventListener('mousemove', (e) => { if (!mDrag) return; dmBody.scrollLeft = msl - (e.clientX - msx); dmBody.scrollTop = mst - (e.clientY - msy); });
  function openDiagModal(svgHtml, vbW, vbH) {
    dmInner.innerHTML = svgHtml;
    mW = vbW || 800; mH = vbH || 500;
    const s = dmInner.querySelector('svg');
    if (s) { s.removeAttribute('width'); s.removeAttribute('height'); s.style.maxWidth = 'none'; s.style.display = 'block'; }
    diagModal.classList.add('open');
    mFit = Math.min(2.2, Math.max(0.5, Math.min((window.innerWidth - 80) / mW, (window.innerHeight - 110) / mH)));
    mScale = mFit;
    mApply();
  }

  // Data loaders
  async function ensureManifest() {
    if (!MANIFEST) MANIFEST = await (await fetch('./data/manifest.json')).json();
    return MANIFEST;
  }
  async function ensureChGraph() {
    if (!CH_GRAPH) CH_GRAPH = await (await fetch('./data/chapter-graph.json')).json();
    return CH_GRAPH;
  }
  async function ensureTopicGraph() {
    if (!TOPIC_GRAPH) TOPIC_GRAPH = await (await fetch('./data/topics-graph.json')).json();
    return TOPIC_GRAPH;
  }
  async function loadNoteData(id) {
    if (noteCache.has(id)) return noteCache.get(id);
    const d = await (await fetch(`./data/notes/${id}.json`)).json();
    noteCache.set(id, d);
    return d;
  }

  // Global Search (⌘K)
  const sm = document.getElementById('searchModal');
  const smIn = document.getElementById('smInput');
  const smRes = document.getElementById('smResults');
  async function openSearch() {
    await Promise.all([ensureManifest(), ensureTopicGraph()]);
    sm.classList.add('open');
    smIn.value = '';
    renderSearch('');
    setTimeout(() => smIn.focus(), 20);
  }
  function closeSearch() { sm.classList.remove('open'); }
  document.getElementById('searchBtn').onclick = openSearch;
  document.getElementById('smClose').onclick = closeSearch;
  sm.addEventListener('click', (e) => { if (e.target === sm) closeSearch(); });
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
    if (e.key === 'Escape') { closeSearch(); diagModal.classList.remove('open'); }
  });
  smIn.addEventListener('input', () => renderSearch(smIn.value.trim().toLowerCase()));
  function renderSearch(q) {
    const items = [];
    for (const n of MANIFEST.notes) {
      const hay = `${n.code} ${n.title} ${n.stage} ${n.lane}`.toLowerCase();
      if (!q || hay.includes(q)) items.push({ href: `#/note/${n.id}`, title: (n.code ? n.code + ' · ' : '') + n.title, tag: `${n.stage} · ${n.lane}` });
      if (items.length >= 18) break;
    }
    if (q && TOPIC_GRAPH) {
      for (const t of TOPIC_GRAPH.topics) {
        if (items.length >= 30) break;
        if (t.name.toLowerCase().includes(q)) items.push({ href: `#/topic-graph`, title: `Topic: ${t.name}`, tag: `${t.stage} · ${t.chCode}` });
      }
    }
    smRes.innerHTML = items.length
      ? items.map((x) => `<a class="sm-item" href="${x.href}" onclick="document.getElementById('searchModal').classList.remove('open')"><span>${esc(x.title)}</span><span class="sm-tag">${esc(x.tag)}</span></a>`).join('')
      : `<div style="padding:18px;text-align:center;color:var(--muted);font-size:13px">No matches for “${esc(q)}”.</div>`;
  }

  // Router
  function setActiveNav(route) {
    document.querySelectorAll('#mainNav a[data-route]').forEach((a) => a.classList.toggle('active', a.dataset.route === route));
  }

  async function router() {
    const hash = location.hash || '#/';
    const app = document.getElementById('app');
    if (hash === '#/' || hash === '' || hash === '#') {
      setActiveNav('home');
      await renderDashboard(app);
    } else if (hash.startsWith('#/library')) {
      setActiveNav('library');
      await renderLibrary(app, null);
    } else if (hash.startsWith('#/note/')) {
      setActiveNav('library');
      const id = hash.slice('#/note/'.length).split('?')[0];
      await renderLibrary(app, id);
    } else if (hash.startsWith('#/chapter-graph')) {
      setActiveNav('chapter-graph');
      await renderChapterGraph(app);
    } else if (hash.startsWith('#/topic-graph')) {
      setActiveNav('topic-graph');
      await renderTopicGraph(app);
    } else {
      setActiveNav('home');
      await renderDashboard(app);
    }
  }

  // ========== 1. DASHBOARD ==========
  async function renderDashboard(app) {
    await Promise.all([ensureManifest(), ensureTopicGraph()]);
    const chs = MANIFEST.notes.filter((n) => n.isChapter);
    const prog = loadProg();
    const mastered = chs.filter((c) => prog[c.id] === 'mastered').length;
    const inProg = chs.filter((c) => prog[c.id] === 'learning' || prog[c.id] === 'practiced').length;
    const pct = chs.length ? Math.round((mastered / chs.length) * 100) : 0;
    const circ = 2 * Math.PI * 44;
    const dashOffset = circ * (1 - pct / 100);

    const classCards = STAGES.map((st) => {
      const list = chs.filter((c) => c.stage === st);
      const done = list.filter((c) => prog[c.id] === 'mastered').length;
      const spct = list.length ? Math.round((done / list.length) * 100) : 0;
      return `<div class="class-card" data-jump-stage="${st}">
        <div class="cc-top"><span class="cc-title">${st}</span><span class="cc-count">${list.length} ch</span></div>
        <div class="prog-bar"><div class="prog-fill" style="width:${spct}%"></div></div>
        <div class="cc-foot"><span>${done} mastered</span><span>${spct}%</span></div>
      </div>`;
    }).join('');

    app.innerHTML = `<div class="dash">
      <section class="hero">
        <div>
          <div class="hero-kicker">Class 6 → 12 Connected Curriculum</div>
          <h1>Everything from foundations to mastery, in one atlas.</h1>
          <p>Browse all 247 NCERT chapters, trace 1,237 sub-topics forward and backward across grades, inspect zoomable diagrams, and build deep intuition with zero-gap Stage 0–5 lessons.</p>
          <div class="hero-actions">
            <a class="btn-primary" href="#/library">Open Library →</a>
            <a class="btn-ghost" href="#/topic-graph">Explore Topic Graph</a>
            <a class="btn-ghost" href="./pages/learn-phys11-ch3-1.html">Start Ch 3 Zero-Gap Lab</a>
          </div>
        </div>
        <div class="ring-card">
          <svg width="112" height="112" viewBox="0 0 112 112" style="display:block;margin:0 auto 6px">
            <circle cx="56" cy="56" r="44" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="10"/>
            <circle cx="56" cy="56" r="44" fill="none" stroke="#34d399" stroke-width="10" stroke-linecap="round"
              stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dashOffset.toFixed(1)}" transform="rotate(-90 56 56)"/>
            <text x="56" y="61" text-anchor="middle" fill="#fff" font-size="22" font-weight="800">${pct}%</text>
          </svg>
          <div style="font-size:13px;font-weight:700">${mastered} / ${chs.length} Mastered</div>
          <div style="font-size:11px;color:rgba(255,255,255,0.72);margin-top:2px">${inProg} in progress · saved locally</div>
        </div>
      </section>

      <div class="kpi-row">
        <div class="kpi"><div class="kpi-val">${chs.length}</div><div class="kpi-lbl">NCERT Chapters (6 → 12)</div></div>
        <div class="kpi"><div class="kpi-val">${TOPIC_GRAPH.topics.length.toLocaleString()}</div><div class="kpi-lbl">Extracted Sub-Topics</div></div>
        <div class="kpi"><div class="kpi-val">36</div><div class="kpi-lbl">Shared Atomic Concepts</div></div>
        <div class="kpi"><div class="kpi-val">${TOPIC_GRAPH.topicEdges.length.toLocaleString()}</div><div class="kpi-lbl">Cross-Grade Topic Links</div></div>
      </div>

      <div class="section-title"><span>Featured Zero-Gap Flow · Class 11 Physics Ch 3 (Motion in a Plane)</span></div>
      <div class="flow-grid">
        <a class="flow-card" style="border-top-color:#4f46e5" href="./pages/blueprint-phys11-ch3.html">
          <div class="flow-step">Stage 0 · Map</div>
          <div class="flow-name">Zero-Gap Blueprint</div>
          <div class="flow-desc">4-sheet System DAG &amp; 12 atomic prerequisite rungs.</div>
        </a>
        <a class="flow-card" style="border-top-color:#2563eb" href="./pages/learn-phys11-ch3-1.html">
          <div class="flow-step">Stage 1–3 · Unit 3.1</div>
          <div class="flow-name">Vectors Deep Guide</div>
          <div class="flow-desc">6 white A4 sheets, 305 KaTeX formulas, 6 problems.</div>
        </a>
        <a class="flow-card" style="border-top-color:#059669" href="./pages/learn-phys11-ch3-2.html">
          <div class="flow-step">Stage 1–3 · Unit 3.2–3.3</div>
          <div class="flow-name">Projectiles Guide</div>
          <div class="flow-desc">Zero-skip T, H, R proofs, parabola &amp; cliff launch.</div>
        </a>
        <a class="flow-card" style="border-top-color:#d97706" href="./pages/notes-phys11-ch3.html">
          <div class="flow-step">Stage 4 · Paper</div>
          <div class="flow-name">Loose Paper Notes</div>
          <div class="flow-desc">2 dotted blank-paper sheets to copy straight onto paper.</div>
        </a>
        <a class="flow-card" style="border-top-color:#0f172a" href="./pages/textbook-phys11-ch3.html">
          <div class="flow-step">Stage 4 · Print</div>
          <div class="flow-name">Editorial Textbook</div>
          <div class="flow-desc">6-page clean publication-ready print reference.</div>
        </a>
      </div>

      <div class="section-title"><span>Jump by Class (Live Progress)</span></div>
      <div class="class-grid">${classCards}</div>
    </div>`;

    app.querySelectorAll('[data-jump-stage]').forEach((el) => {
      el.onclick = () => { libStage = el.dataset.jumpStage; libLane = 'All'; location.hash = '#/library'; };
    });
  }

  // ========== 2. LIBRARY & READER ==========
  function preprocessMd(md) {
    md = md.replace(/^---\n[\s\S]*?\n---\n/, '');
    md = md.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, target, alias) => {
      const clean = target.split('#')[0].trim().replace(/\.md$/, '');
      const hit = MANIFEST.notes.find((n) => n.path === target.trim() || n.path === clean + '.md' || n.stem === clean.split('/').pop());
      const lbl = alias || clean.split('/').pop().replace(/^(Ch\d+|Bridge-\d+)-/, '').replace(/-/g, ' ');
      if (hit) return `<a class="wikilink" href="#/note/${hit.id}">${esc(lbl)}</a>`;
      return `<span class="wikilink" style="opacity:0.7">${esc(lbl)}</span>`;
    });
    // Basic callouts
    const lines = md.split('\n');
    const out = [];
    let i = 0;
    while (i < lines.length) {
      const m = lines[i].match(/^>\s*\[!([a-zA-Z]+)\]-?\s*(.*)$/);
      if (m) {
        const type = m[1].toLowerCase();
        const title = m[2] || type.toUpperCase();
        const body = [];
        i++;
        while (i < lines.length && lines[i].startsWith('>')) { body.push(lines[i].replace(/^>\s?/, '')); i++; }
        const cls = ['tip', 'warning'].includes(type) ? type : '';
        out.push(`<div class="callout ${cls}"><div class="callout-title">${title}</div>${marked.parse(body.join('\n'))}</div>`);
      } else { out.push(lines[i]); i++; }
    }
    return out.join('\n');
  }

  async function renderLibrary(app, noteId) {
    await ensureManifest();
    let active = noteId ? MANIFEST.notes.find((n) => n.id === noteId) : null;
    if (active && STAGES.includes(active.stage)) libStage = active.stage;
    if (!active) {
      const first = MANIFEST.notes.find((n) => n.stage === libStage && n.isChapter);
      if (first) active = first;
    }
    const stagePool = [...STAGES, 'Concepts', 'Threads'];
    const filtered = MANIFEST.notes.filter((n) => {
      if (libStage === 'Concepts') return n.stage === 'Concepts';
      if (libStage === 'Threads') return n.stage === 'Threads';
      return n.stage === libStage && n.isChapter && (libLane === 'All' || n.lane === libLane);
    });
    const idxInList = active ? filtered.findIndex((n) => n.id === active.id) : -1;
    const prev = idxInList > 0 ? filtered[idxInList - 1] : null;
    const next = idxInList >= 0 && idxInList < filtered.length - 1 ? filtered[idxInList + 1] : null;

    app.innerHTML = `<div class="reader-layout">
      <aside class="sidebar">
        <div class="sb-filters">
          <div class="chip-row">${stagePool.map((s) => `<button class="chip ${s === libStage ? 'active' : ''}" data-st="${s}">${s}</button>`).join('')}</div>
          ${STAGES.includes(libStage) ? `<div class="chip-row">${['All', ...LANES].map((l) => `<button class="chip ${l === libLane ? 'active' : ''}" data-ln="${l}">${l}</button>`).join('')}</div>` : ''}
        </div>
        <div class="sb-list">${filtered.map((n) => {
          const st = getStatus(n.id);
          return `<a class="sb-item ${active && n.id === active.id ? 'active' : ''}" href="#/note/${n.id}">
            <span class="st-dot ${st}"></span>
            <span>${n.code ? `<strong>${esc(n.code)}</strong> ` : ''}${esc(n.title)}</span>
          </a>`;
        }).join('')}</div>
      </aside>
      <div class="doc-scroll" id="docScroll"><div class="paper" id="paper">Loading note…</div></div>
      <aside class="toc-rail"><div class="toc-title">On this page</div><div id="tocList"></div></aside>
    </div>`;

    app.querySelectorAll('[data-st]').forEach((b) => b.onclick = () => { libStage = b.dataset.st; libLane = 'All'; renderLibrary(app, null); });
    app.querySelectorAll('[data-ln]').forEach((b) => b.onclick = () => { libLane = b.dataset.ln; renderLibrary(app, active ? active.id : null); });

    if (!active) return;
    const data = await loadNoteData(active.id);
    const paper = document.getElementById('paper');
    const st = getStatus(active.id);
    const blHtml = (data.backlinks || []).length
      ? `<div class="backlinks-box"><div class="bl-title">Connected Backlinks (${data.backlinks.length})</div><div class="bl-grid">${data.backlinks.map((b) => `<a class="bl-pill" href="#/note/${b.id}">${esc(b.stage)} · ${esc(b.title)}</a>`).join('')}</div></div>`
      : '';

    const ch3Links = data.path.includes('Ch03-Motion-in-a-Plane.md')
      ? `<div class="callout tip"><div class="callout-title">Guided Stage 0–4 Interactive Pages Available</div>
         <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">
           <a class="bl-pill" href="./pages/blueprint-phys11-ch3.html">0. Zero-Gap Map</a>
           <a class="bl-pill" href="./pages/learn-phys11-ch3-1.html">1a. Vectors (6 Sheets)</a>
           <a class="bl-pill" href="./pages/learn-phys11-ch3-2.html">1b. Projectiles (5 Sheets)</a>
           <a class="bl-pill" href="./pages/notes-phys11-ch3.html">2. Loose Paper Notes</a>
           <a class="bl-pill" href="./pages/textbook-phys11-ch3.html">3. Editorial Textbook</a>
         </div></div>`
      : '';

    paper.innerHTML = `<div class="paper-meta">
        <span><strong>${esc(data.stage)}</strong> · ${esc(data.lane)} ${data.code ? `· ${esc(data.code)}` : ''}</span>
        <button class="status-btn ${st}" id="stBtn">${STATUS_LABEL[st]}</button>
      </div>
      ${ch3Links}
      <div id="mdBody">${marked.parse(preprocessMd(data.content))}</div>
      ${blHtml}
      <div class="doc-foot-nav">
        ${prev ? `<a href="#/note/${prev.id}">← ${esc(prev.code)} ${esc(prev.title)}</a>` : '<span></span>'}
        ${next ? `<a href="#/note/${next.id}">${esc(next.code)} ${esc(next.title)} →</a>` : '<span></span>'}
      </div>`;

    document.getElementById('stBtn').onclick = () => {
      const nextSt = cycleStatus(active.id);
      const btn = document.getElementById('stBtn');
      btn.className = `status-btn ${nextSt}`;
      btn.textContent = STATUS_LABEL[nextSt];
      const activeDot = app.querySelector(`.sb-item.active .st-dot`);
      if (activeDot) activeDot.className = `st-dot ${nextSt}`;
    };

    // Build TOC
    const toc = document.getElementById('tocList');
    const hs = paper.querySelectorAll('#mdBody h2, #mdBody h3');
    toc.innerHTML = '';
    hs.forEach((h, i) => {
      const id = 'sec-' + i;
      h.id = id;
      const a = document.createElement('a');
      a.className = 'toc-link';
      a.style.paddingLeft = h.tagName === 'H3' ? '14px' : '6px';
      a.textContent = h.textContent;
      a.onclick = (e) => { e.preventDefault(); h.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
      toc.appendChild(a);
    });

    // Render KaTeX
    if (window.renderMathInElement) {
      renderMathInElement(paper, {
        delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }],
        throwOnError: false,
      });
    }

    // Render Zoomable Mermaid Diagrams with auto-fit
    const mBlocks = paper.querySelectorAll('pre code.language-mermaid');
    for (const block of mBlocks) {
      const code = block.textContent;
      const wrap = document.createElement('div');
      wrap.className = 'mermaid-wrap';
      const bar = document.createElement('div');
      bar.className = 'mermaid-bar';
      bar.innerHTML = '<span>Diagram · drag to pan · Ctrl+scroll to zoom</span><div><button class="mz-out">−</button><button class="mz-rst">Fit</button><button class="mz-in">+</button><button class="mz-full">⛶ Fullscreen</button></div>';
      const stage = document.createElement('div');
      stage.className = 'mermaid-stage';
      const div = document.createElement('div');
      div.className = 'mermaid';
      div.textContent = code;
      stage.appendChild(div);
      wrap.append(bar, stage);
      block.parentElement.replaceWith(wrap);
      try {
        await mermaid.run({ nodes: [div] });
        const svg = div.querySelector('svg');
        if (svg) {
          const vb = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
          const vbW = (vb.length === 4 && vb[2] > 0) ? vb[2] : 800;
          const vbH = (vb.length === 4 && vb[3] > 0) ? vb[3] : 500;
          svg.removeAttribute('width'); svg.removeAttribute('height');
          svg.style.maxWidth = 'none'; svg.style.display = 'block'; svg.style.margin = '0 auto';
          const fit = Math.min(1.15, Math.max(0.45, Math.max(320, (stage.clientWidth || 680) - 32) / vbW));
          let sc = fit;
          const apply = () => { svg.style.width = Math.round(vbW * sc) + 'px'; svg.style.height = Math.round(vbH * sc) + 'px'; bar.querySelector('.mz-rst').textContent = Math.round(sc * 100) + '%'; };
          apply();
          bar.querySelector('.mz-in').onclick = () => { sc = Math.min(4, +(sc * 1.25).toFixed(2)); apply(); };
          bar.querySelector('.mz-out').onclick = () => { sc = Math.max(0.25, +(sc / 1.25).toFixed(2)); apply(); };
          bar.querySelector('.mz-rst').onclick = () => { sc = fit; apply(); };
          bar.querySelector('.mz-full').onclick = () => openDiagModal(svg.outerHTML, vbW, vbH);
          stage.addEventListener('wheel', (e) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); sc = Math.max(0.25, Math.min(4, +(sc * (e.deltaY < 0 ? 1.12 : 0.89)).toFixed(2))); apply(); } }, { passive: false });
          let dr = false, sx = 0, sy = 0, sl = 0, st = 0;
          stage.addEventListener('mousedown', (e) => { dr = true; sx = e.clientX; sy = e.clientY; sl = stage.scrollLeft; st = stage.scrollTop; stage.classList.add('grabbing'); });
          window.addEventListener('mouseup', () => { dr = false; stage.classList.remove('grabbing'); });
          stage.addEventListener('mousemove', (e) => { if (!dr) return; stage.scrollLeft = sl - (e.clientX - sx); stage.scrollTop = st - (e.clientY - sy); });
        }
      } catch {}
    }
    document.getElementById('docScroll').scrollTop = 0;
  }

  // ========== 3. CHAPTER GRAPH (247 CLEAN CHAPTERS) ==========
  async function renderChapterGraph(app) {
    await ensureChGraph();
    app.innerHTML = `<div class="graph-shell">
      <div class="graph-bar">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <strong style="font-size:13.5px;color:var(--heading)">Chapter Progression Graph (247 Chapters)</strong>
          <span class="sm-tag">0 Topic Leaks · Accurate Bio/Chem/Phys Lanes</span>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          ${LANES.map((l) => `<button class="chip ${chPresets.has(l) ? 'active' : ''}" data-cl="${l}">${l}</button>`).join('')}
          <button class="chip" id="cgMP">M+P</button>
          <button class="chip" id="cgPCM">PCM</button>
          <button class="chip" id="cgAll">All PCMB</button>
        </div>
      </div>
      <div class="graph-main no-ins"><div class="graph-canvas" id="cgCanvas"></div></div>
    </div>`;

    const draw = () => {
      const colW = 228, leftPad = 92, rowH = 50;
      const pos = {};
      let curY = 44, bands = '', cards = '';
      const counts = Object.fromEntries(STAGES.map((s) => [s, 0]));
      for (const lane of LANES) {
        if (!chPresets.has(lane)) continue;
        const laneNodes = CH_GRAPH.nodes.filter((n) => n.lane === lane);
        const byS = Object.fromEntries(STAGES.map((s) => [s, []]));
        laneNodes.forEach((n) => { if (byS[n.stage]) byS[n.stage].push(n); });
        const maxR = Math.max(1, ...STAGES.map((s) => byS[s].length));
        const lh = maxR * rowH + 18;
        bands += `<div class="g-lane-lbl" style="top:${curY}px;height:${lh}px;color:${LANE_COLOR[lane]};border-color:${LANE_COLOR[lane]}">${lane}</div>`;
        STAGES.forEach((s, ci) => {
          counts[s] += byS[s].length;
          byS[s].forEach((n, ri) => {
            const x = leftPad + ci * colW + 8, y = curY + 8 + ri * rowH;
            pos[n.path] = { x, y, w: 204, h: 42, n };
          });
        });
        curY += lh;
      }
      const tw = leftPad + STAGES.length * colW + 24;
      const th = curY + 24;
      const head = `<div class="g-stage-head" style="width:${tw}px"><div style="width:${leftPad}px;flex-shrink:0;text-align:center;font-size:10px;color:#64748b;font-weight:700">SUBJECT</div>${STAGES.map((s) => `<div class="g-stage-cell">${s} (${counts[s]})</div>`).join('')}</div>`;
      const allEdges = [...CH_GRAPH.edges, ...CH_GRAPH.synergy.map(([a, b]) => ({ from: a, to: b, cross: true }))];
      let svg = `<svg width="${tw}" height="${th}" style="position:absolute;inset:0;pointer-events:none">`;
      allEdges.forEach((e) => {
        const p1 = pos[e.from], p2 = pos[e.to];
        if (!p1 || !p2) return;
        const hit = chSelected && (e.from === chSelected || e.to === chSelected);
        if (chSelected && !hit) return;
        const x1 = p1.x + p1.w, y1 = p1.y + p1.h / 2, x2 = p2.x, y2 = p2.y + p2.h / 2;
        const stroke = hit ? (e.cross ? '#d97706' : (e.to === chSelected ? '#16a34a' : '#2563eb')) : (e.cross ? 'rgba(217,119,6,0.28)' : 'rgba(100,116,139,0.16)');
        svg += `<path d="M ${x1} ${y1} C ${x1 + 45} ${y1}, ${x2 - 45} ${y2}, ${x2} ${y2}" stroke="${stroke}" stroke-width="${hit ? 2.4 : 1.1}"${e.cross ? ' stroke-dasharray="5,4"' : ''} fill="none"/>`;
      });
      svg += '</svg>';

      const conn = new Set();
      if (chSelected) { conn.add(chSelected); allEdges.forEach((e) => { if (e.from === chSelected || e.to === chSelected) { conn.add(e.from); conn.add(e.to); } }); }
      Object.values(pos).forEach(({ x, y, w, h, n }) => {
        const cls = 'g-card' + (chSelected ? (n.path === chSelected ? ' sel' : (conn.has(n.path) ? ' up' : ' dim')) : '');
        cards += `<div class="${cls}" data-p="${n.path}" data-id="${n.id}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;border-left-color:${LANE_COLOR[n.lane]}">
          <div style="font-size:9.5px;color:#64748b;font-weight:700">${esc(n.code)}</div>
          <div style="font-size:11px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(n.title)}</div>
        </div>`;
      });
      const canvas = document.getElementById('cgCanvas');
      canvas.innerHTML = `<div style="position:relative;width:${tw}px;height:${th}px">${head}${bands}${svg}${cards}</div>`;
      canvas.querySelectorAll('.g-card').forEach((el) => {
        el.onclick = () => { chSelected = chSelected === el.dataset.p ? null : el.dataset.p; draw(); };
        el.ondblclick = () => { location.hash = `#/note/${el.dataset.id}`; };
      });
    };

    app.querySelectorAll('[data-cl]').forEach((b) => b.onclick = () => {
      const l = b.dataset.cl;
      if (chPresets.has(l) && chPresets.size > 1) chPresets.delete(l); else chPresets.add(l);
      renderChapterGraph(app);
    });
    document.getElementById('cgMP').onclick = () => { chPresets = new Set(['Maths', 'Physics']); renderChapterGraph(app); };
    document.getElementById('cgPCM').onclick = () => { chPresets = new Set(['Maths', 'Physics', 'Chemistry']); renderChapterGraph(app); };
    document.getElementById('cgAll').onclick = () => { chPresets = new Set(LANES); renderChapterGraph(app); };
    draw();
  }

  // ========== 4. PER-GRADE TOPIC & HYBRID GRAPH ==========
  async function renderTopicGraph(app) {
    await ensureTopicGraph();
    const tById = new Map(TOPIC_GRAPH.topics.map((t) => [t.id, t]));
    app.innerHTML = `<div class="graph-shell">
      <div class="graph-bar">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <strong style="font-size:13.5px;color:var(--heading)">Per-Grade Topic Map</strong>
          <div class="mode-switch">
            <button class="mode-btn ${tgMode === 'topics' ? 'active' : ''}" id="tgTopics">Topics Only</button>
            <button class="mode-btn ${tgMode === 'hybrid' ? 'active' : ''}" id="tgHybrid">Hybrid (Chapters + Topics)</button>
          </div>
          <span class="sm-tag">${TOPIC_GRAPH.topics.length} topics · ${TOPIC_GRAPH.topicEdges.length} links</span>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
          <input id="tgQ" type="search" value="${esc(tgQuery)}" placeholder="Filter topic…" style="border:1px solid var(--border-strong);border-radius:6px;padding:4px 8px;font-size:11.8px;width:150px;background:var(--surface);color:var(--heading)" />
          ${LANES.map((l) => `<button class="chip ${tgLanes.has(l) ? 'active' : ''}" data-tl="${l}">${l}</button>`).join('')}
        </div>
      </div>
      <div class="graph-main">
        <div class="graph-canvas" id="tgCanvas"></div>
        <aside class="graph-ins" id="tgIns"><div class="ins-card"><h4>How to Use</h4><div style="line-height:1.5">Click any topic to trace <strong>upstream prerequisites (green)</strong>, <strong>next grades (blue)</strong>, and <strong>cross-subject bridges (gold)</strong>.<br/><br/>Switch between <strong>Topics Only</strong> and <strong>Hybrid (Chapters + Topics)</strong> anytime.</div></div></aside>
      </div>
    </div>`;

    const draw = () => {
      const colW = 228, leftPad = 92;
      const tPos = {};
      let curY = 44, bands = '', content = '';
      const up = new Set(), down = new Set(), cross = new Set();
      if (tgSelected) {
        TOPIC_GRAPH.topicEdges.forEach((e) => {
          if (e.to === tgSelected) (e.cross ? cross : up).add(e.from);
          if (e.from === tgSelected) (e.cross ? cross : down).add(e.to);
        });
      }
      const counts = Object.fromEntries(STAGES.map((s) => [s, 0]));
      for (const lane of LANES) {
        if (!tgLanes.has(lane)) continue;
        const laneStart = curY;
        let maxH = 80;
        STAGES.forEach((stage, ci) => {
          const x = leftPad + ci * colW + 8;
          let y = curY + 10;
          if (tgMode === 'topics') {
            const list = TOPIC_GRAPH.topics.filter((t) => t.lane === lane && t.stage === stage);
            counts[stage] += list.length;
            for (const t of list) {
              const mq = !tgQuery || t.name.toLowerCase().includes(tgQuery) || t.chLabel.toLowerCase().includes(tgQuery);
              let cls = 'g-card';
              if (tgSelected) cls += t.id === tgSelected ? ' sel' : (cross.has(t.id) ? ' cross' : (up.has(t.id) ? ' up' : (down.has(t.id) ? ' down' : ' dim')));
              else if (!mq) cls += ' dim';
              tPos[t.id] = { x, y, w: 208, h: 29 };
              content += `<div class="${cls}" data-tid="${t.id}" title="${esc(stage + ' · ' + t.chCode + ' ' + t.chLabel + ' — ' + t.name)}" style="left:${x}px;top:${y}px;width:208px;height:29px;border-left-color:${LANE_COLOR[lane]};display:flex;justify-content:space-between;align-items:center;gap:4px;padding:2px 6px"><span style="font-size:10.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(t.name)}</span><span style="font-size:9px;color:#64748b;font-weight:700">${esc(t.chCode)}</span></div>`;
              y += 33;
            }
          } else {
            const chs = TOPIC_GRAPH.chapters.filter((c) => c.lane === lane && c.stage === stage);
            for (const ch of chs) {
              const ts = ch.topicIds.map((id) => tById.get(id)).filter(Boolean);
              counts[stage] += ts.length;
              const cm = !tgQuery || ch.label.toLowerCase().includes(tgQuery) || ts.some((t) => t.name.toLowerCase().includes(tgQuery));
              const hasHit = !tgSelected || ts.some((t) => t.id === tgSelected || up.has(t.id) || down.has(t.id) || cross.has(t.id));
              const bcls = 'ch-box' + ((tgSelected && !hasHit) || (!tgSelected && !cm) ? ' dim' : '');
              let inner = `<div class="ch-hd" data-nid="${ch.noteId}"><span>${esc(ch.code)} · ${esc(ch.label)}</span><span style="color:#64748b">${ts.length}</span></div>`;
              let ty = y + 25;
              for (const t of ts) {
                let tc = 'ch-tp';
                if (tgSelected) tc += t.id === tgSelected ? ' sel' : (cross.has(t.id) ? ' cross' : (up.has(t.id) ? ' up' : (down.has(t.id) ? ' down' : ' dim')));
                tPos[t.id] = { x: x + 5, y: ty, w: 202, h: 24 };
                inner += `<div class="${tc}" data-tid="${t.id}" style="border-left-color:${LANE_COLOR[lane]}">${esc(t.name)}</div>`;
                ty += 27;
              }
              const bh = 28 + ts.length * 27;
              content += `<div class="${bcls}" style="left:${x}px;top:${y}px;height:${bh}px;border-top-color:${LANE_COLOR[lane]}">${inner}</div>`;
              y += bh + 10;
            }
          }
          maxH = Math.max(maxH, y - curY + 14);
        });
        bands += `<div class="g-lane-lbl" style="top:${laneStart}px;height:${maxH}px;color:${LANE_COLOR[lane]};border-color:${LANE_COLOR[lane]}">${lane}</div>`;
        curY += maxH;
      }
      const tw = leftPad + STAGES.length * colW + 24;
      const th = curY + 24;
      const head = `<div class="g-stage-head" style="width:${tw}px"><div style="width:${leftPad}px;flex-shrink:0;text-align:center;font-size:10px;color:#64748b;font-weight:700">SUBJECT</div>${STAGES.map((s) => `<div class="g-stage-cell">${s} (${counts[s]})</div>`).join('')}</div>`;
      let svg = `<svg width="${tw}" height="${th}" style="position:absolute;inset:0;pointer-events:none">`;
      TOPIC_GRAPH.topicEdges.forEach((e) => {
        const p1 = tPos[e.from], p2 = tPos[e.to];
        if (!p1 || !p2) return;
        const hit = tgSelected && (e.from === tgSelected || e.to === tgSelected);
        if (tgSelected && !hit) return;
        const x1 = p1.x + p1.w, y1 = p1.y + p1.h / 2, x2 = p2.x, y2 = p2.y + p2.h / 2;
        const dx = Math.min(75, Math.abs(x2 - x1) * 0.45);
        const stroke = hit ? (e.cross ? '#d97706' : (e.to === tgSelected ? '#16a34a' : '#2563eb')) : (e.cross ? 'rgba(217,119,6,0.08)' : 'rgba(71,85,105,0.065)');
        svg += `<path d="M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}" stroke="${stroke}" stroke-width="${hit ? 2.4 : 0.85}"${e.cross ? ' stroke-dasharray="4,3"' : ''} fill="none"/>`;
      });
      svg += '</svg>';

      const cv = document.getElementById('tgCanvas');
      cv.innerHTML = `<div style="position:relative;width:${tw}px;height:${th}px">${head}${bands}${svg}${content}</div>`;
      cv.querySelectorAll('[data-tid]').forEach((el) => el.onclick = (ev) => { ev.stopPropagation(); tgSelected = tgSelected === el.dataset.tid ? null : el.dataset.tid; draw(); renderIns(); });
      cv.querySelectorAll('[data-nid]').forEach((el) => el.onclick = (ev) => { ev.stopPropagation(); if (el.dataset.nid) location.hash = `#/note/${el.dataset.nid}`; });
    };

    const renderIns = () => {
      const ins = document.getElementById('tgIns');
      if (!tgSelected) return;
      const t = tById.get(tgSelected);
      const up = TOPIC_GRAPH.topicEdges.filter((e) => e.to === tgSelected);
      const down = TOPIC_GRAPH.topicEdges.filter((e) => e.from === tgSelected);
      const fmt = (e, oid) => { const o = tById.get(oid); return `<div class="rel-item" data-jump="${o.id}"><strong>${e.cross ? '⚡ ' : ''}${esc(o.name)}</strong><small>${o.stage} · ${o.lane} · ${o.chCode}</small></div>`; };
      ins.innerHTML = `<div class="ins-card"><div style="font-size:10px;font-weight:700;color:${LANE_COLOR[t.lane]};text-transform:uppercase">${t.stage} · ${t.lane} · ${t.chCode}</div><div style="font-size:15px;font-weight:700;margin:3px 0">${esc(t.name)}</div><div style="font-size:11.5px;color:var(--muted);margin-bottom:8px">${esc(t.chLabel)}</div><a class="chip active" style="text-decoration:none" href="#/note/${t.noteId}">Open Chapter Note →</a></div>` +
        `<div class="ins-card"><h4>Prerequisites (${up.length})</h4>${up.length ? up.map((e) => fmt(e, e.from)).join('') : '<span style="color:var(--muted)">Foundation topic</span>'}</div>` +
        `<div class="ins-card"><h4>Unlocks Next (${down.length})</h4>${down.length ? down.map((e) => fmt(e, e.to)).join('') : '<span style="color:var(--muted)">Capstone topic</span>'}</div>`;
      ins.querySelectorAll('[data-jump]').forEach((el) => el.onclick = () => { tgSelected = el.dataset.jump; draw(); renderIns(); });
    };

    document.getElementById('tgTopics').onclick = () => { tgMode = 'topics'; renderTopicGraph(app); };
    document.getElementById('tgHybrid').onclick = () => { tgMode = 'hybrid'; renderTopicGraph(app); };
    document.getElementById('tgQ').addEventListener('input', (e) => { tgQuery = e.target.value.trim().toLowerCase(); draw(); });
    app.querySelectorAll('[data-tl]').forEach((b) => b.onclick = () => {
      const l = b.dataset.tl;
      if (tgLanes.has(l) && tgLanes.size > 1) tgLanes.delete(l); else tgLanes.add(l);
      renderTopicGraph(app);
    });
    draw();
  }

  window.addEventListener('hashchange', router);
  router();
})();
