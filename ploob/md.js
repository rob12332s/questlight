/* Turns a reply's light formatting into page elements. Everything is added as text, never as HTML. window.MD(text) */
window.MD = (() => {
const el = (t, c, ...k) => { const e = document.createElement(t); if (c) e.className = c; e.append(...k); return e; };
const IN = /\*\*([^*\n]{1,600})\*\*|`([^`\n]{1,400})`|(?<![\w*])\*([^*\s][^*\n]{0,400})\*(?![\w*])|\[([^\]\n]{1,200})\]\((https:\/\/[^\s)]{1,800})\)|(https:\/\/[^\s<>"'`)\]]{3,800})/g;
const link = (u, t) => { const a = el('a', '', t); a.href = u; a.target = '_blank'; a.rel = 'noopener'; return a; };
function inline(s) {
  const out = document.createDocumentFragment(); let at = 0;
  for (const m of s.matchAll(IN)) {
    if (m.index > at) out.append(s.slice(at, m.index));
    if (m[1]) out.append(el('strong', '', inline(m[1]))); else if (m[2]) out.append(el('code', '', m[2])); else if (m[3]) out.append(el('em', '', m[3]));
    else if (m[5]) out.append(link(m[5], m[4])); else { const u = m[6].replace(/[.,;:!?]+$/, ''); out.append(link(u, u), m[6].slice(u.length)); }
    at = m.index + m[0].length;
  }
  out.append(s.slice(at)); return out;
}
function copyBox(text) {
  const b = el('button', 'copy', 'Copy'); b.type = 'button';
  b.onclick = async () => { try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch { b.textContent = 'Select it to copy'; } setTimeout(() => b.textContent = 'Copy', 2200); };
  return el('div', 'sheet', b, el('div', 'sheett', text));
}
return text => {
  const f = document.createDocumentFragment(), L = String(text).replace(/\r/g, '').split('\n'); let i = 0, para = [];
  const flush = () => { if (!para.length) return; const p = el('p'); para.forEach((l, k) => { if (k) p.append(el('br')); p.append(inline(l)); }); f.append(p); para = []; };
  while (i < L.length) {
    const l = L[i]; let m;
    if (/^\s*```/.test(l)) { flush(); const b = []; i++; while (i < L.length && !/^\s*```/.test(L[i])) b.push(L[i++]); i++; if (b.join('').trim()) f.append(copyBox(b.join('\n').trim())); continue; }
    if (!l.trim()) { flush(); i++; continue; }
    if ((m = l.match(/^\s{0,3}#{1,6}\s+(.+)/))) { flush(); f.append(el('h3', '', inline(m[1].replace(/\s#+$/, '')))); i++; continue; }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) { flush(); f.append(el('hr')); i++; continue; }
    if ((m = l.match(/^\s*(?:[-*•]|(\d{1,3})[.)])\s+(.*)/)) && (!m[1] || +m[1] === 1 || +m[1] < 100 && f.lastChild?.tagName && /^\s*\d{1,3}[.)]\s+/.test(L[i + 1] || ''))) {
      flush(); const ol = !!m[1], list = el(ol ? 'ol' : 'ul'); if (ol) list.start = +m[1]; let li = null;
      while (i < L.length) { const q = L[i].match(/^(\s*)(?:[-*•]|(\d{1,3})[.)])\s+(.*)/);
        if (q) { if (q[1].length >= 2 && li) { let s = li.querySelector(':scope>ul'); if (!s) li.append(s = el('ul')); s.append(el('li', '', inline(q[3]))); } else { if (!!q[2] !== ol && !q[1]) break; list.append(li = el('li', '', inline(q[3]))); } i++; }
        else if (L[i].trim() && /^\s{2,}/.test(L[i]) && li) { li.append(el('br'), inline(L[i].trim())); i++; } else if (!L[i].trim() && /^\s*(?:[-*•]|\d{1,3}[.)])\s+/.test(L[i + 1] || '')) i++; else break; }
      f.append(list); continue;
    }
    if (/^\s*>\s?/.test(l)) { flush(); const q = el('blockquote'); while (i < L.length && /^\s*>\s?/.test(L[i])) { if (q.childNodes.length) q.append(el('br')); q.append(inline(L[i++].replace(/^\s*>\s?/, ''))); } f.append(q); continue; }
    if (/^\s*\|.+\|\s*$/.test(l)) { flush(); const t = el('table'), w = el('div', 'scrollx', t); while (i < L.length && /^\s*\|.+\|\s*$/.test(L[i])) { const c = L[i++].trim().slice(1, -1).split('|').map(s => s.trim()); if (c.every(s => /^:?-{2,}:?$/.test(s))) continue; t.append(el('tr', '', ...c.map(s => el(t.childNodes.length ? 'td' : 'th', '', inline(s))))); } f.append(w); continue; }
    para.push(l.trim()); i++;
  }
  flush(); return f;
};
})();
