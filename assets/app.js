(function () {
  const CODES = window.CODES;
  const MCQ = window.MCQ;
  const KEYS = "ABCD";
  const view = document.getElementById("view");

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function load(key) {
    try { return JSON.parse(localStorage.getItem(key) || "{}"); } catch (e) { return {}; }
  }
  function save(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { }
  }
  const testStore = load("ccfat-test-v1");
  const pracStore = load("ccfat-practice-v1");

  const QUESTIONS = [];
  MCQ.forEach((t, ti) => {
    [["face", "FACE"], ["eth", "Ethnus"], ["extra", "Extra"]].forEach(([k, label]) => {
      (t[k] || []).forEach((q, i) => {
        QUESTIONS.push({ id: `${ti}-${k}-${i}`, ti, kind: k, label, q });
      });
    });
  });
  QUESTIONS.forEach((x, i) => (x.no = i + 1));

  /* ---------- sidebar ---------- */
  const modules = [];
  CODES.forEach(c => {
    let m = modules.find(x => x.name === c.module);
    if (!m) modules.push((m = { name: c.module, items: [] }));
    m.items.push(c);
  });

  function buildMenu(filter) {
    const f = (filter || "").trim().toLowerCase();
    document.getElementById("menu").innerHTML = modules.map(m => {
      const items = m.items.filter(c => !f || c.title.toLowerCase().includes(f) || String(c.n) === f);
      if (!items.length) return "";
      return `<div class="menu-group"><div class="menu-head">${esc(m.name)}</div>` +
        items.map(c => `<a class="menu-item" data-n="${c.n}" href="#/p/${c.n}"><span class="menu-num">${c.n}</span><span>${esc(c.title)}</span></a>`).join("") +
        `</div>`;
    }).join("") || `<div class="empty">No match</div>`;
    markActive();
  }

  function markActive() {
    const h = location.hash;
    document.querySelectorAll(".menu-item").forEach(a => a.classList.toggle("active", h === `#/p/${a.dataset.n}`));
    document.getElementById("testLink").classList.toggle("active", h.startsWith("#/test"));
  }

  function updateTestProgress() {
    const answered = QUESTIONS.filter(x => testStore[x.id] !== undefined).length;
    document.getElementById("testProgress").textContent =
      answered ? `${answered} / ${QUESTIONS.length} answered` : `${QUESTIONS.length} questions`;
  }

  document.getElementById("search").addEventListener("input", e => buildMenu(e.target.value));
  document.getElementById("menuToggle").addEventListener("click", () => document.body.classList.toggle("menu-open"));
  document.getElementById("scrim").addEventListener("click", () => document.body.classList.remove("menu-open"));

  /* ---------- helpers ---------- */
  function codeBlock(code, file) {
    const lines = code.split("\n").length;
    const gutter = Array.from({ length: lines }, (_, i) => i + 1).join("\n");
    return `<div class="card code-card">
      <div class="code-head"><span class="code-file">${esc(file)}</span><button class="copy-btn" data-copy>Copy</button></div>
      <div class="code"><div class="gutter">${gutter}</div><pre>${highlightJava(code)}</pre></div>
    </div>`;
  }

  function copyText(text, btn) {
    const done = () => { btn.textContent = "Copied"; setTimeout(() => (btn.textContent = "Copy"), 1400); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, () => fallback());
    } else fallback();
    function fallback() {
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (e) { }
      ta.remove();
    }
  }

  function setTitle(t) {
    document.getElementById("topbarTitle").textContent = t;
    document.title = t === "CC FAT Practice" ? t : `${t} · CC FAT Practice`;
  }

  /* ---------- home ---------- */
  function renderHome() {
    setTitle("CC FAT Practice");
    view.innerHTML = `
      <div class="eyebrow">CC FAT preparation</div>
      <h1>37 programs and 415 MCQs</h1>
      <p class="sub-h">Pick a program to see its code and try three predict-the-output questions, or start the full MCQ test.</p>
      <a class="cta" href="#/test">▶ Start MCQ test</a>
      <div class="home-grid">
        ${modules.map(m => `<div class="card home-mod"><h3>${esc(m.name)}</h3>
          ${m.items.map(c => `<a href="#/p/${c.n}"><span class="n">${c.n}</span>${esc(c.title)}</a>`).join("")}</div>`).join("")}
      </div>`;
  }

  /* ---------- program page ---------- */
  function renderProblem(n) {
    const c = CODES.find(x => x.n === n);
    if (!c) return renderHome();
    setTitle(`${c.n}. ${c.title}`);
    const prev = CODES.find(x => x.n === n - 1), next = CODES.find(x => x.n === n + 1);

    view.innerHTML = `
      <div class="eyebrow"><span class="pill">${c.n} / 37</span>${esc(c.module)}</div>
      <h1>${esc(c.title)}</h1>
      <div class="io-row">
        <div class="card io"><div class="io-label">Input format</div><div class="io-text">${esc(c.format)}</div></div>
        <div class="card io"><div class="io-label">Example input</div><pre>${esc(c.exIn)}</pre></div>
        <div class="card io"><div class="io-label">Output</div><pre>${esc(c.exOut)}</pre></div>
      </div>
      ${codeBlock(c.code, "Main.java")}
      <h2>Predict the output</h2>
      <p class="sub-h">Run the program in your head on each input, then pick an answer.</p>
      <div id="pqs"></div>
      <div class="pager">
        ${prev ? `<a href="#/p/${prev.n}"><span class="dir">← Previous</span>${prev.n}. ${esc(prev.title)}</a>` : "<span></span>"}
        ${next ? `<a class="next" href="#/p/${next.n}"><span class="dir">Next →</span>${next.n}. ${esc(next.title)}</a>` : `<a class="next" href="#/test"><span class="dir">Next →</span>Start MCQ test</a>`}
      </div>`;

    view.querySelector("[data-copy]").addEventListener("click", e => copyText(c.code, e.currentTarget));
    renderPractice(c);
  }

  function renderPractice(c) {
    const box = document.getElementById("pqs");
    box.innerHTML = c.practice.map((p, i) => {
      const id = `${c.n}-${i}`;
      const pick = pracStore[id];
      const done = pick !== undefined;
      const opts = p.options.map((o, j) => {
        let cls = "";
        if (done && j === p.answer) cls = "right";
        else if (done && j === pick) cls = "wrong";
        else if (done) cls = "dim";
        return `<button class="opt ${cls}" data-p="${i}" data-o="${j}" ${done ? "disabled" : ""}><span class="opt-key">${KEYS[j]}</span><span class="opt-text mono">${esc(o)}</span></button>`;
      }).join("");
      let fb = "";
      if (done) {
        const ok = pick === p.answer;
        fb = `<div class="feedback ${ok ? "ok" : "bad"}"><b>${ok ? "Correct." : `Not quite. The answer is ${KEYS[p.answer]}.`}</b><span class="why">${esc(p.why)}</span>
          <button class="link-btn" data-reset="${i}">Try again</button></div>`;
      }
      const ask = p.last ? "What is the last line printed?" : "What does the program print?";
      return `<div class="card pq">
        <div class="pq-top"><span class="pq-num">Question ${i + 1}</span></div>
        <pre class="pq-input">${esc(p.input === "" ? "(empty line)" : p.input)}</pre>
        <p class="pq-ask">${ask}</p>
        <div class="opts">${opts}</div>${fb}</div>`;
    }).join("");

    box.querySelectorAll("[data-o]").forEach(b => b.addEventListener("click", () => {
      pracStore[`${c.n}-${b.dataset.p}`] = +b.dataset.o;
      save("ccfat-practice-v1", pracStore);
      renderPractice(c);
    }));
    box.querySelectorAll("[data-reset]").forEach(b => b.addEventListener("click", () => {
      delete pracStore[`${c.n}-${b.dataset.reset}`];
      save("ccfat-practice-v1", pracStore);
      renderPractice(c);
    }));
  }

  /* ---------- MCQ test ---------- */
  let testTopic = "all";
  let resetArmed = false;

  function filtered() {
    return testTopic === "all" ? QUESTIONS : QUESTIONS.filter(x => x.ti === +testTopic);
  }
  function isRight(x, pick) { return x.q.a.includes(pick); }

  function renderTest(no) {
    setTitle("MCQ test");
    const list = filtered();
    if (!list.length) { view.innerHTML = `<div class="card empty">No questions for this topic.</div>`; return; }
    let cur = list.find(x => x.no === no) || list.find(x => testStore[x.id] === undefined) || list[0];

    const answered = list.filter(x => testStore[x.id] !== undefined);
    const right = answered.filter(x => isRight(x, testStore[x.id])).length;
    const wrong = answered.length - right;
    const pct = n => (100 * n / list.length).toFixed(2) + "%";

    const idx = list.indexOf(cur);
    const pick = testStore[cur.id];
    const done = pick !== undefined;
    const q = cur.q;
    const topicName = MCQ[cur.ti].name;
    const srcTag = cur.kind === "face"
      ? `<span class="tag face">FACE</span>`
      : `<span class="tag">${esc(cur.kind === "eth" ? (q.src || "Ethnus") : "Extra practice")}</span>`;

    const opts = q.o.map((o, j) => {
      let cls = "";
      if (done && q.a.includes(j)) cls = "right";
      else if (done && j === pick) cls = "wrong";
      else if (done) cls = "dim";
      return `<button class="opt ${cls}" data-o="${j}" ${done ? "disabled" : ""}><span class="opt-key">${KEYS[j]}</span><span class="opt-text">${esc(o)}</span></button>`;
    }).join("");

    let fb = "";
    if (done) {
      const ok = isRight(cur, pick);
      const ans = q.a.map(i => `${KEYS[i]}) ${esc(q.o[i])}`).join(" or ");
      fb = `<div class="feedback ${ok ? "ok" : "bad"}"><b>${ok ? "Correct." : "Wrong."}</b> Answer: ${ans}<span class="why">${esc(q.e)}</span>
        <button class="link-btn" data-retry>Try again</button></div>`;
    }

    const groups = [];
    list.forEach(x => {
      let g = groups.find(y => y.ti === x.ti);
      if (!g) groups.push((g = { ti: x.ti, items: [] }));
      g.items.push(x);
    });
    const panel = groups.map(g => `<div class="pgroup"><div class="pgroup-name">${g.ti + 1}. ${esc(MCQ[g.ti].name)}</div><div class="pgrid">` +
      g.items.map(x => {
        const p = testStore[x.id];
        let cls = p === undefined ? "" : isRight(x, p) ? "ok" : "bad";
        if (x === cur) cls += " cur";
        return `<button class="pn ${cls}" data-go="${x.no}" title="Q${x.no}">${x.no}</button>`;
      }).join("") + `</div></div>`).join("");

    view.innerHTML = `
      <div class="card test-bar">
        <div class="score">${right}<small>correct</small>&nbsp; ${wrong}<small>wrong</small>&nbsp; ${list.length - answered.length}<small>left</small></div>
        <div class="meter"><i class="g" style="width:${pct(right)}"></i><i class="r" style="width:${pct(wrong)}"></i></div>
        <select id="topicSel">
          <option value="all">All topics (${QUESTIONS.length})</option>
          ${MCQ.map((t, i) => `<option value="${i}" ${String(i) === String(testTopic) ? "selected" : ""}>${i + 1}. ${esc(t.name)}</option>`).join("")}
        </select>
        <button class="ghost" id="resetBtn">${resetArmed ? "Click again to reset" : "Reset answers"}</button>
      </div>
      <div class="test-wrap">
        <div>
          <div class="card qcard">
            <div class="qmeta"><span class="qno">Q${cur.no}</span>${srcTag}<span class="qtopic">${cur.ti + 1}. ${esc(topicName)}</span></div>
            <p class="qtext">${esc(q.q)}</p>
            ${q.code ? `<div class="qcode"><pre>${highlightJava(q.code)}</pre></div>` : ""}
            <div class="opts">${opts}</div>
            ${fb}
            <div class="qnav">
              <button id="prevQ" ${idx === 0 ? "disabled" : ""}>← Previous</button>
              <span class="hint">${idx + 1} of ${list.length} · keys A–D, ← →</span>
              <button id="nextQ" class="primary" ${idx === list.length - 1 ? "disabled" : ""}>Next →</button>
            </div>
          </div>
        </div>
        <aside class="card panel">
          <div class="panel-head">Questions</div>
          <div class="panel-legend"><span>Not done</span><span class="l-ok">Correct</span><span class="l-bad">Wrong</span></div>
          ${panel}
        </aside>
      </div>`;

    const go = n => { location.hash = `#/test/${n}`; };
    view.querySelectorAll(".qcard [data-o]").forEach(b => b.addEventListener("click", () => {
      testStore[cur.id] = +b.dataset.o;
      save("ccfat-test-v1", testStore);
      updateTestProgress();
      renderTest(cur.no);
    }));
    const retry = view.querySelector("[data-retry]");
    if (retry) retry.addEventListener("click", () => {
      delete testStore[cur.id];
      save("ccfat-test-v1", testStore);
      updateTestProgress();
      renderTest(cur.no);
    });
    view.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => go(+b.dataset.go)));
    document.getElementById("prevQ").addEventListener("click", () => idx > 0 && go(list[idx - 1].no));
    document.getElementById("nextQ").addEventListener("click", () => idx < list.length - 1 && go(list[idx + 1].no));
    document.getElementById("topicSel").addEventListener("change", e => {
      testTopic = e.target.value;
      const first = filtered()[0];
      location.hash = `#/test/${first.no}`;
    });
    document.getElementById("resetBtn").addEventListener("click", () => {
      if (!resetArmed) { resetArmed = true; renderTest(cur.no); return; }
      resetArmed = false;
      list.forEach(x => delete testStore[x.id]);
      save("ccfat-test-v1", testStore);
      updateTestProgress();
      location.hash = `#/test/${list[0].no}`;
      renderTest(list[0].no);
    });

    const curBtn = view.querySelector(".pn.cur");
    if (curBtn) {
      const panelEl = view.querySelector(".panel");
      const top = curBtn.offsetTop - panelEl.offsetTop;
      if (top < panelEl.scrollTop || top > panelEl.scrollTop + panelEl.clientHeight - 40) panelEl.scrollTop = top - 80;
    }
  }

  document.addEventListener("keydown", e => {
    if (!location.hash.startsWith("#/test")) return;
    if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toUpperCase();
    let i = KEYS.indexOf(k);
    if (i < 0 && /^[1-4]$/.test(e.key)) i = +e.key - 1;
    if (i >= 0) {
      const b = view.querySelectorAll(".qcard [data-o]")[i];
      if (b && !b.disabled) b.click();
    } else if (e.key === "ArrowRight") {
      const b = document.getElementById("nextQ"); if (b && !b.disabled) b.click();
    } else if (e.key === "ArrowLeft") {
      const b = document.getElementById("prevQ"); if (b && !b.disabled) b.click();
    }
  });

  /* ---------- router ---------- */
  function route() {
    const h = location.hash;
    document.body.classList.remove("menu-open");
    let m;
    if ((m = h.match(/^#\/p\/(\d+)/))) renderProblem(+m[1]);
    else if (h.startsWith("#/test")) {
      const n = (h.match(/^#\/test\/(\d+)/) || [])[1];
      resetArmed = false;
      renderTest(n ? +n : null);
    } else renderHome();
    markActive();
    window.scrollTo(0, 0);
    const act = document.querySelector(".menu-item.active");
    if (act) act.scrollIntoView({ block: "nearest" });
  }

  buildMenu("");
  updateTestProgress();
  window.addEventListener("hashchange", route);
  route();
})();
