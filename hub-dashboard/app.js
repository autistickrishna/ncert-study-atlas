(() => {
  const STAGES = ['Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Bridge', 'Class 11', 'Class 12'];
  const LANES = ['Maths', 'Physics', 'Chemistry', 'Biology'];

  const FALLBACK_GRADES = [
    { stage: 'Class 6', total: 22, byLane: { Maths: 10, Physics: 6, Chemistry: 1, Biology: 5 } },
    { stage: 'Class 7', total: 27, byLane: { Maths: 15, Physics: 6, Chemistry: 3, Biology: 3 } },
    { stage: 'Class 8', total: 26, byLane: { Maths: 13, Physics: 6, Chemistry: 3, Biology: 4 } },
    { stage: 'Class 9', total: 24, byLane: { Maths: 12, Physics: 6, Chemistry: 4, Biology: 2 } },
    { stage: 'Class 10', total: 27, byLane: { Maths: 14, Physics: 4, Chemistry: 4, Biology: 5 } },
    { stage: 'Bridge', total: 15, byLane: { Maths: 5, Physics: 3, Chemistry: 4, Biology: 3 } },
    { stage: 'Class 11', total: 56, byLane: { Maths: 14, Physics: 14, Chemistry: 9, Biology: 19 } },
    { stage: 'Class 12', total: 50, byLane: { Maths: 13, Physics: 14, Chemistry: 10, Biology: 13 } },
  ];

  const CHECKLIST_ITEMS = [
    { id: 'c1', text: 'Polish the raw > [!tip] marker inside the Vertical Thread callout card.' },
    { id: 'c2', text: 'Fix top-scroll placement of the Maths lane label inside the Per-Grade Topic Graph.' },
    { id: 'c3', text: 'Clean raw LaTeX command names (e.g. sqrt2, overline9) in extracted topic titles.' },
    { id: 'c4', text: 'Build Stage 0–4 guided lessons for Class 11 Physics Ch 3 Units 3.4–3.5 (River–Boat, Rain–Umbrella & UCM).' },
    { id: 'c5', text: 'Add a one-command rebuild script to re-compile Obsidian vault edits into site/data/.' },
    { id: 'c6', text: 'Add JSON export/import backup for browser localStorage mastery progress.' },
  ];

  const KEY = 'ncert_atlas_hub_checklist_v1';
  const loadChk = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
  const saveChk = (obj) => localStorage.setItem(KEY, JSON.stringify(obj));

  function renderGrades(rows) {
    const grid = document.getElementById('gradeGrid');
    grid.innerHTML = rows.map((r) => {
      const pills = LANES
        .filter((l) => (r.byLane[l] || 0) > 0)
        .map((l) => `<span class="sp ${l}">${l} ${r.byLane[l]}</span>`)
        .join('');
      return `<div class="grade-card">
        <div class="grade-top"><strong>${r.stage}</strong><span>${r.total} chapters</span></div>
        <div class="subj-pills">${pills}</div>
      </div>`;
    }).join('');
  }

  function renderChecklist() {
    const state = loadChk();
    const el = document.getElementById('checklist');
    let doneCount = 0;
    el.innerHTML = CHECKLIST_ITEMS.map((item) => {
      const checked = Boolean(state[item.id]);
      if (checked) doneCount += 1;
      return `<label class="chk-item ${checked ? 'done' : ''}">
        <input type="checkbox" data-id="${item.id}" ${checked ? 'checked' : ''} />
        <span>${item.text}</span>
      </label>`;
    }).join('');
    document.getElementById('chkCount').textContent = `${doneCount} / ${CHECKLIST_ITEMS.length} done`;
    el.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const next = loadChk();
        next[cb.dataset.id] = cb.checked;
        saveChk(next);
        renderChecklist();
      });
    });
  }

  async function hydrateStats() {
    try {
      const [mRes, tRes] = await Promise.all([
        fetch('../data/manifest.json'),
        fetch('../data/topics-graph.json'),
      ]);
      if (mRes.ok) {
        const manifest = await mRes.json();
        const chapters = (manifest.notes || []).filter((n) => n.isChapter);
        const concepts = (manifest.notes || []).filter((n) => n.stage === 'Concepts');
        document.getElementById('stCh').textContent = chapters.length.toLocaleString();
        document.getElementById('stCo').textContent = concepts.length.toLocaleString();
        const rows = STAGES.map((stage) => {
          const list = chapters.filter((c) => c.stage === stage);
          const byLane = {};
          list.forEach((c) => { byLane[c.lane] = (byLane[c.lane] || 0) + 1; });
          return { stage, total: list.length, byLane };
        });
        renderGrades(rows);
      }
      if (tRes.ok) {
        const tg = await tRes.json();
        document.getElementById('stTp').textContent = (tg.topics || []).length.toLocaleString();
        document.getElementById('stLk').textContent = (tg.topicEdges || []).length.toLocaleString();
      }
    } catch {
      renderGrades(FALLBACK_GRADES);
    }
  }

  renderGrades(FALLBACK_GRADES);
  renderChecklist();
  hydrateStats();
})();
