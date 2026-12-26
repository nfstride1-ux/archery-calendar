const lt = require(require('path').join(__dirname,'..','line-times.js'));
const data = require(require('path').join(__dirname,'..','data/line-times/nfaa-hoosier-690-pro-am-2026.json'));
const days = data.days;
const tz = data.timezone;
function assert(n, c, i) { console.log((c ? 'JS_PASS ' : 'JS_FAIL ') + n + (c || !i ? '' : ' — ' + i)); }
const fri = '2026-12-04', sat = '2026-12-05', sun = '2026-12-06';
assert('before event -> Friday', lt.pickDefaultDay(days, tz, new Date('2026-12-02T18:00:00+08:00')) === fri);
assert('Indiana Wednesday still before -> Friday', lt.pickDefaultDay(days, tz, new Date('2026-12-02T22:00:00-05:00')) === fri);
assert('Friday local -> Friday', lt.pickDefaultDay(days, tz, new Date('2026-12-04T09:00:00-05:00')) === fri);
assert('Saturday local -> Saturday', lt.pickDefaultDay(days, tz, new Date('2026-12-05T00:30:00-05:00')) === sat);
assert('Sunday local -> Sunday', lt.pickDefaultDay(days, tz, new Date('2026-12-06T23:00:00-05:00')) === sun);
assert('after event -> Sunday', lt.pickDefaultDay(days, tz, new Date('2026-12-07T10:00:00-05:00')) === sun);
const archers = days[1].archers;
assert('filter eskins lowercase', lt.filterArchers(archers, 'eskins').length === 1 && lt.filterArchers(archers, 'eskins')[0].name === 'eskins eskins');
assert('filter ESKINS case', lt.filterArchers(archers, 'ESKINS').length === 1);
assert('filter jimmy gore', lt.filterArchers(archers, 'jimmy gore')[0].name === 'jimmy gore');
assert('filter sadie Hoffman mixed case', lt.filterArchers(archers, 'sadie hoffman')[0].name === 'sadie Hoffman');
assert('sessions order from data not hardcoded', JSON.stringify(lt.sessionTimes(archers)) === JSON.stringify(['7:30 AM','11:30 AM','3:30 PM']));
assert('pill classes follow session order', lt.pillClass('7:30 AM', lt.sessionTimes(archers)) === 'lt-pill-a' && lt.pillClass('11:30 AM', lt.sessionTimes(archers)) === 'lt-pill-b' && lt.pillClass('3:30 PM', lt.sessionTimes(archers)) === 'lt-pill-c');
const withBale = archers.map((a,i) => i === 0 ? Object.assign({}, a, {bale:'12'}) : a);
assert('optional bale does not change count', withBale.length === 386 && withBale[0].bale === '12' && !withBale[1].bale);
console.log('JS_DONE');
const sunArchers = days.find(d => d.date === sun).archers;
assert('sunday sessions order from data', JSON.stringify(lt.sessionTimes(sunArchers)) === JSON.stringify(['8:00 AM','10:00 AM','1:00 PM']));
assert('perth 8:00 AM Sunday is 9:00 PM Perth time', lt.perthLabel(sun, '8:00 AM', tz) === '9:00 PM Perth time');
assert('perth 10:00 AM Sunday is 11:00 PM Perth time', lt.perthLabel(sun, '10:00 AM', tz) === '11:00 PM Perth time');
assert('perth 1:00 PM Sunday is 2:00 AM Monday Perth time', lt.perthLabel(sun, '1:00 PM', tz) === '2:00 AM Monday Perth time');
assert('perth Saturday 11:30 AM crosses to Sunday Perth', lt.perthLabel(sat, '11:30 AM', tz) === '12:30 AM Sunday Perth time');
const html = lt.sessionSummaryHtml(days.find(d => d.date === sun), tz);
assert('sunday lineup box names Sunday lineup and both time zones',
  html.indexOf('Sunday lineup') >= 0 && html.indexOf('8:00 AM Indiana time') >= 0 && html.indexOf('9:00 PM Perth time') >= 0
  && html.indexOf('2:00 AM Monday Perth time') >= 0 && html.indexOf('123 archer') >= 0);
assert('session summary is not a dropdown', html.indexOf('lt-sessions') >= 0 && html.indexOf('details') === -1);
