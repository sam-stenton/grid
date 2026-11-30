/* The Grid · maths typesetting, shared by the projector (index.html) and the question preview (questions/preview.html).
   Maths-lite markup: x^2, x^{-1}, a/b (stacked), √x, √(x + 1), log_2, Σ_{r=1}^{n}, M(a,b,c,d) for a 2×2 matrix.
   Single letters go italic, ln is upright. Styles: css/maths.css. */
(function () {
  "use strict";
  const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
  /* Maths-lite markup: x^2, x^{-1}, log_2, log_{10}, Σ_{r=1}^{n}, M(a,b,c,d) for a 2×2 matrix */
  function fmt(s) {
    let t = esc(String(s).replace(/-/g, (m, i, str) => /[A-Za-z]/.test(str[i - 1] || "") && /[A-Za-z]/.test(str[i + 1] || "") ? m : "−"));   // minus signs, but keep x-axis

    t = t.replace(/Σ_\{([^}]*)\}\^\{([^}]*)\}/g, '<span class="sig"><small>$2</small><span>Σ</span><small>$1</small></span>');
    t = t.replace(/M\(([^,()]+),([^,()]+),([^,()]+),([^,()]+)\)/g, (m, a, b, c, d) =>
      `<span class="mat" role="img" aria-label="matrix ${a} ${b} ${c} ${d}"><span>${a}</span><span>${b}</span><span>${c}</span><span>${d}</span></span>`);
    t = t.replace(/\^\{([^}]*)\}/g, "<sup>$1</sup>").replace(/\^(\d+(?:\.\d+)?|[A-Za-z])/g, "<sup>$1</sup>");
    t = t.replace(/_\{([^}]*)\}/g, "<sub>$1</sub>").replace(/_([\w.]+)/g, "<sub>$1</sub>");
    // keep slashes inside powers and subscripts inline, as LaTeX would
    const keep = [];
    t = t.replace(/<(sup|sub)>[\s\S]*?<\/\1>/g, m => { keep.push(m); return `\u0001${keep.length - 1}\u0001`; });
    t = t.replace(FRAC_RE, (m, a, b) => mfrac(unparen(a), unparen(b)));
    t = t.replace(/\u0001(\d+)\u0001/g, (m, i) => keep[+i]);
    t = t.replace(/√\(((?:[^()]|\([^()]*\))*)\)/g, '<span class="sqrt">√<span class="rad">$1</span></span>');
    t = t.replace(/√([\wπθ.²³]+)/g, '<span class="sqrt">√<span class="rad">$1</span></span>');
    t = t.replace(/(^|[^A-Za-z&#])ln(?![A-Za-z])/g, '$1<span class="fn">ln</span>');   // upright, so "ln" can't be read as "In"
    t = t.replace(/(^|[^A-Za-z])([fghy])&#39;&#39;/g, "$1$2″").replace(/(^|[^A-Za-z])([fghy])&#39;/g, "$1$2′");   // f'(x), f''(x): primes
    // Prose is judged on the whole text, so short words between fractions ("so", "and") stay upright; inside a fraction,
    // power or root, short letter runs (dy, kx) are maths.
    const prose = (t.replace(/<[^>]+>|&[#\w]+;/g, " ").match(/[A-Za-z]{4,}/g) || []).some(w => !MATH_WORDS.test(w));
    const parts = t.split(/(<[^>]+>)/);
    return parts.map((seg, i) => seg.startsWith("<") ? seg : italicise(seg, prose && !/^<(sup|sub|span|span class="rad")>$/.test(parts[i - 1] || ""), parts[i + 1] === "<sup>")).join("");
  }
  const FRAC_ATOM = String.raw`((?:[\wπθλ²³⁴\u0001]|\.(?=\d))*√\((?:[^()]|\([^()]*\))*\)|\((?:[^()]|\([^()]*\))*\)|(?:[\wπθλ√²³⁴\u0001]|\.(?=\d))+)`;
  const FRAC_RE = new RegExp(FRAC_ATOM + "/" + FRAC_ATOM, "g");
  const unparen = x => /^\((?:[^()]|\([^()]*\))*\)$/.test(x) ? x.slice(1, -1) : x;
  const mfrac = (a, b) => `<span class="fr"><span>${a}</span><span>${b}</span></span>`;
  const fracHTML = (n, d) => { const g = gcd(n, d) || 1; return d / g === 1 ? String(n / g) : mfrac(n / g, d / g); };
  const MATH_WORDS = /^(sinh|cosh|tanh|sech|cosec|arsinh|artanh|arcosh|arcsin|arccos|arctan)$/;
  /* names and units that stay upright when the letters of a short run (kx, xh, dy) are set as variables */
  const UPRIGHT = new Set(["sin", "cos", "tan", "sec", "cot", "csc", "ln", "log", "lim", "exp", "max", "min", "arg", "Re", "Im", "mod", "cm", "mm", "km", "kg", "ms", "kN", "mph", "rad", "mg", "ml"]);
  const WORDS = new Set(("so and at is it as or of to in on the has if for not are be by an no yes all its we use but get let set then now one two " +
    "am do go he me my up us ok any can had her was out see who why how new old way did put say she too our per via end top low its").split(" "));
  const isWord = run => UPRIGHT.has(run) || WORDS.has(run.toLowerCase()) || /^[A-Z][a-z]+$/.test(run);   // words, names and units
  function italicise(seg, prose, supAfter) {
    return seg.replace(/(^|[^A-Za-z&#])(?<!&#39;)([A-Za-z]{1,3})(?![A-Za-z])/g, (m, pre, run, at, str) => {
      const next = str.slice(at + m.length), prev = pre || "";
      const ital = pre + run.split("").map(ch => `<i class="mv">${ch}</i>`).join("");
      if (/°$/.test(prev)) return m;                                                 // °C
      if (UPRIGHT.has(run)) return m;                                                 // sin, sec^2 x, ln, units
      if (next === "" && supAfter) return ital;                                     // at^3 is a × t³, not the word "at"
      if (run.length === 1) return prose && /[aAI]/.test(run) && /^\s+[A-Za-z]/.test(next) ? m : ital;   // "A student", but "A = πr²" and "x"
      if (isWord(run)) return m;
      if (run.length === 2 || !prose) return ital;                                   // kx, px, xy, dy
      return /\d/.test(prev) || /^[\^(\d]/.test(next) ? ital : m;                    // 3xyz-style maths inside prose, otherwise a word
    });
  }
  window.GridFmt = {fmt, mfrac, fracHTML, esc};
})();
