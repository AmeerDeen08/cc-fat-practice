(function () {
  const KEYWORDS = new Set(("abstract assert boolean break byte case catch char class const continue default do double else enum " +
    "extends final finally float for if implements import instanceof int interface long native new package private protected " +
    "public return short static super switch synchronized this throw throws transient try void volatile while var true false null").split(" "));

  const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const RULES = [
    ["com", /^\/\/[^\n]*/],
    ["com", /^\/\*[\s\S]*?\*\//],
    ["str", /^"(?:\\.|[^"\\\n])*"/],
    ["str", /^'(?:\\.|[^'\\\n])*'/],
    ["num", /^\d[\d_]*(?:\.\d+)?[lLfFdD]?/],
    ["word", /^[A-Za-z_$][\w$]*/],
    ["ws", /^\s+/],
    ["op", /^[^\sA-Za-z_$\d"']/]
  ];

  function highlight(code) {
    let out = "", i = 0;
    while (i < code.length) {
      const rest = code.slice(i);
      for (const [type, re] of RULES) {
        const m = rest.match(re);
        if (!m) continue;
        const t = m[0];
        if (type === "word") {
          const after = rest.slice(t.length);
          if (KEYWORDS.has(t)) out += `<span class="tk-kw">${t}</span>`;
          else if (/^[A-Z]/.test(t)) out += `<span class="tk-type">${t}</span>`;
          else if (/^\s*\(/.test(after)) out += `<span class="tk-fn">${t}</span>`;
          else out += t;
        } else if (type === "ws" || type === "op") {
          out += esc(t);
        } else {
          out += `<span class="tk-${type}">${esc(t)}</span>`;
        }
        i += t.length;
        break;
      }
    }
    return out;
  }

  window.highlightJava = highlight;
})();
