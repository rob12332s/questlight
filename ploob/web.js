/* The stand-alone website: the browser's own voice, microphone and downloads stand in for the ones claude.ai provides. */
(() => {
window.PLOOB_WEB = true;
const say = window.speechSynthesis, Ear = window.SpeechRecognition || window.webkitSpeechRecognition; let turn = 0, loud = null;
const voice = () => { const v = say.getVoices(), gb = v.filter(x => /^en[-_]GB/i.test(x.lang)); return gb.find(x => /george|ryan|daniel|male/i.test(x.name) && !/female/i.test(x.name)) || gb[0] || v.find(x => /^en/i.test(x.lang)) || null; };
const tts = say && {
  speak(text, o = {}) { const n = ++turn; say.cancel(); const bits = (String(text).match(/[^.!?\n]+[.!?]*\s*/g) || []).reduce((a, s) => { if (a.length && (a.at(-1) + s).length < 180) a[a.length - 1] += s; else a.push(s); return a; }, []);
    return bits.reduce((p, s) => p.then(() => new Promise((ok, no) => { if (n !== turn) return no({ code: 'replaced' }); const u = loud = new SpeechSynthesisUtterance(s); const v = voice(); if (v) { u.voice = v; u.lang = v.lang; } u.pitch = .72; u.rate = o.rate || 1; u.onend = ok; u.onerror = () => no({ code: 'stopped' }); say.speak(u); })), Promise.resolve()); },
  stop() { turn++; say.cancel(); } };
const ear = Ear && (() => { let P, F, S, r = null; const end = why => { if (!r) return; r = null; S?.({ state: 'idle', reason: why }); };
  return { onPartial: f => P = f, onFinal: f => F = f, onState: f => S = f,
    start: () => new Promise((ok, no) => { const k = r = new Ear(); k.lang = navigator.language || 'en-GB'; k.continuous = true; k.interimResults = true; k.onstart = () => { S?.({ state: 'listening' }); ok(); }; k.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript.trim(); e.results[i].isFinal ? F?.({ text: t }) : P?.({ text: t }); } }; k.onerror = e => { no({ code: /not-allowed|service/.test(e.error) ? 'not_granted' : 'dismissed' }); }; k.onend = () => end('stopped'); k.start(); }),
    stop: () => new Promise(ok => { if (!r) return ok(); const k = r; k.onend = () => { end('stopped'); ok(); }; k.stop(); setTimeout(ok, 1500); }) }; })();
const files = { async save({ filename, data }) { const u = URL.createObjectURL(new Blob([data], { type: 'text/calendar' })), a = document.createElement('a'); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); } };
const have = { tts: tts || null, dictation: ear || null, downloads: files }; window.claude = { use: async n => have[n] ?? null };
})();
