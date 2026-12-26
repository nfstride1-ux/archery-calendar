/* Reusable line-times block for event pages. Data: data/line-times/<event-id>.json
   Dates and session times come from that file. Optional per-archer "bale" is shown when present. */
(function (root) {
  'use strict';

  var PILL = ['lt-pill-a', 'lt-pill-b', 'lt-pill-c'];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function daysOf(data) {
    return (data && data.days) ? data.days.slice() : [];
  }

  function archersOf(day) {
    return (day && day.archers && day.archers.length) ? day.archers : [];
  }

  function posted(day) {
    return archersOf(day).length > 0;
  }

  function ymdInZone(date, tz) {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: tz || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(date);
  }

  function dateAtNoonUtc(ymd) {
    return new Date(String(ymd) + 'T12:00:00Z');
  }

  function dayLabel(ymd, tz, style) {
    var opts = style === 'short'
      ? { weekday: 'short', day: 'numeric', month: 'short' }
      : { weekday: 'long', day: 'numeric', month: 'short' };
    opts.timeZone = 'UTC';
    return new Intl.DateTimeFormat('en-AU', opts).format(dateAtNoonUtc(ymd));
  }

  /* Opens on the current venue-local day, or the next upcoming day; after the last day, the final day. */
  function pickDefaultDay(days, tz, now) {
    if (!days || !days.length) return '';
    var today = ymdInZone(now || new Date(), tz || 'UTC');
    var dates = days.map(function (d) { return d.date; }).filter(Boolean).sort();
    if (!dates.length) return '';
    if (dates.indexOf(today) !== -1) return today;
    for (var i = 0; i < dates.length; i++) if (dates[i] >= today) return dates[i];
    return dates[dates.length - 1];
  }

  function parseTime(s) {
    var m = String(s || '').trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (!m) return 99 * 60;
    var h = +m[1] % 12;
    if (/pm/i.test(m[3])) h += 12;
    return h * 60 + (+m[2]);
  }

  function sessionTimes(archers) {
    var seen = {}, out = [];
    (archers || []).forEach(function (a) {
      var t = a.start_time || '';
      if (t && !seen[t]) { seen[t] = 1; out.push(t); }
    });
    out.sort(function (a, b) { return parseTime(a) - parseTime(b); });
    return out;
  }

  function pillClass(time, sessions) {
    var i = sessions.indexOf(time);
    return i >= 0 ? PILL[i % PILL.length] : PILL[0];
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* Instant when `timeStr` (e.g. "8:00 AM") falls on `ymd` in `tz`. */
  function instantInZone(ymd, timeStr, tz) {
    var m = String(timeStr || '').trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (!m) return null;
    var h = (+m[1] % 12) + (/pm/i.test(m[3]) ? 12 : 0), min = +m[2];
    var guess = Date.parse(ymd + 'T' + pad2(h) + ':' + pad2(min) + ':00Z');
    if (isNaN(guess)) return null;
    for (var i = 0; i < 8; i++) {
      var p = {};
      new Intl.DateTimeFormat('en-US', {
        timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
      }).formatToParts(new Date(guess)).forEach(function (x) { p[x.type] = x.value; });
      var local = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
      var want = Date.UTC(+ymd.slice(0, 4), +ymd.slice(5, 7) - 1, +ymd.slice(8, 10), h, min);
      var diff = want - local;
      if (diff === 0) return new Date(guess);
      guess += diff;
    }
    return new Date(guess);
  }

  function clockInZone(date, tz) {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true
    }).format(date).replace(/\u202f/g, ' ').replace(/\s/g, ' ').replace(/am/i, 'AM').replace(/pm/i, 'PM');
  }

  /* "9:00 PM Perth time", or "2:00 AM Monday Perth time" when the Perth date differs. */
  function perthLabel(ymd, timeStr, tz) {
    var d = instantInZone(ymd, timeStr, tz || 'UTC');
    if (!d) return '';
    var clock = clockInZone(d, 'Australia/Perth');
    var srcDay = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
    var perthDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Perth', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
    var extra = perthDay !== srcDay
      ? ' ' + new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Perth', weekday: 'long' }).format(d)
      : '';
    return clock + extra + ' Perth time';
  }

  function weekdayUtc(ymd) {
    return new Intl.DateTimeFormat('en-AU', { timeZone: 'UTC', weekday: 'long' }).format(dateAtNoonUtc(ymd));
  }

  function linksHtml(links) {
    var ok = (links || []).filter(function (k) { return safeUrl(k.url); });
    if (!ok.length) return '';
    return '<p class="lt-links">' + ok.map(function (k) {
      return '<a class="btn alt" href="' + esc(safeUrl(k.url)) + '" target="_blank" rel="noopener noreferrer">' + esc(k.label) + '</a>';
    }).join('') + '</p>';
  }

  function sessionSummaryHtml(day, tz) {
    if (!posted(day)) return '';
    var times = sessionTimes(archersOf(day));
    if (!times.length) return '';
    var items = times.map(function (t) {
      var n = archersOf(day).filter(function (a) { return a.start_time === t; }).length;
      var perth = perthLabel(day.date, t, tz);
      return '<li><b>' + esc(t) + ' Indiana time</b>' + (perth ? ' (' + esc(perth) + ')' : '') +
        ' · ' + n + ' archer' + (n === 1 ? '' : 's') + '</li>';
    }).join('');
    return '<div class="lt-sessions"><p class="lt-sessions-h">' + esc(weekdayUtc(day.date) + ' lineup') +
      '</p><p class="lt-sessions-note">Line times in Indiana (EST, UTC−5), with Perth time (UTC+8) in brackets.</p><ul>' +
      items + '</ul></div>';
  }

  function filterArchers(archers, q) {
    var n = String(q || '').trim().toLowerCase();
    if (!n) return archers.slice();
    return archers.filter(function (a) {
      return String(a.name || '').toLowerCase().indexOf(n) !== -1;
    });
  }

  function flatten(days, onlyDate) {
    var rows = [];
    (days || []).forEach(function (day) {
      if (onlyDate && day.date !== onlyDate) return;
      archersOf(day).forEach(function (a) {
        rows.push({ archer: a, date: day.date });
      });
    });
    return rows;
  }

  function nowFromPage() {
    var q = '';
    try { q = (root.location && (root.location.search || '') + (root.location.hash || '')) || ''; } catch (e) {}
    var m = /(?:\?|&|#)lt_now=([^&#]+)/.exec(q);
    if (m) {
      var d = new Date(decodeURIComponent(m[1].replace(/\+/g, ' ')));
      if (!isNaN(+d)) return d;
    }
    return new Date();
  }

  function dataUrl(eventId, assetBase) {
    var base = assetBase || '';
    return base + 'data/line-times/' + encodeURIComponent(eventId) + '.json';
  }

  function indexUrl(assetBase) {
    var base = assetBase || '';
    return base + 'data/line-times/index.json';
  }

  function assetBaseFrom(el) {
    if (el && el.getAttribute('data-lt-base') != null) return el.getAttribute('data-lt-base');
    /* SEO event pages live at /events/<id>/ (or /pr-preview/pr-N/events/<id>/); app lives at site root. */
    try {
      var path = root.location && root.location.pathname || '';
      if (/\/events\/[^/]+\/?$/.test(path)) return '../../';
    } catch (e) {}
    return '';
  }

  function imgSrc(src, base) {
    if (!src) return '';
    if (/^https?:\/\//i.test(src) || src.charAt(0) === '/') return src;
    return (base || '') + src;
  }

  function rowHtml(archer, date, sessions, showDay, tz) {
    var a = archer;
    var pill = '<span class="lt-pill ' + pillClass(a.start_time, sessions) + '">' + esc(a.start_time || '') + '</span>';
    var meta = [a.age_group, a.class && a.class !== '—' ? a.class : '', a.style].filter(Boolean).join(' · ');
    var bale = a.bale ? '<span class="lt-bale">Bale ' + esc(a.bale) + '</span>' : '';
    var day = showDay && date ? '<span class="lt-day">' + esc(dayLabel(date, tz, 'short')) + '</span>' : '';
    return '<li class="lt-row"><div class="lt-row-main"><div class="lt-name">' + esc(a.name) + '</div>' +
      '<div class="lt-meta">' + esc(meta) + '</div></div><div class="lt-row-side">' + day + bale + pill + '</div></li>';
  }

  function creditFor(data, sel) {
    if (sel === 'all') {
      var bits = [];
      daysOf(data).forEach(function (d) { if (d.credit) bits.push(d.credit); });
      if (bits.length) return bits.join(' ');
    }
    var day = daysOf(data).filter(function (d) { return d.date === sel; })[0];
    if (day && day.credit) return day.credit;
    return data.credit || '';
  }

  function postedLabels(data, tz) {
    return daysOf(data).filter(posted).map(function (d) { return dayLabel(d.date, tz, 'long'); });
  }

  function render(el, data, state) {
    var tz = data.timezone || 'UTC';
    var days = daysOf(data);
    var sel = state.day;
    var q = state.q || '';
    var all = sel === 'all';
    var day = !all ? days.filter(function (d) { return d.date === sel; })[0] : null;
    var rows = flatten(days, all ? null : sel);
    var sessions = sessionTimes(rows.map(function (r) { return r.archer; }));
    var hits = q ? flatten(days, null).filter(function (r) {
      return String(r.archer.name || '').toLowerCase().indexOf(q.trim().toLowerCase()) !== -1;
    }) : [];
    var count = rows.length;
    var hasBale = rows.some(function (r) { return r.archer.bale; });

    var tabs = '<div class="lt-tabs" role="tablist" aria-label="Line times day">' +
      days.map(function (d) {
        var on = !all && sel === d.date;
        var n = archersOf(d).length;
        var lab = dayLabel(d.date, tz, 'short') + (n ? ' (' + n + ')' : '');
        return '<button type="button" class="lt-tab" role="tab" aria-selected="' + (on ? 'true' : 'false') +
          '" data-lt-day="' + esc(d.date) + '"' + (on ? ' tabindex="0"' : ' tabindex="-1"') + '>' + esc(lab) + '</button>';
      }).join('') +
      '<button type="button" class="lt-tab" role="tab" aria-selected="' + (all ? 'true' : 'false') +
        '" data-lt-day="all"' + (all ? ' tabindex="0"' : ' tabindex="-1"') + '>All days</button></div>';

    var search = '<div class="lt-search"><label class="lt-search-lab" for="ltQ">Find an archer</label>' +
      '<input id="ltQ" class="lt-q" type="search" placeholder="Type a name" autocomplete="off" value="' + esc(q) + '"></div>';

    var sessionsBox = '';
    var dayLinks = '';
    if (all) {
      sessionsBox = days.filter(posted).map(function (d) { return sessionSummaryHtml(d, tz); }).join('');
      days.forEach(function (d) { dayLinks += linksHtml(d.links); });
    } else if (day) {
      sessionsBox = sessionSummaryHtml(day, tz);
      dayLinks = linksHtml(day.links);
    }

    var body = '';
    if (!all && day && !posted(day) && !q) {
      var hint = postedLabels(data, tz);
      body = '<p class="lt-empty">Line times for this day have not been posted yet.</p>' +
        (hint.length ? '<p class="lt-hint">Line times are posted for ' + esc(hint.join(', ')) + '. Open that day to view.</p>' : '');
    } else if (q) {
      body = '<p class="lt-count" id="ltCount">' + (hits.length ? hits.length + ' match' + (hits.length === 1 ? '' : 'es') : 'No archers match that name') + '.</p>' +
        (hits.length ? '<ul class="lt-list" id="ltHits">' + hits.map(function (r) {
          return rowHtml(r.archer, r.date, sessions, true, tz);
        }).join('') + '</ul>' : '');
    } else {
      body = '<p class="lt-count" id="ltCount">' + count + ' archer' + (count === 1 ? '' : 's') +
        (all ? ' across posted days' : '') + '.</p>';
    }

    var listRows = q ? [] : rows;
    var details = (all || (day && posted(day)))
      ? '<details class="lt-all"' + (q ? '' : '') + '><summary>Show all ' + count + ' archer' + (count === 1 ? '' : 's') +
        (hasBale ? ' (includes bale)' : '') + '</summary><ul class="lt-list" id="ltFull">' +
        (q ? rows : listRows).map(function (r) {
          return rowHtml(r.archer, r.date, sessions, all, tz);
        }).join('') + '</ul></details>'
      : '';

    var credit = creditFor(data, sel);
    var creditHtml = credit ? '<p class="lt-credit">' + esc(credit) + '</p>' : '';

    var title = 'Line times';
    el.innerHTML = '<section class="panel lt-block" id="lineTimesPanel">' +
      '<h2 class="sec">' + title + '</h2>' + tabs + sessionsBox + dayLinks + search + body + details + creditHtml +
      '</section>';

    var input = el.querySelector('#ltQ');
    if (input && q) {
      try { var end = input.value.length; input.setSelectionRange(end, end); } catch (e) {}
    }
  }

  function bind(el, data, state) {
    el.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('[data-lt-day]');
      if (!btn || !el.contains(btn)) return;
      state.day = btn.getAttribute('data-lt-day');
      render(el, data, state);
      var q = el.querySelector('#ltQ');
      if (q) q.focus({ preventScroll: true });
    });
    el.addEventListener('input', function (e) {
      if (!e.target || e.target.id !== 'ltQ') return;
      state.q = e.target.value;
      render(el, data, state);
      var q = el.querySelector('#ltQ');
      if (q) q.focus({ preventScroll: true });
    });
    el.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      var tabs = [].slice.call(el.querySelectorAll('[data-lt-day]'));
      if (!tabs.length) return;
      var i = tabs.findIndex(function (t) { return t.getAttribute('aria-selected') === 'true'; });
      if (i < 0) i = 0;
      i = e.key === 'ArrowRight' ? (i + 1) % tabs.length : (i - 1 + tabs.length) % tabs.length;
      state.day = tabs[i].getAttribute('data-lt-day');
      render(el, data, state);
      var t = el.querySelector('[data-lt-day="' + state.day + '"]');
      if (t) t.focus();
    });
  }

  function mount(el, opts) {
    if (!el) return Promise.resolve(null);
    var options = opts || {};
    var base = options.assetBase != null ? options.assetBase : assetBaseFrom(el);
    var id = options.eventId || el.getAttribute('data-lt-id');
    if (!id) return Promise.resolve(null);
    /* cache:'no-cache' so a replaced line-times file (time or bale updates) shows on reload. */
    return fetch(dataUrl(id, base) + '?t=' + Date.now(), { cache: 'no-store', credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error('no line times');
      return r.json();
    }).then(function (data) {
      var state = {
        day: pickDefaultDay((function () { var all = daysOf(data), got = all.filter(posted); return got.length ? got : all; })(), data.timezone, options.now || nowFromPage()),
        q: '',
        base: base
      };
      el.setAttribute('data-lt-ready', '1');
      render(el, data, state);
      bind(el, data, state);
      return data;
    }).catch(function () {
      el.innerHTML = '';
      el.removeAttribute('data-lt-ready');
      return null;
    });
  }

  function hasEvent(eventId, assetBase) {
    return fetch(indexUrl(assetBase) + '?t=' + Date.now(), { cache: 'no-store', credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) return false;
      return r.json();
    }).then(function (idx) {
      return Array.isArray(idx) && idx.indexOf(eventId) !== -1;
    }).catch(function () { return false; });
  }


  /* ---------- About tab (data/event-about/<id>.json), shown with the line times on the shoot view ---------- */
  function safeUrl(u) { return /^https?:\/\//i.test(String(u || '')) ? String(u) : ''; }
  function aboutHtml(a) {
    var out = '<section class="panel lt-block lt-about" id="aboutPanel"><h2 class="sec">' + esc(a.title || 'About this event') + '</h2>';
    (a.intro || []).forEach(function (t) { out += '<p>' + esc(t) + '</p>'; });
    (a.sections || []).forEach(function (s) {
      var body = '';
      (s.p || []).forEach(function (t) { body += '<p>' + esc(t) + '</p>'; });
      if (s.ul && s.ul.length) body += '<ul class="lt-ul">' + s.ul.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
      if (s.collapse) {
        out += '<details class="ev-rules"><summary>' + esc(s.h) + '</summary>' + body + '</details>';
      } else {
        out += '<h3 class="lt-h3">' + esc(s.h) + '</h3>' + body;
      }
    });
    var links = (a.links || []).filter(function (k) { return safeUrl(k.url); });
    if (links.length) out += '<p class="lt-links">' + links.map(function (k) {
      return '<a class="btn alt" href="' + esc(safeUrl(k.url)) + '" target="_blank" rel="noopener noreferrer">' + esc(k.label) + '</a>';
    }).join(' ') + '</p>';
    var src = a.source && safeUrl(a.source.url), cf = a.confirmed_with && safeUrl(a.confirmed_with.url);
    if (src) out += '<p class="lt-credit">Summarised in plain words from the <a href="' + esc(src) + '" target="_blank" rel="noopener noreferrer">' + esc(a.source.label || 'organiser page') + '</a>' +
      (cf ? ', checked against the <a href="' + esc(cf) + '" target="_blank" rel="noopener noreferrer">' + esc(a.confirmed_with.label || 'listing') + '</a>' : '') +
      (a.checked ? ' on ' + esc(a.checked) : '') + '. Always confirm details with the organisers.</p>';
    return out + '</section>';
  }

  function getJson(url) {
    return fetch(url + '?t=' + Date.now(), { cache: 'no-store', credentials: 'same-origin' }).then(function (r) {
      return r.ok ? r.json() : null;
    }).catch(function () { return null; });
  }

  /* Mounts line times and/or About into one box. With both, a Line times / About tab strip sits above them. */
  function mountInfo(el, opts) {
    if (!el) return Promise.resolve(null);
    var options = opts || {};
    var base = options.assetBase != null ? options.assetBase : assetBaseFrom(el);
    var id = options.eventId || el.getAttribute('data-lt-id');
    if (!id) return Promise.resolve(null);
    return Promise.all([
      getJson(base + 'data/line-times/index.json'), getJson(base + 'data/event-about/index.json')
    ]).then(function (ix) {
      var hasLt = Array.isArray(ix[0]) && ix[0].indexOf(id) !== -1, hasAb = Array.isArray(ix[1]) && ix[1].indexOf(id) !== -1;
      if (!hasLt && !hasAb) return null;
      return (hasAb ? getJson(base + 'data/event-about/' + encodeURIComponent(id) + '.json') : Promise.resolve(null)).then(function (about) {
        if (!hasLt && !about) return null;
        el.setAttribute('data-lt-ready', '1');
        if (!about) return mount(el, options);
        if (!hasLt) { el.innerHTML = aboutHtml(about); return about; }
        el.innerHTML = '<div class="lt-tabs lt-top" role="tablist" aria-label="Event information">' +
          '<button type="button" class="lt-tab" role="tab" id="evTabLt" aria-selected="true" data-ev-tab="lt">Line times</button>' +
          '<button type="button" class="lt-tab" role="tab" id="evTabAb" aria-selected="false" tabindex="-1" data-ev-tab="ab">About</button></div>' +
          '<div id="evPaneLt" role="tabpanel" aria-labelledby="evTabLt"></div>' +
          '<div id="evPaneAb" role="tabpanel" aria-labelledby="evTabAb" hidden>' + aboutHtml(about) + '</div>';
        var pl = el.querySelector('#evPaneLt'), pa = el.querySelector('#evPaneAb');
        var o2 = {}; for (var k in options) o2[k] = options[k]; o2.assetBase = base;
        mount(pl, o2);
        el.querySelector('.lt-top').addEventListener('click', function (e) {
          var b = e.target.closest && e.target.closest('[data-ev-tab]'); if (!b) return;
          var ab = b.getAttribute('data-ev-tab') === 'ab';
          pl.hidden = ab; pa.hidden = !ab;
          [].forEach.call(el.querySelectorAll('[data-ev-tab]'), function (t) {
            var on = t === b; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.setAttribute('tabindex', on ? '0' : '-1');
          });
        });
        return about;
      });
    });
  }

  var api = {
    mountInfo: mountInfo,
    aboutHtml: aboutHtml,
    pickDefaultDay: pickDefaultDay,
    dayLabel: dayLabel,
    ymdInZone: ymdInZone,
    parseTime: parseTime,
    sessionTimes: sessionTimes,
    pillClass: pillClass,
    instantInZone: instantInZone,
    perthLabel: perthLabel,
    sessionSummaryHtml: sessionSummaryHtml,
    filterArchers: filterArchers,
    flatten: flatten,
    posted: posted,
    mount: mount,
    hasEvent: hasEvent,
    dataUrl: dataUrl
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ACLineTimes = api;
})(typeof window !== 'undefined' ? window : globalThis);
