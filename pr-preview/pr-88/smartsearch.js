/* Smart natural-language search (owner 23 Dec 2026): "where can i shoot in march japan?", "is there any events in denmark in july",
   "3d shoots in wa in may". Understands conversational filler, months and month ranges, years, relative dates (today, this weekend,
   next month, easter, christmas...), seasons (hemisphere-aware), countries and aliases/demonyms, regions/continents, Australian states,
   and entry/price words. Pure logic, no DOM, no network. Plain keyword searches ("perth", "lingkana") are left exactly as before. */
(function (root) {
  const MONL = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const MONTH_IX = {}; MONL.forEach((m, i) => { const l = m.toLowerCase(); MONTH_IX[l] = i; MONTH_IX[l.slice(0, 3)] = i; }); MONTH_IX.sept = 8;
  const PLACES = [
    [['japan','nippon'], ['JPN'], 'Japan'], [['denmark','danmark'], ['DEN'], 'Denmark'],
    [['usa','us','u s a','united states','united states of america','america'], ['USA'], 'United States'],
    [['uk','u k','united kingdom','britain','great britain','england','scotland','wales','northern ireland'], ['GBR'], 'Great Britain'],
    [['new zealand','nz','kiwi','aotearoa'], ['NZL'], 'New Zealand'], [['australia','aus','oz','aussie','aussies'], ['AUS'], 'Australia'],
    [['canada','canadian'], ['CAN'], 'Canada'], [['germany','deutschland'], ['GER','DEU'], 'Germany'], [['france','french'], ['FRA'], 'France'],
    [['italy','italian'], ['ITA'], 'Italy'], [['spain','spanish'], ['ESP'], 'Spain'], [['sweden','swedish'], ['SWE'], 'Sweden'], [['norway','norwegian'], ['NOR'], 'Norway'],
    [['netherlands','holland'], ['NED','NLD'], 'Netherlands'], [['belgium','belgian'], ['BEL'], 'Belgium'], [['austria','austrian'], ['AUT'], 'Austria'],
    [['switzerland','swiss'], ['SUI','CHE'], 'Switzerland'], [['poland','polish'], ['POL'], 'Poland'], [['singapore'], ['SGP','SIN'], 'Singapore'],
    [['malaysia','malaysian'], ['MAS'], 'Malaysia'], [['thailand','thai'], ['THA'], 'Thailand'], [['indonesia','indonesian'], ['INA','IDN'], 'Indonesia'],
    [['south africa',], ['RSA'], 'South Africa'], [['taiwan','taiwanese'], ['TPE','TWN'], 'Taiwan'],
    [['china','chinese'], ['CHN'], 'China'], [['hong kong'], ['HKG'], 'Hong Kong'], [['india','indian'], ['IND'], 'India'], [['brazil','brazilian'], ['BRA'], 'Brazil'],
    [['mexico','mexican'], ['MEX'], 'Mexico'], [['ireland','irish'], ['IRL'], 'Ireland'], [['iceland','icelandic'], ['ISL'], 'Iceland'],
    [['korea','south korea','korean'], ['KOR'], 'South Korea'], [['turkey','turkiye'], ['TUR'], 'Türkiye'], [['luxembourg'], ['LUX'], 'Luxembourg'],
    [['slovakia','slovak'], ['SVK'], 'Slovakia'], [['slovenia'], ['SLO','SVN'], 'Slovenia'], [['hungary','hungarian'], ['HUN'], 'Hungary'],
    [['estonia','estonian'], ['EST'], 'Estonia'], [['ukraine','ukrainian'], ['UKR'], 'Ukraine'], [['croatia','croatian'], ['CRO'], 'Croatia'],
    [['czechia','czech republic','czech'], ['CZE'], 'Czechia'], [['lithuania'], ['LTU'], 'Lithuania'], [['serbia'], ['SRB'], 'Serbia'],
    [['colombia'], ['COL'], 'Colombia'], [['peru'], ['PER'], 'Peru'], [['united arab emirates','uae','dubai','abu dhabi'], ['UAE','ARE'], 'United Arab Emirates'],
    [['french polynesia','tahiti'], ['PYF'], 'French Polynesia'], [['iraq'], ['IRQ'], 'Iraq'], [['senegal'], ['SEN'], 'Senegal'],
    [['el salvador'], ['ESA'], 'El Salvador'], [['guatemala'], ['GUA'], 'Guatemala'], [['ivory coast','cote d ivoire'], ['CIV'], "Côte d'Ivoire"],
    [['europe','european'], ['GBR','DEN','GER','DEU','FRA','ITA','ESP','SWE','NOR','NED','NLD','BEL','AUT','SUI','CHE','POL','IRL','ISL','LUX','SVK','SLO','SVN','HUN','EST','UKR','CRO','CZE','LTU','SRB','TUR'], 'Europe'],
    [['scandinavia','nordic','nordics'], ['DEN','SWE','NOR','ISL'], 'Scandinavia'],
    [['asia','asian'], ['JPN','KOR','CHN','HKG','TPE','TWN','MAS','THA','SGP','SIN','IND','INA','IDN','UAE','ARE','IRQ'], 'Asia'],
    [['north america','north american'], ['USA','CAN','MEX'], 'North America'],
    [['south america','south american','latin america'], ['BRA','COL','PER'], 'South America'],
    [['oceania','australasia','anz'], ['AUS','NZL','PYF'], 'Oceania'],
    [['africa',], ['RSA','SEN','CIV'], 'Africa'],
    [['overseas','abroad','internationally'], ['*'], 'Overseas']
  ];
  const AU_STATES = [['wa','western australia'], ['nsw','new south wales'], ['vic','victoria'], ['qld','queensland'], ['sa','south australia'], ['tas','tasmania'], ['nt','northern territory'], ['act','canberra','australian capital territory']];
  const AU_STATE_LABEL = {wa:'WA', nsw:'NSW', vic:'VIC', qld:'QLD', sa:'SA', tas:'TAS', nt:'NT', act:'ACT'};
  const SOUTH = new Set(['AUS','NZL','RSA','BRA','PER','PYF','COL']);
  const FILLER = new Set(('where can could would i we you me my our shoot shoots shooting shot archery archer archers in on at for the a an is are was be there any some event events competition competitions tournament tournaments ' +
    'during around about what whats which when who how do does did have has show find tell list give looking look want wants to go going see happen happening please of and or with by from ' +
    'calendar calendars available take place held best big major good all every somewhere something anything get').split(' '));
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const mk = (y, m, d) => new Date(y, m, d);
  const lastDay = (y, m) => new Date(y, m + 1, 0).getDate();
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  function norm(q){
    return ' ' + String(q || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[\u2019'`]/g, '').replace(/&/g, ' and ').replace(/\b3\s*-\s*d\b/g, '3d')
      .replace(/\b(jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s*[-\u2013\/]\s*(jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)/g, '$1 to $2')
      .replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  }
  function easter(y){ const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return new Date(y, mo - 1, da); }

  function parseSmartSearch(q, today){
    const now = today ? new Date(today) : new Date(); now.setHours(0, 0, 0, 0);
    const P = {raw: String(q || ''), smart: false, places: [], codes: null, ranges: [], dateLabel: '', keywords: [], nearMe: false, entriesOpen: false, closingSoon: false,
      free: false, prize: false, auState: null, south: false};
    let s = norm(q);
    const strip = re => { if (re.test(s)) { s = s.replace(re, ' '); return true; } return false; };
    if (strip(/ (near me|nearby|near by|closest to me|nearest|close to me|around me|near here) /g)) P.nearMe = true;
    if (strip(/ (entries open|entry open|registrations open|registration open|can still enter|still enter|still open for entry|open for entries|open entries|accepting entries|can register|still register) /g)) P.entriesOpen = true;
    if (strip(/ (closing soon|closes soon|last chance|deadline soon|entries closing|entry deadline|closing) /g)) P.closingSoon = true;
    if (strip(/ (free entry|free|no cost) /g)) P.free = true;
    if (strip(/ (prize money|cash prizes|cash prize|prize pool) /g)) P.prize = true;
    const aliases = []; PLACES.forEach(([al, codes, label]) => al.forEach(a => aliases.push([a, codes, label])));
    aliases.sort((a, b) => b[0].length - a[0].length);
    for (const [a, codes, label] of aliases) {
      const re = new RegExp(' ' + a + ' ', 'g');
      if (!re.test(s)) continue;
      if (a === 'us' && !/ (in|to|the) us /.test(s) && s.trim() !== 'us') continue;
      s = s.replace(re, ' ');
      if (!P.places.some(p => p.label === label)) P.places.push({label, codes});
    }
    if (P.places.length) {
      P.codes = P.places.some(p => p.codes[0] === '*') ? '*' : [...new Set(P.places.flatMap(p => p.codes))];
      P.south = P.codes !== '*' && P.codes.some(c => SOUTH.has(c));
    }
    for (const grp of AU_STATES) if (grp.some(a => s.includes(' ' + a + ' '))) { P.auState = AU_STATE_LABEL[grp[0]]; P.south = true; break; }
    if (!P.places.length && !P.auState && / (perth|sydney|melbourne|brisbane|adelaide|hobart|darwin) /.test(s)) P.south = true;
    const southHemi = (P.places.length || P.auState || P.south) ? P.south : true;
    let year = null; const ym = s.match(/ (20\d\d) /); if (ym) { year = +ym[1]; s = s.replace(ym[0], ' '); }
    const MN = '(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept|sep|oct|nov|dec)';
    const pushMonths = (m1, m2, lab) => {
      const y0 = now.getFullYear();
      const span = y => { const endY = m2 < m1 ? y + 1 : y; return [iso(mk(y, m1, 1)), iso(mk(endY, m2, lastDay(endY, m2)))]; };
      if (year) P.ranges.push(span(year));
      else { for (let y = y0 - 1; y <= y0 + 3; y++) { const r = span(y); if (r[1] >= iso(now)) P.ranges.push(r); } }
      P.dateLabel = lab + (year ? ' ' + year : '');
    };
    const mm = s.match(new RegExp(' (?:between |from )?' + MN + ' (?:to|until|till|through|thru|and) ' + MN + ' '));
    if (mm) { const a = MONTH_IX[mm[1]], b = MONTH_IX[mm[2]]; pushMonths(a, b, MONL[a] + '\u2013' + MONL[b]); s = s.replace(mm[0], ' '); }
    const rel = (lab, from, to) => { P.ranges.push([iso(from), iso(to)]); P.dateLabel = lab; };
    const dow = now.getDay();
    const thisSat = dow === 0 ? addDays(now, -1) : addDays(now, (6 - dow) % 7);
    const R = [
      [/(today|tonight)/, () => rel('Today', now, now)],
      [/tomorrow/, () => rel('Tomorrow', addDays(now, 1), addDays(now, 1))],
      [/next weekend/, () => { const a = addDays(thisSat, 7); rel('Next weekend', a, addDays(a, 1)); }],
      [/(this weekend|weekend|weekends)/, () => rel('This weekend', thisSat < now ? now : thisSat, addDays(thisSat, 1))],
      [/next week/, () => { const mon = addDays(now, ((8 - dow) % 7) || 7); rel('Next week', mon, addDays(mon, 6)); }],
      [/this week/, () => rel('This week', now, addDays(now, (7 - dow) % 7))],
      [/next month/, () => { const d = mk(now.getFullYear(), now.getMonth() + 1, 1); rel('Next month', d, mk(d.getFullYear(), d.getMonth(), lastDay(d.getFullYear(), d.getMonth()))); }],
      [/this month/, () => rel('This month', now, mk(now.getFullYear(), now.getMonth(), lastDay(now.getFullYear(), now.getMonth())))],
      [/(soon|coming up|coming soon|next few weeks)/, () => rel('Coming up', now, addDays(now, 42))],
      [/easter/, () => { let e = easter(year || now.getFullYear()); if (!year && addDays(e, 1) < now) e = easter(now.getFullYear() + 1); rel('Easter', addDays(e, -2), addDays(e, 1)); }],
      [/(christmas|xmas)/, () => { let y = year || now.getFullYear(); if (!year && mk(y, 11, 27) < now) y++; rel('Christmas', mk(y, 11, 18), mk(y + 1, 0, 2)); }],
      [/new year/, () => { let y = year || now.getFullYear(); if (!year && mk(y + 1, 0, 3) < now) y++; rel('New Year', mk(y, 11, 28), mk(y + 1, 0, 3)); }],
      [/school holidays/, () => { const y = year || now.getFullYear();
        [[mk(y, 3, 3), mk(y, 3, 20)], [mk(y, 5, 27), mk(y, 6, 13)], [mk(y, 8, 19), mk(y, 9, 5)], [mk(y, 11, 12), mk(y + 1, 0, 31)], [mk(y - 1, 11, 12), mk(y, 0, 31)]]
          .forEach(([a, b]) => { if (year || b >= now) P.ranges.push([iso(a), iso(b)]); }); P.dateLabel = 'School holidays'; }]
    ];
    if (!P.ranges.length) for (const [re, fn] of R) { const full = new RegExp(' ' + re.source + ' '); if (full.test(s)) { fn(); s = s.replace(new RegExp(' ' + re.source + ' ', 'g'), ' '); break; } }
    if (!P.ranges.length) {
      const SE = {summer: southHemi ? 11 : 5, winter: southHemi ? 5 : 11, spring: southHemi ? 8 : 2, autumn: southHemi ? 2 : 8, fall: southHemi ? 2 : 8};
      const question = / (where|when|what|whats|any|is there|are there|shoot|shoots) /.test(norm(q)) || P.places.length > 0;
      for (const k of Object.keys(SE)) if (new RegExp(' ' + k + ' ').test(s) && question) {
        s = s.replace(new RegExp(' ' + k + ' ', 'g'), ' '); const m1 = SE[k]; pushMonths(m1, (m1 + 2) % 12, k[0].toUpperCase() + k.slice(1)); break; }
    }
    if (!P.ranges.length) {
      const toks = s.trim().split(' ').filter(Boolean);
      const ti = toks.findIndex((t, i) => MONTH_IX[t] !== undefined && !(t === 'may' && (toks[i + 1] === 'i' || toks[i - 1] === 'i')));
      if (ti >= 0) { const m = MONTH_IX[toks[ti]]; toks.splice(ti, 1); s = ' ' + toks.join(' ') + ' '; pushMonths(m, m, MONL[m]); }
    }
    if (year && !P.ranges.length) { P.ranges.push([iso(mk(year, 0, 1)), iso(mk(year, 11, 31))]); P.dateLabel = String(year); }
    const rest = s.trim().split(' ').filter(Boolean);
    const kept = rest.filter(w => !FILLER.has(w));
    P.keywords = kept;
    P.fillerDropped = kept.length !== rest.length;
    P.onlyFiller = P.fillerDropped && !kept.length && !P.places.length && !P.ranges.length && !P.nearMe && !P.entriesOpen && !P.closingSoon && !P.free && !P.prize;
    P.smart = !!(P.nearMe || P.entriesOpen || P.closingSoon || P.free || P.prize || P.places.length || P.ranges.length || (P.fillerDropped && kept.length));
    const chips = [];
    P.places.forEach(p => chips.push(p.label));
    if (P.auState && !P.places.some(p => p.label === 'Australia')) chips.push(P.auState);
    if (P.dateLabel) chips.push(P.dateLabel);
    if (P.entriesOpen) chips.push('Entries open');
    if (P.closingSoon) chips.push('Closing soon');
    if (P.free) chips.push('Free');
    if (P.prize) chips.push('Prize money');
    kept.forEach(w => { if (!(P.auState && AU_STATES.some(g => g.includes(w) && AU_STATE_LABEL[g[0]] === P.auState))) chips.push(w.length <= 3 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)); });
    if (P.auState && !chips.includes(P.auState) && kept.some(w => AU_STATES.some(g => g.includes(w)))) chips.splice(P.places.length, 0, P.auState);
    P.chips = [...new Set(chips)];
    P.keywordQuery = kept.join(' ');
    return P;
  }
  const evStart = x => x.start_date || '';
  const evEnd = x => x.end_date && x.end_date >= (x.start_date || '') ? x.end_date : (x.start_date || '');
  const ccOf = x => x.country_code || (x._intl ? '' : 'AUS');
  function inRanges(x, ranges){ const a = evStart(x), b = evEnd(x); if (!/^\d{4}-\d\d-\d\d$/.test(a)) return false; return ranges.some(([f, t]) => a <= t && b >= f); }
  function inPlace(x, P){ if (!P.codes) return true; if (P.codes === '*') return ccOf(x) !== 'AUS'; return P.codes.includes(ccOf(x)); }
  function statusOk(x, P, now){
    const t = iso(now);
    if (P.entriesOpen) { if (x.entry_close_date && x.entry_close_date < t) return false; if (!(x.entry_close_date || x.registration_url || x.org_status === 'flyer')) return false; }
    if (P.closingSoon) { if (!x.entry_close_date || x.entry_close_date < t || x.entry_close_date > iso(addDays(now, 21))) return false; }
    const txt = [x.fee, x.notes, x.name].filter(v => typeof v === 'string').join(' ');
    if (P.free && !(/\bfree\b|no cost|\$0\b/i.test(txt))) return false;
    if (P.prize && !(/prize|cash/i.test(txt))) return false;
    return true;
  }
  function smartFilter(list, P, today){
    const now = today ? new Date(today) : new Date(); now.setHours(0, 0, 0, 0);
    return list.filter(x => inPlace(x, P) && (!P.ranges.length || inRanges(x, P.ranges)) && statusOk(x, P, now));
  }
  function smartPlaceOnly(list, P){ return list.filter(x => inPlace(x, P)); }
  const api = {parseSmartSearch, smartFilter, smartPlaceOnly};
  Object.assign(root, api);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
