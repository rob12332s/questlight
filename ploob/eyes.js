/* Reads the writing in a picture on the visitor's own device. The picture never leaves it. */
window.PloobEyes = (() => {
let work = null, tell = null; const at = p => new URL('eyes/' + p, document.baseURI).href;
const load = () => work ||= (async () => { if (!window.Tesseract) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = at('tesseract.min.js'); s.onload = ok; s.onerror = () => no(Error('reader')); document.head.append(s); }); return Tesseract.createWorker('eng', 1, { workerPath: at('worker.min.js'), corePath: at('core'), langPath: at('lang'), workerBlobURL: false, logger: m => { if (m.status === 'recognizing text') tell?.(m.progress); } }); })().catch(e => { work = null; throw e; });
const MONEY = /([£$€])?\s*(\d{1,3}(?:,\d{3})+|\d{1,5})\s?[.,]\s?(\d{2})(?!\d)/g, num = m => +(m[2].replace(/,/g, '') + '.' + m[3]);
return {
  async read(blob, f) { tell = f; const w = await load(), { data } = await w.recognize(blob); tell = null; return data.confidence < 35 ? '' : data.text.split('\n').map(l => l.replace(/[ \t]+/g, ' ').trim()).filter((l, i, a) => l || a[i - 1]).join('\n').trim(); },
  receipt(text, cur) { const L = text.split('\n').map(s => s.trim()).filter(Boolean), sums = l => [...l.matchAll(MONEY)]; const all = L.flatMap(sums); if (all.length < 2 || !/\b(total|amount due|balance|to pay|visa|mastercard|contactless|cash|change|receipt|vat)\b/i.test(text)) return null;
    let best = 0; L.forEach((l, i) => { if (/\b(total|amount due|balance due|balance to pay|to pay)\b/i.test(l) && !/sub\s*-?total|total (items|saving|saved|discount|vat|tax)|vat total|savings?/i.test(l)) for (const m of sums(l).length ? sums(l) : sums(L[i + 1] || '')) best = Math.max(best, num(m)); }); if (!best) return null;
    const shop = L.slice(0, 6).find(l => (l.match(/\p{L}/gu) || []).length >= 3 && !/\d{3,}|receipt|welcome|thank|www|tel\b|vat\b/i.test(l)) || 'a shop', d = text.match(/\b(\d{1,2})[\/.-](\d{1,2})[\/.-](20\d\d|\d\d)\b/); let date = ''; if (d && +d[2] < 13 && +d[1] < 32) { date = `${d[3].length < 3 ? '20' + d[3] : d[3]}-${d[2].padStart(2, '0')}-${d[1].padStart(2, '0')}`; if (new Date(date) > new Date() || new Date(date) < Date.now() - 4e10) date = ''; }
    return { shop: shop.replace(/[^\p{L}\p{N}&'. -]/gu, '').trim().toLowerCase().replace(/(^|[ -])\p{L}/gu, c => c.toUpperCase()).slice(0, 40) || 'A shop', amount: best, currency: (text.match(/[£$€]/) || [cur])[0], date }; },
};
})();
