/* Ploob's built-in mind: sorts plain sentences with no internet or AI. Pure functions, exposed as window.Brain */
(root => {
const last1 = a => a[a.length - 1], own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), pad = n => String(n).padStart(2, '0'), ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n), cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const NW = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve', num = x => /^an?$/i.test(x) ? 1 : NW.split('|').indexOf(x.toLowerCase()) + 1 || +x;
const DAYS = 'sunday monday tuesday wednesday thursday friday saturday'.split(' '), dow = w => DAYS.findIndex(d => d.startsWith(w.toLowerCase().slice(0, 2))), mon = w => 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(w.toLowerCase().slice(0, 3)) / 3;
/* regex shorthand, written <x> inside X`...`. D: day names safe on their own. A: also sat, sun, wed, mon, which need a clue. U: not a quantity. K marks a hole where a date was. */
const K = '\uE002', H = '\uE001', L = '\uE003', D = '(?:sun|mon|tues|wednes|thurs|fri|satur)day|tues?|thu|thurs?|fri|weds', G = { K, D: `(${D})`, A: `(${D}|wed|sun|mon|sat)`, M: '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)', N: `(\\d{1,3}|an?|${NW})`, H: `(\\d{1,2}|${NW})`, O: '(?:st|nd|rd|th)', B: '(?<![£$€\\d.:/,-])\\b', n: '(\\d+(?:\\.\\d+)?)',
  U: '(?! ?(?:people|guys|kids|of us|pounds?|quid|p|euros?|dollars?|per|miles?|k?m|k?g|lbs?|stone|mph|cm|feet|foot|inch(?:es)?|lit(?:re|er)s?|m?l|pints?|cups?|degrees?|min(?:ute)?s?|hours?|days?|weeks?|months?|years?|times|goals?|points?|pages?)\\b)' };
const X = t => new RegExp(t.raw[0].replace(/<(\w)>/g, (_, k) => G[k]), 'gi');
const VERB = /^(?:buy|get|grab|call|ring|phone|email|text|message|pay|book|finish|clean|wash|walk|send|fix|pick|drop|order|water|cancel|renew|return|take|make|do|write|read|study|revise|practi[sc]e|tidy|feed|visit|go|start|submit|print|check|reply|post|pack|charge|ask|tell|find|sort|update|prep(?:are)?|plan|learn|hoover|iron|cook|bake|sign|collect|move|put|hand|apply|mow|change|set|bring|give|help|build|edit|upload|download|empty|defrost|research|watch|organi[sz]e|remember|remind|turn|open|close|lock|try|look|speak|talk|chase|fill|mop|hang|fold|wrap|paint|replace|invite|confirm|arrange|register|complete|lend|borrow|transfer|delete|contact|stop|quit|save|brush|eat|drink|plant|cut|mend|repair|stretch|wake|use|leave|play|listen)\b(?!['-])/i;
/* verb words that are really things: "book club thursday", "plant pots" */
const THING = /^(?:book (?:club|group)|(?:call|drinks?|walk) with|check ?up|return (?:flight|train)|study group|open (?:day|evening))\b|^(?:water|plant|iron|book|paint|drink)s?(?:$| (?:bill|pots?|food|bottles?|melons?|brush(?:es)?|for)\b)/i, verb = s => VERB.test(s) && !THING.test(s);
const TASK = /^(?:rent|bins)\b|\b(?:homework|coursework|essay|assignment|revision|rent|bills?|council tax|laundry|chores|bins|washing|ironing|deadline)$/i;
const GROC = String.raw`(?:ice cream|(?:orange|apple) juice|tea ?bags?|(?:toilet|loo|kitchen) rolls?|washing[- ]up liquid|bin bags|(?:dog|cat) food|milk|bread|eggs?|butter|cheese|ham|bacon|sausages|chicken|mince|beef|fish|salmon|tuna|rice|pasta|noodles|flour|sugar|salt|pepper|cereal|yogh?urts?|cream|fruit|veg|apples?|bananas?|oranges|grapes|\w{3,5}berries|lemons?|avocados?|tomato(?:es)?|potato(?:es)?|onions?|garlic|carrots?|broccoli|peas|beans|lettuce|salad|cucumber|mushrooms|crisps|biscuits|chocolate|sweets|cake|juice|squash|coke|water|beers?|wine|coffees?|tea|jam|ketchup|mayo|soup|pizzas?|chips|wraps|rolls|tissues|nappies|wipes|shampoo|soap|toothpaste|deodorant|bleach|batteries|paracetamol|stamps)`;
const GEND = new RegExp(`\\b${GROC}(?: (?:from|for) .{1,40})?$`, 'i'), GALL = new RegExp(`\\b${GROC}\\b`, 'gi'), STATE = /^(?:the|he|she|it|we|i|they|my|you|this|that|there|no|not|don'?t|never|had|bought)\b|for \d+\.\d|\b(?:is|are|was|with|ate|likes?|at|out of)\b|[£$€]|\dp\b/i;
const groc = s => s.length < 60 && GEND.test(s) && !STATE.test(s) && !verb(s);

/* ---------- tidying the raw text ---------- */
const hide = x => [...x].join(H), show = s => s.replace(/[\uE000-\uE004]/g, '');
function near(a, b, max) { /* letters changed, added, lost or swapped */
  if (Math.abs(a.length - b.length) > max) return 9; let p, q = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const r = [i]; for (let j = 1; j <= b.length; j++) { r[j] = Math.min(q[j] + 1, r[j - 1] + 1, q[j - 1] + (a[i - 1] !== b[j - 1])); if (p && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) r[j] = Math.min(r[j], p[j - 2] + 1); } p = q; q = r; }
  return q[b.length];
}
const FIX = [[/^(?:tmrw?|tomoz|2moro|2morrow|tomoro)$/, 'tomorrow'], [/^(?:2day|todya)$/, 'today'], [/^(?:2nite|2night|tonite)$/, 'tonight'], [/^reme?ber$/, 'remember'], [/^wkend$/, 'weekend'], [/^xmas$/, 'christmas']], OFT = [...DAYS, 'tomorrow', 'yesterday', 'birthday', 'appointment'];
function spell(w) {
  const l = w.toLowerCase(), b = l.replace(/s$/, ''); let r = FIX.find(f => f[0].test(l))?.[1];
  if (!r && l.length > 4 && /[ywt]$/.test(b) && !/^(?:sundry|sturdy)$/.test(l) && !OFT.includes(b)) { const d = OFT.find(d => d[0] === b[0] && last1(d) === last1(b) && near(b, d, 2) <= (d.length > 7 ? 2 : 1)); if (d) r = d + l.slice(b.length); }
  return r ? w[0] === l[0] ? r : cap(r) : w;
}
const norm = s => String(s ?? '').replace(/[‘’`]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/[\u200b-\u200d\ufeff\0-\x09\x0b-\x1f]/g, ' ').replace(/[^\S\n]+/g, ' ').replace(/(\d ?)([ap])(?:\.m\b\.?| m\b)/gi, '$1$2m').replace(/\b(dr|mrs?|ms|st)\. /gi, '$1 ').replace(/[a-z\d]{3,13}/gi, spell), raw0 = s => show(norm(s));
/* quotes and well-known titles keep their days and numbers to themselves */
const TITLE = /"[^"\n]{1,120}"|\b(?:friday i'?m in love|sunday bloody sunday|(?:blue|manic) monday|ruby tuesday|saturday night (?:fever|live|takeaway)|freaky friday|sheffield wednesday|tgi ?fridays?|it'?s friday|happy mondays|sunday times|(?:daily|weekly) (?:mail|express|mirror|star|planner|magazine))\b|24\/7/gi, guard = s => s.replace(TITLE, hide);
function trim(s, junk) { let a = 0, b = s.length; while (a < b && junk.includes(s[a])) a++; while (b > a && junk.includes(s[b - 1])) b--; return s.slice(a, b); }
const PREP = X`\s(?:(?:is|are) )?(?:at|on|by|for|from|the|due|back|in|before|after|and|of|to|around|about|this|@|-|,)?\s?<K>`, ENDS = X`\s(?:is|are)<K>[\s<K>]{0,9}$`;
function tidy(s) {
  for (let i = 0; i < 4 && s.includes(K); i++) s = s.replace(PREP, K);
  s = trim(s.replace(ENDS, '').replace(/\uE002/g, ' ').replace(/\( ?\)/g, ' ').replace(/\s+/g, ' '), ' ,.:;-/');
  return s.replace(/^(?:at|on|by|and|then|also|to|that|for) [-,: ]*(?=\S)/i, '');
}

/* ---------- dates and times ---------- */
const easter = y => { const a = y % 19, b = y / 100 | 0, c = y % 100, h = (19 * a + b - (b >> 2) - ((8 * b + 13) / 25 | 0) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * (c >> 2) - h - c % 4) % 7, n = h + l - 7 * ((a + 11 * h + 22 * l) / 451 | 0) + 114; return new Date(y, (n / 31 | 0) - 1, n % 31 + 1); };
const nth = (y, m, n) => new Date(y, m, 1 + (7 - new Date(y, m, 1).getDay()) % 7 + 7 * (n - 1)), on = (m, d) => y => new Date(y, m - 1, d);
const NAMED = [['christmas eve', on(12, 24)], ['christmas(?: day)?', on(12, 25)], ['boxing day', on(12, 26)], ["new year'?s'? eve|nye", on(12, 31)], ["new year'?s'? day", on(1, 1)], ["valentine'?s'?(?: day)?", on(2, 14)], ['halloween', on(10, 31)], ['good friday', y => plus(easter(y), -2)], ['easter(?: sunday)?', easter], ["mother'?s'? day", (y, us) => us ? nth(y, 4, 2) : plus(easter(y), -21)], ["father'?s'? day", y => nth(y, 5, 3)]], NAME = new RegExp(`(?:\\b(on|by|before|at|for|every) )?\\b(?:${NAMED.map(n => `(${n[0]})`).join('|')})\\b(?!')`, 'gi');
const MORN = /\b(?:wake|get up|breakfast|alarm)\b/i, EVE = /\b(?:dinner|pub|drinks|cinema|film|gig|concert|theatre|quiz|curry|date night|party)\b/i, DAYT = /\b(?:meeting|school|work|dentist|doctors?|appointment|class|lesson|exam|interview|kids|birthday|brunch|coffee|shift)\b/i, SHIFT = /\b(?:work|working|shift|open|school|nursery)\b/i;
/* [rhythm, pattern, what to leave behind] */
const EV = [['yearly', X`\bevery (?=\d{1,2}<O>?(?: of)? <M>\b|<M> \d)`, () => 'on'], ['', X`\b(?:(?:every|each) (?:other|second|few|\d|two|three|four|six) [a-z]+|fortnightly|(?:twice|\w+ times) (?:a|per) [a-z]+)\b`, x => hide(x[0])], ['weekdays', X`\b(?:on )?(?:(?:every|each) (?:week|work(?:ing)?|school) ?day|week ?days|(?:every )?mon(?:day)?(?: to | ?- ?)fri(?:day)?)\b`], ['daily', X`\b(?:(?:every|each)(?: single)? (day|morning|afternoon|evening|night)|everyday|once a day|daily)\b`],
  ['weekly', X`\b(?:every|each) (?:<A>|week ?end)s?\b(?!')`, x => 'on ' + DAYS[x[1] ? dow(x[1]) : 6]], ['weekly', X`\b(?:on )?((?:sun|mon|tues|wednes|thurs|fri|satur)day)s\b`, x => 'on ' + x[1]], ['weekly', X`\b(?:(?:every|each|once a) week|weekly)\b`], ['monthly', X`\b(?:last day|end) of (?:every|each) month\b`, () => 'end of the month'], ['monthly', X`\b(?:the )?(\d{1,2}|first)<O>? of (?:every|each) month\b|\bevery (\d{1,2})<O> of the month\b`, x => `the ${+(x[1] || x[2]) || 1}th`], ['monthly', X`\b(?:(?:every|each|once a) month|monthly)\b`], ['yearly', X`\b(?:(?:every|each|once a) year|yearly|annually)\b`]];
const R = { soon: X`\bin (?:about )?(?:(half an hour)|<N>( and a half)? ?(min(?:ute)?s?|h(?:ou)?rs?)( and a half)?)\b`,
  range: X`(?:\b(from|between) )?<B>(\d{1,2})(?:[:.](\d\d))? ?([ap]m)? ?(?:-|to|till?|until|and) ?(\d{1,2}(?:[:.]\d\d)?) ?([ap]m)?\b(?![\d/:%-])<U>`, until: X`\b(?:until|till?) (?:the )?[\w:.]{1,12}(?: ?[ap]m\b| <M>\b)?`, end: X`\bend of (?:the |this )?(next )?(day|week(?!end)|month|year|<M>)\b`,
  on: X`(?<!\bfor )\b<N> (week|fortnight)s? (?:on |from )?(?:(today|tomorrow)|<A>)\b`, nweek: X`\b<A> next week\b|\bnext week (?:on )?<A>\b`, iso: X`\b(\d{4})-(\d\d)-(\d\d)\b`, dmy: X`<B>(\d{1,2})<O>?(?: of)? ?<M>\b(?!')(?<!may(?= (?:be|have|not|need|come|go|want)\b))(?:,? (\d{4})\b)?`, mdy: X`\b<M> (\d{1,2})<O>?\b(?![:/]|\.\d)<U>(?:,? (\d{4})\b)?`, dm: X`(?<![\d/£$€.-])\b(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{4}|\d\d))?(?![/.-]?\d)<U>(?! (?:an?|of|off|cup)\b)`,
  the: X`\b(?:(on|by|before|due) )?(the )?(\d{1,2})<O>\b(?: of (next) month| of the month)?(?= ?(?:$|<K>|[.,-]|(?:at|by|with|for|and)\b|\d))`, wdp: X`\b(on|this|next|by|before|last|from|due) <A>\b(?!'| (?:cream|bed|nav|hat))`, wd: X`\b()<D>\b(?!')`,
  sd: X`(?<!\b(?:the|an?|i|he|she|we|they|it|cat|dog|in|was|and|some|no|my) )()\b(sun|mon|wed|sat)\b(?= ?[:-]? ?(?:\d{1,2}(?:[:.]\d\d|<O>| ?[ap]m)|at \d|(?:morning|afternoon|evening|night)\b|half |[\s,.<K>]{0,9}$))`, inn: X`\b(?:in|(within)) <N> (day|week|fortnight|month|year)s?(?:'? time)?\b`, ago: X`\b()<N> (day|week|month|year)s? ago\b`, wend: X`\b(this|the|next|last|by|at) (?:the )?week ?end\b`, part: X`(?:<K> ?|\b(?:in the|at) )(morning|afternoon|evening|night)\b`,
  time: X`(?:(?:\b(at|by|before|after|around|about|from)|@) ?(?:about )?)?<B>(?:(half|quarter|five|ten|twenty(?:[ -]five)?|\d{1,2})( min(?:ute)?s?)? (past|to) |(half) )?<H>(?:([:.])(\d\d))?(?: ?([ap])m)?( ?o'? ?clock|[ -]?ish)?\b(?![\d%]|[:./]\d| ?%)<U>` };

function look(src, now, us, past) {
  let s = ` ${guard(norm(src).replace(/\n/g, ' '))} `, date = '', time = '', rep = '', part = '', by = false, day = false, t = null, d, m; const orig = s, td = ymd(now), Y = now.getFullYear(), M = now.getMonth(), wd = now.getDay(), left = 7 - (wd + 6) % 7;
  const cut = (re, ok, put) => { re.lastIndex = 0; for (let x; (x = re.exec(s));) if (!ok || ok(x)) { const a = s.slice(0, x.index); by ||= !put && (/^(?:by|before|due) /i.test(x[0]) || /\b(?:by|before|due)(?: (?:back|on|in|the))* ?$/i.test(a.slice(-20))); s = a + (put ? ` ${put(x)} ` : K) + s.slice(x.index + x[0].length); if (put) s = s.replace(/ +/g, ' '); return m = x; } return null; };
  const set = x => { date = ymd(x); return day = true; }, to = f => x => !!(d = f(x)), fits = x => past ? ymd(x) <= td : ymd(x) >= td, roll = f => { const x = f(Y); return fits(x) ? x : f(Y + (past ? -1 : 1)); };
  const mk = (a, b, y) => { for (let i = 0; i < 9 && a > 0 && b >= 0 && b < 12 && (!y || (y > 1899 && y < 2201)); i++) { const x = new Date(y || Y + (past ? -i : i), b, a); if (x.getDate() === a && (y || fits(x))) return x; } return null; };
  const wday = (w, p = '') => { const n = (dow(w) - wd + 7) % 7; return plus(now, /last/i.test(p) ? n - 7 : past ? n && n - 7 : !n && /this/i.test(p) ? 0 : (n || 7) + (/next/i.test(p) && n && n < left ? 7 : 0)); };
  const done = () => ({ date, time, rest: show(tidy(s)), by, rep, day });
  s = s.replace(/\b(at|from|by) ([01]\d|2[0-3])([0-5]\d)\b(?! [a-z]+s\b)/gi, '$1 $2:$3');
  if (cut(R.soon)) { d = new Date(+now + ((m[1] ? .5 : num(m[2])) + (m[3] || m[5] ? .5 : 0)) * (/^m/i.test(m[4]) ? 6e4 : 36e5)); set(d); time = `${pad(d.getHours())}:${pad(d.getMinutes())}`; return done(); }
  for (const [r, re, put] of EV) if (cut(re, r === 'weekdays' ? x => !/^mon/i.test(x[0]) || SHIFT.test(orig) : null, put)) { rep = r; if (r === 'daily') part = (m[1] || '').replace(/day/i, ''); if (r === 'weekly') cut(EV[6][1]); if (!r && (d = m[0].match(/\w+day\b/))) set(wday(d[0])); break; }
  /* a range keeps its end in the text */
  cut(X`<B>(\d{1,2})<O>? ?(?:-|to|until) ?(\d{1,2})<O>? <M>\b`, x => +x[1] < x[2] && x[2] < 32, x => `${x[1]} ${x[3]} ${hide(`until ${x[2]} ${x[3]}`)}`);
  if (cut(R.range, x => x[2] < 24 && !(x[3] > 59) && parseInt(x[5]) < 25 && (x[4] || x[6] ? x[2] > 0 && x[2] < 13 : x[1] || SHIFT.test(orig)), x => K + hide(`until ${x[5]}${x[6] || ''}`))) t = { h: +m[2], mi: +m[3] || 0, ap: m[4] || (m[6] && (/a/i.test(m[6]) || m[2] % 12 > parseInt(m[5]) % 12 ? 'a' : 'p')) };
  cut(R.until, null, x => hide(x[0]));
  if (!day) { /* Christmas and friends: kept in the text when they describe something ("new year's eve party") */
    const named = x => { const i = NAMED.findIndex((_, i) => x[i + 2]), noun = /^ (?!(?:at|with|for|in|from|and|to|on|is)\b)[a-z]/i.test(s.slice(x.index + x[0].length, x.index + x[0].length + 6)); d = roll(y => NAMED[i][1](y, us)); return /y|e$/i.test(x[0].slice(-1)) || /halloween/i.test(x[0]) ? !noun || !verb(s.trim()) : !noun && /^(?:by|before|at|on)$/i.test(x[1] || ''); };
    if (cut(NAME, named, x => x[1] || (/\w/.test(s.slice(0, x.index)) && !/\w/.test(s.slice(x.index + x[0].length))) ? K : hide(x[0].trim()))) { if (/every/i.test(m[1])) rep = 'yearly'; by = /^(?:by|before)/i.test(m[1]); set(d); }
    else if (cut(R.end)) { const n = m[1] ? 1 : 0, u = m[2].toLowerCase(); if (u === 'day') by = true; set(u === 'day' ? now : u === 'week' ? plus(now, left + 7 * n - (left > 2 || n ? 3 : 1)) : u === 'month' ? new Date(Y, M + n + 1, 0) : u === 'year' ? new Date(Y + n, 11, 31) : roll(y => new Date(y, mon(u) + 1, 0))); }
    else if (cut(/\bday after tomorrow\b/gi)) set(plus(now, 2)); else if (cut(R.on)) set(plus(m[4] ? wday(m[4]) : plus(now, m[3].length > 5 ? 1 : 0), num(m[1]) * (/^f/i.test(m[2]) ? 14 : 7))); else if (cut(R.nweek)) set(plus(now, left + (dow(m[1] || m[2]) + 6) % 7));
    else if (cut(R.iso, to(x => mk(+x[3], x[2] - 1, +x[1]))) || cut(R.dmy, to(x => mk(+x[1], mon(x[2]), +x[3]))) || cut(R.mdy, to(x => mk(+x[2], mon(x[1]), +x[3])))
      || cut(R.dm, to(x => { if (!x[0].includes('/') && !x[3]) return null; const a = +x[1], b = +x[2], y = x[3] ? +x[3] + (x[3].length < 3 ? 2000 : 0) : 0, p = mk(a, b - 1, y), q = mk(b, a - 1, y); return us ? q || p : p || q; }))
      || cut(R.the, to(x => { for (let i = x[4] ? 1 : 0; i < 4; i++) { const k = new Date(Y, M + (past ? -i : i), +x[3]); if (k.getDate() === +x[3] && fits(k)) return k; } return null; }))) { set(d); cut(X`\b(?:(?:on|by) )?<A>,?(?: the)? ?(?=<K>)`); }
    else if (cut(/\b(?:(tomorrow)|today|(tonight)|this (morning|afternoon|evening))\b(?!')/gi)) { part = m[2] ? 'night' : m[3] || part; set(plus(now, m[1] ? 1 : 0)); } else if (cut(/\b(?:yesterday|last night)\b(?!')/gi)) set(plus(now, -1)); else if (cut(R.wdp) || cut(R.wd) || cut(R.sd)) set(wday(m[2], m[1]));
    else if (cut(R.wend)) set(plus(now, /last/i.test(m[1]) ? -1 - wd : /next/i.test(m[1]) ? 13 - (wd || 7) : wd % 6 ? 6 - wd : 0)); else if (cut(R.ago) || cut(R.inn)) { const n = num(m[2]) * (/ago$/i.test(m[0]) ? -1 : 1), u = m[3][0].toLowerCase(); by ||= !!m[1]; set(u === 'd' ? plus(now, n) : u === 'w' ? plus(now, n * 7) : u === 'f' ? plus(now, n * 14) : shift(now, n * (u === 'y' ? 12 : 1))); }
    else if (cut(/\b(next|last) week\b/gi)) set(plus(now, /n/i.test(m[1]) ? left : -7)); else if (cut(/\bnext month\b/gi)) set(new Date(Y, M + 1, 1));
  }
  if (day && /\bdue\b/i.test(orig) && !/\bbaby\b/i.test(orig)) by = true; while (cut(R.part, () => day || part || /\d/.test(s))) part = m[1];
  /* is this number really a time? */
  const clock = x => { const [, p = /@/.test(x[0]) ? 'at' : '', k, min, pt, hf, hh, sep, mm, ap, o] = x, h = num(hh), aft = s.slice(x.index + x[0].length, x.index + x[0].length + 40), bef = s.slice(0, x.index), ok = h > 0 && h < 13;
    if (h > 23 || mm > 59) return false; if (pt) return ok && (/past/i.test(pt) || !!(p || min || /[^\d]/.test(k))); if (hf) return ok && !/\b(?:a|first|second|other|and|the|my) $/i.test(bef); if (ap || o || sep === ':') return true; if (sep) return !past && (p || (day && mm % 5 === 0));
    if (/^at$/i.test(p) && /^\d/.test(hh)) return !/^ \w+ (?:street|road|lane|avenue|close|drive|way|place)\b/i.test(aft); return p ? /^\s?(?:\uE002|[,-]|\s*$|(?:for|with|and|on)\b)/i.test(aft) : /^\d/.test(hh) && ok && day && !past && (/^ ?\uE002/.test(aft) && !!part || /\uE002 ?$/.test(bef) && /^ *$/.test(aft)); };
  if (t) t.sure = t.h > 12; else if (cut(R.time, clock)) { const k = (m[2] || '').toLowerCase(), n = { half: 30, quarter: 15, five: 5, ten: 10, twenty: 20 }[k] || (/^t/.test(k) ? 25 : +k); t = { h: num(m[6]), mi: m[4] ? /to/i.test(m[4]) ? -n : n : m[5] ? 30 : +m[8] || 0, ap: m[9], sure: m[6] > 12 || /^0/.test(m[6]) }; } else if (cut(/\b(?:noon|midday|(midnight))\b(?! (?:blue|snack))/gi)) time = m[1] ? '23:59' : '12:00';
  const hm = now.getHours() * 60 + now.getMinutes(); if (t) { /* no am or pm: 1 to 7 is afternoon, unless the words say otherwise */
    let { h, mi, ap, sure } = t; const soft = !ap && !sure && h < 12, am = MORN.test(orig), dayt = DAYT.test(orig); if (ap) { if (h < 13) h = h % 12 + (/p/i.test(ap) ? 12 : 0); } else if (soft && (part ? !/morn/i.test(part) : !(am && h > 3) && (h < 8 || (h < 11 && EVE.test(orig) && !dayt)))) h += 12;
    let z = h * 60 + mi; if (soft && !part && !rep && h < 12 && z < hm && z + 720 > hm && (!day || date === td) && !dayt && !am) z += 720; z = (z + 1440) % 1440; time = `${pad(z / 60 | 0)}:${pad(z % 60)}`;
  }
  const gone = time && time < `${pad(now.getHours())}:${pad(now.getMinutes())}` ? 1 : 0; if (rep === 'weekdays') { let k = date ? read(date) : plus(now, gone); while (k.getDay() % 6 === 0) k = plus(k, 1); date = ymd(k); } else if (rep && !date) date = gone ? nextDate(td, rep, now) : td; else if (time && !date) date = ymd(plus(now, gone));
  return done();
}
const when = (src, now = new Date(), us = false) => { const { day, ...w } = look(raw0(src), now, us); return w; };
const read = s => { const [y, m, d] = s.split('-'); return new Date(+y, m - 1, +d); }, shift = (d, n) => { const y = d.getFullYear(), m = d.getMonth() + n; return new Date(y, m, Math.min(d.getDate(), new Date(y, m + 1, 0).getDate())); };
/* next date of a repeating item, strictly after both `date` and today; counted from `date` so month ends do not creep */
function nextDate(date, rep, now = new Date()) {
  let a = /^\d{4}-\d\d-\d\d$/.test(date) ? read(date) : null, n = plus(now, 0); if (!a || ymd(a) !== date) a = n; const lo = a > n ? a : n, st = { monthly: 1, yearly: 12 }[rep];
  if (rep === 'daily' || rep === 'weekdays') { let d = plus(lo, 1); while (rep !== 'daily' && d.getDay() % 6 === 0) d = plus(d, 1); return ymd(d); } if (rep === 'weekly') return ymd(plus(a, (Math.floor(Math.round((lo - a) / 864e5) / 7) + 1) * 7)); if (!st) return '';
  let k = Math.max(1, Math.floor(((lo.getFullYear() - a.getFullYear()) * 12 + lo.getMonth() - a.getMonth()) / st)) * st; while (shift(a, k) <= lo) k += st; return ymd(shift(a, k));
}

/* ---------- money ---------- */
const CATS = [['Food', /\b(?:(?:uber|just) ?eats?|deliveroo|meal deal|lunch|dinner|breakfast|takeaway|restaurant|meals?|nando'?s|mcdonald'?s|kfc|greggs|pret|costa|starbucks|spoons|wagamama|domino'?s|chippy|kebab|burger|pub|drinks?)\b/i],
  ['Travel', /\b(?:trains?|trainline|rail ?card|bus|uber|taxis?|petrol|diesel|fuel|parking|car (?:park|wash|insurance|tax|hire)|mot|flights?|easyjet|ryanair|airport|tube(?! of)|tfl|oyster|fares?|tram|ferry|hotel|airbnb|garage|tyres?|tickets? to (?!see))\b/i],
  ['Clothes', /\b(?:shoes?|t-?shirts?|shirts?|clothes|jacket|trainers|dress|jeans|hoodie|coat|socks|pants|underwear|bra|skirt|jumper|trousers|hat|gloves|scarf|uniform|suit|primark|(?:at|in) next|asos|zara|h ?& ?m|vinted|jd sports|sports direct|shein|tk ?maxx|uniqlo|(?:new|football|walking) boots)\b/i],
  ['Health', /\b(?:gym|doctors?|dentist|pharmacy|chemist|boots|superdrug|medicine|prescription|hair\s?(?:cut|dresser'?s?)|barbers?|nails|physio|opticians?|specsavers|glasses|paracetamol|ibuprofen|vitamins|swimming|yoga|therapy|massage|sun ?cream|tooth\w+|shampoo|make ?up)\b/i],
  ['Home', /\b(?:rent|mortgage|bills?|electric(?:ity)?|gas|energy|water|internet|wi-?fi|broadband|council|vodafone|giffgaff|tv licen[cs]e|insurance|furniture|sofa|clean\w*|ikea|b ?& ?q|screwfix|dunelm|argos|plumber|electrician|boiler|paint|bedding|washing|laundry|bin bags|(?:toilet|loo|kitchen) roll|garden\w*|plants?|(?:dog|cat|pet) \w+|vet|nursery|childcare|babysit\w*|batteries|bleach)\b/i],
  ['Food', new RegExp(`\\b(?:food|grocer\\w*|supermarket|(?:weekly|big) shop|snacks?|tesco'?s?|aldi|lidl|sainsbury'?s|asda|morrisons|waitrose|ocado|iceland|co-?op|m ?& ?s|caf[eé]|bakery|sandwich|curry|chinese|sushi|${GROC})(?!\\w)`, 'i')],
  ['Fun', /\b(?:games?|cinema|films?|movies?|concert|gig|netflix|spotify|disney\w*|prime|sky|books?|waterstones|robux|roblox|fortnite|steam|playstation|ps[45]|xbox|nintendo|party|gifts?|presents?|cards?|toys?|lego|museum|zoo|theatre|festival|tickets?|football|golf|bowling|lottery|holiday|flowers|theme park|club)\b/i]];
const category = t => { t = norm(t).slice(0, 400); return (CATS.find(c => c[1].test(t)) || ['Other'])[0]; };
const AMT = '((?:\\d{1,3}(?:,\\d{3})+|\\d{1,9})(?:\\.\\d{1,2})?)', M1 = new RegExp(`([£$€]) ?${AMT} ?(k)?(?!\\w)`, 'i'), M2 = new RegExp(`(?<![\\d.,])${AMT} ?(pounds?|quid|dollars?|bucks|euros?|p(?:ence)?|[£$€])(?!\\w)`, 'i'), M3 = /\b(?:an? )?(tenner|fiver|(?:five|ten|fifteen|twenty|thirty|forty|fifty|hundred)(?= (?:quid|pounds))) ?(?:quid|pounds)?\b/i, M4 = new RegExp(`(?<![\\w.,/:+-])${AMT}(?![\\w/:%]|[.,]\\d|-\\d)(?! (?:min(?:ute)?s?|hours?|days?|nights?|weeks?|months?|years?|people|miles)\\b)`, 'g'), WN = { tenner: 10, fiver: 5, five: 5, ten: 10, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100 };
function money(s, cur, bare) {
  const is = (n, currency, x) => ({ amount: typeof n === 'string' ? +n.replace(/,/g, '') : n, currency, raw: x[0], at: x.index }); let m = s.match(M1), c; if (m) { c = is(m[2], m[1], m); if (m[3]) c.amount *= 1000; return c; }
  if ((m = s.match(M2))) { c = is(m[1], /^[$db]/i.test(m[2]) ? '$' : /^[€e]/i.test(m[2]) ? '€' : '£', m); if (/^p(?:ence)?$/i.test(m[2])) c.amount /= 100; return c; } if ((m = s.match(M3))) return is(WN[m[1].toLowerCase()], '£', m); if (!bare) return null;
  const all = [...s.slice(0, 2000).matchAll(M4)]; m = all.find(x => /\b(?:spent|paid|cost|me|for|was) $/i.test(s.slice(Math.max(0, x.index - 6), x.index))) || all.find(x => /\./.test(x[1])) || all[0]; return m ? is(m[1], cur, m) : null;
}

/* ---------- one thought in, one item out ---------- */
const CHAT = /^(?:(?:hi+|hey+|hello|hiya|yo|ok|okay|lol|haha\w*|yes|yeah|yep|no|nope|nah|thanks?(?: you)?|ta|cheers|bye|goodbye|good ?(?:morning|night|evening|afternoon|job|one)|morning|cool|nice|great|wow|amazing|awesome|please|sorry|never ?mind|hm+|oh|right|well(?: done)?|sure|fine|brilliant|perfect|see you|(?:happy|merry) (?:birthday|christmas|new year)|(?:i )?love (?:you|it|this)|you(?:'re|r| are) .{1,30})(?: (?:so much|very much|again|later|tomorrow|soon|ploob|chancellor|there|mate|everyone|all))*[ !.,]*)+$/i;
const ASK = /^(?:(?:what|who|how|where)(?:'?s)?|why|which|whose)\b|^when(?:'s| (?:is|are|was|do|does|did|will|can|should))\b|^(?:is|are|am|was|were|do|does|did|have|has|should|shall|would|will|can|could|may) (?:i|you|u|he|she|it|we|they|there|this|that|any\w+)\b|^(?:is|does|did|tell me|show me|give me|sing) /i, CMD = /^(?:can|could|would|will) (?:you|u) (?:please |pls )?(?=(?:remind|add|put|note|remember|write|save|set|buy|get|book)\b)/i;
const FEEL = /^(?:(?:i'?m|i am|i feel|feeling)(?: (?:so|very|really|just|a bit|too|still|not))* )(?:tired|bored|hungry|sad|happy|angry|fine|good|ok(?:ay)?|great|ill|sick|cold|hot|stressed|sleepy|knackered|exhausted|sure|lonely|excited|fed up|back|here|home|late|ready|busy|in|at|on)\b|^(?:i )?(?:can'?t|cannot) (?:wait|believe|sleep)|^(?:i )?don'?t (?:worry|know|care|mind|think)\b|^it'?s (?:so |too |really )?(?:raining|cold|hot|sunny|snowing|boring|late|early|fine|ok)\b/i;
const NEG = /^(?:(?:i|we|he|she|they|it|you|mum|dad|sorry) )*(?:(?:ca|wo|could|did|do|does|is|are|was|have|has|would|should)n'?t|cannot|(?:am |is |are )?not)\b/i, FACT = /^(?:i am|i'?m|i (?:like|love|hate|prefer|live|was born)|i don'?t (?:like|eat|drink)|i can'?t eat|i work (?:at|for|in|as)|call me(?! (?:back|at|when|an?|later|on|tomorrow|today|in|if)\b))\b/i;
/* polite or wordy openings that are not part of the task */
const LEADS = [/^(?:please|pls|and|also|then|oh|so|ok|hey|hi|right|just|really|actually|sorry|ploob)\b[ ,]+/i, /^(?:can|could|would) (?:you|u) (?:please )?/i, /^(?:set )?(?:a )?remind(?:er)?(?: me)?\b(?: (?:to|about|that|of|for)\b| ?:)* */i, /^(?:remember to|(?:don'?t|do not|never) (?:let me )?forget(?: (?:to|about|that|the))?|make sure (?:i|to)) /i, /^(?:(?:i|we) )?(?:(?:really|also|still|just) )*(?:(?:need|have|want|ought|got|would like|'d like)(?: got)? to|must|should|gotta|wanna|need) /i, /^(?:i|we)(?:'?ve| have| got)(?: got)? (?:to )?/i, /^got (?:to |an? )/i, /^i'?m (?:going to|gonna) (?=(?:buy|call|pay|clean|finish|do|get|make|email|text|ring|book|cook|wash|start|write|take|send)\b)/i, /^(?:(?:i|we)(?:'ll| will)|i'?m|we'?re|i am|we are) /i, /^(?:there'?s|there is|it'?s|it is) (?:an? |the )?/i, /^add (?=\S)/i, /^(?:i|we) (?=[a-z]+ )/i];
const strip = s => { for (let i = 0, was; i < 4 && was !== s; i++) { was = s; for (const r of LEADS) s = s.replace(r, '') || s; } return s; };
const PASTV = /^(?:(?:i|we|he|she|they) )*(?:just )?(?:went|saw|had|was|were|felt|met|ate|made|played|finished|watched|found|lost|bought|got paid|spent|visited|came|ran|walked|did|sold|won|paid)\b/i, NOTM = /[£$€][\d.,]+ (?:an?|per) (?:hour|day|week|month|year)\b|\b(?:got paid|(?:paid|pays|gave|gives|sent) me|refund(?:ed)?|earn(?:s|ed)?|won|sold|owes?|owed|borrowed|lent|sav(?:ed|ing|ings)|budget|worth|will cost|costs)\b/i;
/* "get" and "need" things that are not shopping */
const ERR = /\b(?:hair ?cut|rid of|kids|him|her|them|prescription|parcels?|dry cleaning|the car|passport|visa|jabs?|sleep|rest|job|petrol|nap|from (?:school|nursery|work|the (?:station|airport|garage)))\b|^(?:home|up|to|ready|dressed|better|on|off|out|in|back|through|started|over|away|going|fit|the (?:bus|train|boiler|bins?|dog|house)|my|our|his|(?:mum|dad|nan)(?! (?:an?|some)\b)|\w+ing)\b|\b(?:fixed|sorted|done|serviced|cleaned|checked|signed|repaired|cut|tested|booked)$|^(?:(?:the|some|an?|my|more) )*(?:gym|dentist|doctors?|homework|meeting|hoovering|laundry|washing|dishes|school|work|revision|ironing|break|holiday|wee|shower|bath|hug|drink|hand|help|chat|football|appointment)$/i, BUY = /^(?:buy|grab|pick up|get) /i;
const put = (kind, t, w) => { const o = { kind, text: cap(t), date: w.date }; if (kind !== 'shop' || w.time) o.time = w.time; if (w.rep) o.rep = w.rep; o._d = w.day; return o; };

function make(raw, ctx, force) { /* _d on the result means the day was spelled out */
  const { now, cur, us } = ctx, N0 = ymd(now); let s = trim(raw.replace(/\s+/g, ' '), ' .!,;:'), m; if (!s) return null; const all = cap(show(s)), note = { kind: 'note', text: all }, fact = { kind: 'fact', text: all }; if (force === 'note') return note; if (force === 'fact') return fact;
  if (!force) { if (s.length > 300) return note; if (CHAT.test(s) || (FEEL.test(s) && !/\d/.test(s))) return null; if (CMD.test(s)) s = s.replace(CMD, ''); else if (s.endsWith('?') || ASK.test(s)) return null; s = trim(s, ' ?'); if (!s) return null; }
  const w = look(s, now, us), neg = NEG.test(s), dated = w.day || w.time || w.rep; let t = strip(w.rest);
  if (!force || force === 'spend') {
    let c = money(s, cur); if (c && !force && NOTM.test(s)) return note; const cue = /\b(?:spent|paid|cost|bought)\b/i.test(s) || (/^(?:i )?(?:just )?(?:got|had|grabbed) .{1,60} for \d+\.\d\d$/i.test(s) && !/\b(?:meeting|appointment|lesson|class)\b/i.test(s) && category(s) !== 'Other');
    if (force || (!neg && (cue || (c && !w.by && !w.rep && !verb(t) && (/^[£$€]/.test(s) || !w.day || w.date <= N0))))) {
      const dig = (x, c) => `${x.slice(0, c.at)} \uE004 ${x.slice(c.at + c.raw.length)}`, p = look(c ? dig(s, c) : s, now, us, true); if (!c && (force || !/bought/i.test(s)) && (c = money(p.rest, cur, true))) p.rest = dig(p.rest, c); else if (c) p.rest = look(dig(s, c).replace('\uE004', '¤'), now, us, true).rest;
      if (c) { let r = p.rest.replace(/\uE004/, '¤').replace(/\b(?:i|we|just|spent|paid|cost(?: me)?|bought)\b/gi, ' ').replace(/\s+/g, ' ').replace(/\b(?:was|is|about|around|only|for|on|at|the) ?¤/i, ' ').replace('¤', ' '); r = tidy(r); if (PASTV.test(s)) r = r.replace(/^.{1,80} and (?:on|for) (?=\S)/i, ''); r = r.replace(/ (?:and|but|it|that)$/i, '').replace(/^(?:went(?: out)?|popped|nipped|been|got|had|grabbed) (?=\S)/i, ''); r = tidy(r.replace(/^(?:(?:on|for|at|to|in|the|some|an?|my) )+(?=\S)/i, '')); return { kind: 'spend', text: cap(r) || 'Something', amount: Math.round(c.amount * 100) / 100, currency: c.currency, category: category(/ in next\b/i.test(s) ? s : r), date: p.day && p.date <= N0 ? p.date : N0, _d: p.day }; }
    } if (force) return null;
  }
  if (!force) {
    if ((m = s.match(/^(?:please )?remember (?:that )?(?!to\b)(.+)/i))) return { kind: 'fact', text: cap(show(m[1])) }; if ((m = s.match(/^(note(?: to self)?|idea|thought)\b ?[:\-,]? ?(.+)/i))) return { kind: 'note', text: /^i/i.test(m[1]) ? 'Idea: ' + show(m[2]) : cap(show(m[2])) };
    const he = /^(?:it|this|that|there|he|she|they|you|i|we)\b/i.test(s), v = verb(s); if (!v && /\b(?:cancell?ed|postponed)\b/i.test(s)) return note;
    if (!v && !he && /^.{1,60}? (?:is|are|was born|has|likes|loves|hates|=) /i.test(s) && (!dated || (/\b(?:birthday|anniversary|born)\b/i.test(s) && s.search(X`\b<M>\b|\d/\d`) >= 0)) || (FACT.test(s) && !/going to|gonna/i.test(s) && !dated) || /^i (?:like|love|hate) /i.test(s)) return fact;
    if ((neg && !/^(?:don'?t|do not) (?:let me )?forget/i.test(s)) || /^(?:i|we|it|he|she|they|you) (?:may|might|could|think|guess|wonder|wish|hope|feel)\b|^maybe\b/i.test(s)) return note; if (PASTV.test(s)) return w.day && w.date <= N0 && /yesterday|last|ago/i.test(s) ? put('event', t, w) : note;
    if (/^(?:the|it|he|she|this|that|they)\b.* (?:is|was|are|were|looks|sat) \w/i.test(w.rest) && (!w.day || w.date <= N0) && !/ing\b/.test(s) || !dated && !/^(?:i|we)\b/i.test(s) && (he || /^the (?:\S+ ){3}/i.test(s) && !TASK.test(s))) return note;
  }
  const need = /^(?:(?:i|we) )?(?:(?:really|also|just) )?need (?!to\b)/i.test(s); if (!force && !w.day && (m = s.match(/^.{0,14}\b(?:out of|low on) (.+)/i))) t = 'buy ' + m[1];
  if (force === 'shop' || (!force && (BUY.test(t) || need || /^(?:new|more) /i.test(t) || groc(t)))) {
    const x = t.replace(BUY, ''), i = x.replace(/^(?:(?:some|more|an?|the|any|me|us) )+(?=\S)/i, ''), g = groc(i) && !/\bkids\b/i.test(i), err = ERR.test(x);
    if (force || /^buy/i.test(t) || (BUY.test(t) ? g || !(err || /^(?:lunch|dinner|coffee|a drink)\b/i.test(x) || (/^pick/i.test(t) && (w.day || w.time))) : g && !dated || need && !w.time && !verb(i) && !err)) return i ? put('shop', i, w) : null;
  }
  if (!t) return null; if (force === 'event') return { ...put('event', t, w), date: w.date || N0 };
  return !force && w.date && !w.by && !verb(t) && (!TASK.test(t) || w.time) ? put('event', t.replace(/^(?:is |are )?(?:(?:an?|the|my|our) )?(?=\S)/i, ''), w) : put('todo', need ? t.replace(/^(?:an?|some) (?=\S)/i, '') : t, w);
}
const full = c => ({ now: c?.now instanceof Date && !isNaN(c.now) ? c.now : new Date(), cur: c?.cur || '£', us: !!c?.us }), pub = it => { if (it) delete it._d; return it; }, one = (raw, ctx, force) => pub(make(guard(raw0(raw)), full(ctx), force));

/* ---------- a whole message in, many items out ---------- */
const KEEP = /\b(?:fish|salt|mac|gin|ben|bangers|vodka|bread|arts) (?:and|&|n) (?:chips|pepper|vinegar|cheese|tonic|butter pudding|jerry'?s|coke|mash|crafts)\b/gi, D1 = '(?:(?:sun|mon|tues?|wed(?:nes|s)?|thu(?:rs?)?|fri|sat(?:ur)?)(?:day)?s?)', DLIST = new RegExp(`(every |each |on )?\\b(${D1}(?:, ?${D1}){0,5},? (?:and|&) (?:every )?${D1})\\b(?!')(?=(?: (?:at|from|@|\\d|morning|evening|night)[^,]{0,20})?[ .!]*$|(.?))`, 'gi');
const CLUE = X`\d|days?\b|tomorrow|tonight|week|month|year|noon|midnight|\b(?:<A>|eve|daily|half|quarter|<M>)\b`, RUN = /(?<=\b(?:(?:sun|mon|tues|wednes|thurs|fri|satur)day|tomorrow|tonight|today|\d ?[ap]m)) (?=(?:buy|call|book|pay|email|text|ring|remind|pick up|get|spent|finish|need to|i need|i have to)\b)/i;
const LEAD = X`^((?:on )?(?:tomorrow|today|tonight|this (?:morning|afternoon|evening|weekend)|(?:next |this )?<D>|(?:sat|sun|mon|wed)(?=:))(?: (?:morning|afternoon|evening|night))?)(?: ?[,:-] ?| (?=(?:i|we|need)\b))(?=\S)`, HEADS = [[/^(?:shopping(?: list)?|groceries|to (?:buy|get)|buy|tesco|aldi|lidl|asda) ?: */i, 'shop'], [/^(?:to ?-?do(?: list)?|tasks?|jobs) ?: */i, 'todo'], [/^(?:diary|calendar) ?: */i, 'event']];
const ADDTO = /^(?:please |can you |could you )*(?:add|put|stick) (.+) (?:to|on|in) (?:my |the |our )?(shopping(?: list)?|list|to ?-?do(?: list)?|diary|calendar)[.!? ]*$/i, WHOLE = /^(?:(?:please )?remember (?!to\b)|note\b|idea\b|(?:i'?m|i|\w+)(?: is)? (?:allergic|like|love|hate|don'?t like|can'?t eat|likes|loves|hates)\b)/i;
function sort(text, ctx, force) {
  ctx = full(ctx); text = raw0(String(text ?? '').slice(0, 20000)); if (!force && text.length < 200 && (calc(text) != null || convert(text))) return [];
  const units = [], over = [], see = t => t.length < 400 && t.search(CLUE) >= 0 ? look(t, ctx.now, ctx.us) : { rest: t }; let head, last, sid = 0;
  for (let line of text.split('\n')) {
    line = trim(line, ' ').replace(/^(?:[-*•+] ?|\(?\d{1,2}[.)] |\[[ xX]?\] ?)+(?=\S)/, ''); if (!line) { head = 0; continue; } let k = force || head, m;
    if (!force) for (const [r, kind] of HEADS) if (r.test(line)) { line = line.replace(r, ''); k = kind; if (!line) head = kind; } if (!line) continue; if (!k && (m = line.match(ADDTO))) { line = m[1]; k = /^t/i.test(m[2]) ? 'todo' : /^[dc]/i.test(m[2]) ? 'event' : 'shop'; }
    line = guard(line).replace(KEEP, x => x.replace(/ (and|&|n) /i, (_, a) => ` ${hide(a)} `)).replace(X`\b<A>, (?=(?:the )?\d{1,2}<O>?(?: of)? ?<M>\b)`, '$1 ');
    /* "swimming monday and wednesday" is two items */
    if (line.length < 2000) line = line.replace(DLIST, (x, p = '', l, a, i) => a && !/^e/i.test(p) && /\w/.test(line.slice(0, i)) ? x : p + l.match(new RegExp(D1, 'gi')).join(L));
    for (let sen of line.split(/;|(?<=[?!])\s+|\.\s+(?=[A-Za-z£])/)) {
      sen = trim(sen, ' ,'); if (!sen) continue; sid++; let lead = ''; if (STATE.test(sen)) last = ''; if (k === 'note' || k === 'fact' || (!k && WHOLE.test(sen))) { units.push({ t: sen, k, sid }); continue; } LEAD.lastIndex = 0; if (k !== 'shop' && k !== 'spend' && (m = LEAD.exec(sen))) { lead = m[1] + ' '; sen = sen.slice(m[0].length); }
      for (let p of sen.split(/(?<!\d),|,(?!\d{3}\b)|\s(?:and then|then|also)\s/i).flatMap(p => k ? p : p.split(RUN))) {
        p = trim(p, ' ,').replace(/^(?:and|also|then|oh|plus|&) /i, ''); if (!p) continue; if (units.length > 199) { over.push(p); continue; }
        const st = strip(p), buys = BUY.test(st) && !ERR.test(st.replace(BUY, '')), timed = x => { x = see(x); return x.rest && (x.day || x.time); }, bits = p.split(k === 'shop' || buys || last === 'shop' || groc(st) ? /\s(?:and|&|\+)\s/i : /\sand\s/i), list = [];
        const shop = k === 'shop' || (!k && (buys || bits.every(b => groc(strip(b))) || (last === 'shop' && !verb(st) && st === p && p.length < 50 && (!see(p).day || groc(see(p).rest)) && !ERR.test(p) && !/[£$€]\d|\b(?:my|is|was|spent|paid)\b|\?$/i.test(p) && !CHAT.test(p) && !ASK.test(p)))), amt = b => !k && /\b(?:spent|paid)\b/i.test(bits[0]) && /^\d+(?:\.\d\d?)? (?:on|for)\b/i.test(b);
        for (const b of bits) { const sb = strip(b); if (!list.length || k === 'shop' || ((sb !== b || !/\b(?:it|them|him|her)\b/i.test(b)) && (shop || (verb(sb) && (/ /.test(sb) || verb(strip(last1(list))))) || sb !== b || /^[£$€]/.test(b) || (M1.test(b) && M1.test(last1(list))) || amt(b) || (timed(b) && timed(last1(list)))))) list.push(b); else list[list.length - 1] += ' and ' + b; }
        for (const b of list) {
          const sb = strip(b), sh = shop && (!verb(sb) || BUY.test(sb)), g = show(sb).replace(BUY, ''), run = sh && g.match(GALL) || [], days = b.match(/[a-z]+(?:\uE003[a-z]+)+/i), kk = k || (amt(b) ? 'spend' : sh && !BUY.test(sb) ? 'shop' : undefined); last = sh ? 'shop' : '';
          if (run.length > 2 && run.join(' ') === g) for (const t of run) units.push({ t, k: 'shop', sid, lead }); /* "milk eggs bread" */ else if (days) for (const d of days[0].split(L)) units.push({ t: b.replace(days[0], DAYS[dow(d)] + (/days$/i.test(d) ? 's' : '')), k: kk, sid }); else units.push({ t: b, k: kk, sid, lead });
        }
      }
    }
  }
  /* a piece that is only a date or time belongs to its neighbour */
  for (let i = 0; i < units.length; i++) {
    const u = units[i], p = units[i - 1], n = units[i + 1]; if (u.k === 'spend' || u.k === 'note' || u.t.length > 60) continue;
    if (p?.sid === u.sid && !p.k && PASTV.test(p.t) && !money(p.t) && /^(?:and )?(?:i |it )?(?:spent|paid|cost)(?: me)? [£$€]?[\d.,]+(?: ?(?:quid|pounds?))?$/i.test(u.t)) { p.t += ' and ' + u.t; units.splice(i--, 1); continue; } const w = see(u.t); if (w.rest || !w.date) continue; const f = p?.sid === u.sid ? see(p.t) : null;
    if (f?.day && w.day && !w.time) units[i] = { ...p, t: `${f.rest} ${u.t}${f.time ? ' at ' + f.time : ''}` }; else if (f && !(f.day && w.day) && !(f.time && w.time)) { p.t += ' ' + u.t; units.splice(i--, 1); } else if (n?.sid === u.sid) { n.t = u.t + ' ' + n.t; units.splice(i--, 1); }
  }
  const res = []; for (const u of units) { const it = make(u.lead && !see(u.t).day ? u.lead + u.t : u.t, ctx, u.k); if (it) res.push({ it, sid: u.sid }); }
  for (let i = res.length - 2; i >= 0; i--) { const a = res[i].it, b = res[i + 1].it; if (res[i].sid === res[i + 1].sid && a.kind === b.kind && !a._d && b._d && /^s/.test(a.kind)) { a.date = b.date; a._d = true; } } /* "milk and eggs tomorrow" */
  if (over.length) res.push({ it: { kind: force && force !== 'spend' ? force : 'note', text: cap(show(over.join(', '))) } }); return res.map(r => pub(r.it));
}

/* ---------- sums, units, finding things ---------- */
const SUMS = [[X`<n> ?% off (?:of )?<n>`, '($2*(1-$1/100))'], [X`<n> (?:with|less|minus|-) <n> ?%(?: off| discount)?`, '($1*(1-$2/100))'], [X`(?:\badd )?<n> ?% (?:on top of|added to|to) <n>`, '($2*(1+$1/100))'], [/(\d)(?: \+| plus) vat\b/g, '$1 + 20%'], [X`<n> (?:\+|plus|and|with) <n> ?%(?: on top| tip)?`, '($1*(1+$2/100))'], [X`<n> ?%(?: tip| vat)? (?:of|on) `, '($1/100)*'], [X`\b(?:split|divide|share) <n> (?:by|between|among|into) <n>(?: (?:people|ways|of us))?`, '($1/$2)'], [X`<n> split (?:by |between )?<n>(?: (?:people|ways|of us))?`, '($1/$2)'], [/\b(?:a )?half of /g, '.5*'], [/\b(?:a )?third of /g, '(1/3)*'], [/\b(?:a )?quarter of /g, '.25*'], [/\b(?:double|twice) /g, '2*'], [/\b(?:the )?(?:square root|sqrt|root)(?: of)? ?/g, '√'], [/ squared/g, '^2'], [/(\d|\)) ?x ?(?=[\d(])/g, '$1*'], [/times|×/g, '*'], [/divided by|÷/g, '/'], [/plus/g, '+'], [/minus|take away/g, '-']];
/* a small calculator: + - * / ^ √ ( ), percentages, splits and fractions */
function calc(s) {
  s = String(s ?? ''); if (s.length > 200 || !/\d/.test(s)) return null; s = trim(norm(s).toLowerCase(), ' .!'); if (/^\d{1,2}\/\d{1,2}\/\d{2,4}$|^0\d{3}/.test(s)) return null;
  s = s.replace(/(?<=\d),(?=\d{3})/g, '').replace(/what(?:'?s| is)|calculate|work out|how much is|[?=£$€,]/g, ' ').replace(/ ?per ?cent/g, '%').replace(/\s+/g, ' ').trim(); for (const [r, t] of SUMS) s = s.replace(r, t);
  if (!/^[\d\s.+\-*/^()√]+$/.test(s) || !/[\d)]\s*[+\-*/^]\s*[\d(.√-]|√/.test(s)) return null; const k = s.match(/\d*\.?\d+|[+\-*/^()√]/g) || []; let i = 0;
  const E = () => { let a = M(); while (k[i] === '+' || k[i] === '-') a = k[i++] === '+' ? a + M() : a - M(); return a; }, M = () => { let a = X(); while (k[i] === '*' || k[i] === '/') a = k[i++] === '*' ? a * X() : a / X(); return a; };
  const X = () => { const a = U(); return k[i] === '^' ? (i++, Math.pow(a, X())) : a; }, U = () => { if (k[i] === '-') { i++; return -U(); } if (k[i] === '√') { i++; return Math.sqrt(U()); } if (k[i] === '(') { i++; const a = E(); i++; return a; } return parseFloat(k[i++]); };
  const v = E(); return i >= k.length && isFinite(v) ? Math.abs(v) > 1e12 ? v : Math.round(v * 1e8) / 1e8 : null;
}
/* names, kind, size, label, plural label, usual partner */
const UNITS = {}; for (const r of 'mm,l,.001,mm,mm,in|cm centimetre,l,.01,cm,cm,in|m metre,l,1,m,m,ft|km kilometre,l,1000,km,km,mile|in inch inche,l,.0254,inch,inches,cm|ft foot feet,l,.3048,foot,feet,m|mi mile,l,1609.344,mile,miles,km|g gram,w,1,g,g,oz|kg kilo,w,1000,kg,kg,lb|oz ounce,w,28.349523125,oz,oz,g|lb pound,w,453.59237,lb,lb,kg|st stone,w,6350.29318,stone,stone,kg|ml,v,1,ml,ml,pint|l litre,v,1000,litre,litres,pint|cup,v,250,cup,cups,ml|pint,v,568.26125,pint,pints,ml|c celsius centigrade,t,1,°C,°C,f|f fahrenheit,t,2,°F,°F,c'.split('|')) { const [n, d, f, a, b, to] = r.split(','); for (const x of n.split(' ')) UNITS[x] = { d, f: +f, a, b, to }; }
const unit = w => { w = (w || '').replace(/(met|lit)er/, '$1re'); return own(UNITS, w) ? UNITS[w] : own(UNITS, w = w.replace(/s$/, '')) ? UNITS[w] : null; }, Q = '(-?\\d{1,12}(?:\\.\\d{1,6})?|an?|one|half an?)', CV = new RegExp(`^(${Q} ?([a-z]+)(?: ?(\\d{1,3}(?:\\.\\d)?)(?: ?(inch(?:es)?|in|lbs?|pounds?))?)?) ?(?:in|to|into|as|=) ?(?:an? )?([a-z]+)$`), CV2 = new RegExp(`^how many ([a-z]+)(?: are| is)?(?: there)?(?: in| to| make)? ?${Q}? ?([a-z]+)$`);
function convert(text) {
  let s = String(text ?? ''), n, a, b, m, x = 0; if (s.length > 120) return null; s = norm(s).toLowerCase().replace(/,(?=\d{3})/g, '').replace(/°|\bdegrees? ?/g, ' ').replace(/(\d)' ?(\d{1,2})"?/g, '$1 foot $2').replace(/\bminus (?=\d)/, '-').replace(/\s+/g, ' ');
  s = trim(s, ' ?.!').replace(/^(?:please |can you |what'?s |what is |how (?:much|long|far|tall|heavy|hot) is )+/, ''); if ((m = s.match(/^convert (-?[\d.]{1,12}) ?([a-z]+)$/)) && (a = unit(m[2]))) s += ' to ' + a.to; s = s.replace(/^convert /, ''); const q = v => /^half/.test(v) ? .5 : /^[ao]|^$/.test(v || '') ? 1 : +v;
  if ((m = s.match(CV))) { n = q(m[2]); a = unit(m[3]); b = unit(m[6]); if (m[4]) { const c = unit(m[5] || { foot: 'in', stone: 'lb' }[a?.a]); if (!c || c.d !== a?.d) return null; x = m[4] * c.f / a.f; } } else if ((m = s.match(CV2))) { n = q(m[2]); a = unit(m[3]); b = unit(m[1]); }
  if (!a || !b || a.d !== b.d || a === b || !isFinite(n) || (n < 0 && a.d !== 't')) return null; n += x; const r = v => Math.abs(v) < 1 && v ? +v.toPrecision(3) : Math.round(v * 100) / 100, v = r(a.d === 't' ? a.f === 1 ? n * 9 / 5 + 32 : (n - 32) * 5 / 9 : n * a.f / b.f);
  const nm = (k, u) => `${k.toLocaleString('en-GB', { maximumFractionDigits: 6 })}${u.d === 't' ? '' : ' '}${k === 1 ? u.a : u.b}`, two = (big, sm, per) => { const t = Math.round(n * a.f / UNITS[sm].f); return `${Math.floor(t / per)} ${big} ${t % per} ${sm}`; }, small = v >= 1 && v < 100;
  return { value: v, unit: v === 1 ? b.a : b.b, text: `${x ? m[1] : nm(r(n), a)} is ${small && b.a === 'foot' ? two('ft', 'in', 12) : small && b.a === 'stone' ? two('stone', 'lb', 14) : nm(v, b)}` };
}
const STOP = new Set('a an the is are was my me i of to on at in for what whats when where who how do does did you your have has had it that and or be can tell about with s im were will would should if so there this our we us his he she they not'.split(' '));
/* too common to decide a match on their own */
const WEAK = new Set('call get buy make go need time day today tomorrow week month year thing new good one two first last next work home pay book take put send done some any more all up out now please list name number big little old back best way people find check start finish want know say ask'.split(' '));
const words = s => (String(s ?? '').toLowerCase().replace(/[’]/g, "'").replace(/'s\b|'/g, '').match(/[\p{L}\p{N}]+/gu) || []).filter(w => !STOP.has(w)), same = (w, x) => w === x || w + 's' === x || x + 's' === w || (w.length > 3 && x.length > 3 && Math.abs(w.length - x.length) < 5 && (x.startsWith(w) || w.startsWith(x)));
function match(q, items) {
  const bag = s => [...new Set(words(String(s ?? '').slice(0, 500)))], a = bag(q).slice(0, 30), list = [...items || []].filter(i => i?.text).map(it => ({ it, b: bag(it.text) })), known = a.map(w => list.some(l => l.b.some(x => same(w, x)))); let best = null, bs = 0;
  for (const { it, b } of list) {
    let sum = 0, strong = 0, hits = 0; a.forEach((w, i) => { const weak = WEAK.has(w), k = b.some(x => same(w, x)) ? 1 : !known[i] && !weak && w.length > 4 && b.some(x => x.length > 3 && !/\d/.test(w + x) && near(w, x, 1) < 2) ? .8 : 0; if (k) { hits++; strong += !weak; sum += weak ? .4 : k; } });
    const whole = hits && hits === a.length && (hits > 1 || hits === b.length), s = sum / Math.sqrt(a.length || 1) + hits * .01 + hits / (b.length || 1) * .05; if ((whole || (strong && s >= .5)) && s > bs) { bs = s; best = it; }
  }
  return best;
}

root.Brain = { sort, one, when, calc, match, ymd, plus, category, cap, words, convert, nextDate };
})(typeof window === 'undefined' ? globalThis : window);
