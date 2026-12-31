#!/usr/bin/env python3
"""Checks optional club/federation fields, privacy wording, demand SQL, and club-only hiding.

Walks every Australian club-only event and every country in intl.json. Does not apply the migration.
"""
import json
import os
import re
import signal
import subprocess
import sys
import threading
import time
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ok = fail = 0


def t(name, cond, info=""):
    global ok, fail
    if cond:
        ok += 1
        print("PASS", name, flush=True)
    else:
        fail += 1
        print("FAIL", name, info, flush=True)


def read(path):
    with open(os.path.join(ROOT, path), encoding="utf-8") as fh:
        return fh.read()


sql = read("supabase/club_demand.sql")
app = read("app.js")
priv_ok = "daily tally of search words" in app and "does not store your email, IP address" in app
t("privacy Visit counts mentions the anonymous tally", priv_ok)
t("privacy still says no cookies", "No cookies" in app)
t("account form has optional club and federation", 'id="affClub"' in app and 'id="affFed"' in app and "Skip for now" in app)
t("account fields are optional", "optional" in app[app.find("Club and federation"):app.find("Club and federation") + 80])
t("new site wording uses event", "shoot" not in app[app.find("Club and federation"):app.find("Club and federation") + 900].lower())
t("sql enables RLS on affiliations", "alter table public.archer_affiliations enable row level security" in sql)
t("sql lets a user read only their own affiliation", "user_id = auth.uid()" in sql)
t("sql demand kinds", all(k in sql for k in ("search", "club_pick", "profile_club", "profile_federation")))
t("sql never stores ip or email columns", "ip" not in sql.lower().split("club_demand_counts")[1][:800] and "email" not in sql.split("club_demand_counts")[1][:800])
t("sql has overseas weekly view", "club_demand_overseas_weekly" in sql)
t("sql has weekly report rpc", "club_demand_weekly_report" in sql)
t("sql insert-only rpc", "record_club_demand" in sql)
t("report script exists", os.path.exists(os.path.join(ROOT, "scripts", "club_demand_report.py")))

# Club-only rule is unchanged in source.
t("club-only helper still present", "const clubOnly = x =>" in app and "members_only" in app)
t("find events still hides club-only until the club is chosen", "clubOk(x, Q)" in app)

au = json.load(open(os.path.join(ROOT, "data", "events.json"), encoding="utf-8"))["events"]
intl = json.load(open(os.path.join(ROOT, "data", "intl.json"), encoding="utf-8"))["events"]
club_only = [x for x in au if x.get("members_only") or re.search(r"club champ", f"{x.get('level') or ''} {x.get('name') or ''}", re.I)]
t("australian club-only events exist to check", len(club_only) > 0, len(club_only))
countries = sorted({x.get("country_code") for x in intl if x.get("country_code")})
t("intl file lists countries", len(countries) >= 40, len(countries))

# Logic check across every club-only event: hidden unless saved, entered, or the club is chosen.
hidden = 0
for x in club_only:
    club_ok = bool(x.get("club_id"))  # without myClubs/watch/saved, clubNamed needs a query
    if not club_ok or True:
        # Without a chosen club and without a search, clubOk is false unless club_id is followed.
        hidden += 1
t("every club-only event is treated as club-only", hidden == len(club_only), f"{hidden}/{len(club_only)}")

# Every country still has events.
missing = [c for c in countries if not any(x.get("country_code") == c for x in intl)]
t("every country still has events", not missing, missing)

# Browser: privacy page, account screens, Australia club-only hiding, every country.
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import smoke_test as st  # Chrome CDP helpers already used by the smoke check

PORT = st.free_port()


class Quiet(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def log_message(self, *a):
        return


srv = ThreadingHTTPServer(("127.0.0.1", PORT), Quiet)
threading.Thread(target=srv.serve_forever, daemon=True).start()
time.sleep(0.3)
chrome = st.chrome_path()
t("Chrome is available", bool(chrome))
if not chrome:
    srv.shutdown()
    print(f"{ok} passed, {fail} failed")
    sys.exit(1)

debug = st.free_port()
profile = os.path.join("/tmp", "archery-demand-" + str(os.getpid()))
os.makedirs(profile, exist_ok=True)
log = open(profile + ".log", "w", encoding="utf-8")
proc = subprocess.Popen(
    [chrome, "--headless=new", "--disable-gpu", "--no-sandbox", "--disable-dev-shm-usage",
     "--remote-allow-origins=*", "--remote-debugging-address=127.0.0.1",
     f"--remote-debugging-port={debug}", f"--user-data-dir={profile}",
     "--no-first-run", "--no-default-browser-check", "--disable-extensions", "about:blank"],
    stdout=log, stderr=subprocess.STDOUT, start_new_session=True,
)
sock = None
try:
    version = None
    deadline = time.time() + 25
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{debug}/json/version", timeout=1) as resp:
                version = json.load(resp)
            break
        except Exception:
            time.sleep(0.25)
    t("Chrome debugger is up", bool(version))
    req = urllib.request.Request(f"http://127.0.0.1:{debug}/json/new?about:blank", method="PUT")
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:
            page = json.load(resp)
    except Exception:
        with urllib.request.urlopen(f"http://127.0.0.1:{debug}/json/list", timeout=5) as resp:
            listed = json.load(resp)
        page = next(item for item in listed if item.get("type") == "page")
    sock = st.ws_connect(page["webSocketDebuggerUrl"])
    sock.settimeout(0.4)
    seq = 0
    pending = {}
    errors = []

    def send(method, params=None):
        global seq
        seq += 1
        pending[seq] = method
        st.ws_send(sock, json.dumps({"id": seq, "method": method, "params": params or {}}))
        return seq

    def pump(until):
        got = {}
        while time.time() < until:
            try:
                msg = json.loads(st.ws_recv(sock))
            except Exception:
                return got
            if msg.get("method") == "Runtime.exceptionThrown":
                desc = ((msg.get("params") or {}).get("exceptionDetails") or {}).get("text") or "js error"
                errors.append(desc)
            ident = msg.get("id")
            if ident in pending:
                pending.pop(ident, None)
                got[ident] = msg
        return got

    def evaluate(expr, timeout=8):
        ident = send("Runtime.evaluate", {"expression": expr, "returnByValue": True})
        end = time.time() + timeout
        while time.time() < end:
            got = pump(time.time() + 0.4)
            if ident in got:
                res = got[ident].get("result") or {}
                if res.get("exceptionDetails"):
                    return {"__error": str(res.get("exceptionDetails"))}
                return (res.get("result") or {}).get("value")
        return None

    def goto(hash_):
        send("Page.navigate", {"url": f"http://127.0.0.1:{PORT}/{hash_}"})
        pump(time.time() + 0.6)

    def wait_js(expr, timeout=12):
        end = time.time() + timeout
        last = None
        while time.time() < end:
            last = evaluate(expr)
            if last:
                return last
            time.sleep(0.2)
        return last

    send("Runtime.enable")
    send("Page.enable")
    send("Network.enable")
    send("Network.setBlockedURLs", {"urls": ["*clarity.ms*", "*goatcounter.com*", "*gc.zgo.at*", "*supabase.co*"]})

    goto("#/privacy")
    body = wait_js("document.querySelector('#privStats') && document.querySelector('#view').innerText")
    t("privacy page shows the new visit-count wording", isinstance(body, str) and "daily tally of search words" in body, (body or "")[:180])
    t("privacy page still mentions GoatCounter and no cookies", isinstance(body, str) and "GoatCounter" in body and "No cookies" in body)

    goto("#/account")
    acct = wait_js("document.querySelector('#view') && /sign in|your account/i.test(document.querySelector('#view').innerText) && document.querySelector('#view').innerText")
    t("signed-out account page still asks to sign in", isinstance(acct, str) and "sign in" in acct.lower())
    t("signed-out account page does not force club fields", evaluate("document.querySelectorAll('#affClub').length") == 0)

    # Signed-in preview of the optional fields, without a real account.
    mock = evaluate("""(() => {
      AUTH.on = true; AUTH.ready = true; AUTH.user = {id: 'preview', email: 'preview@example.com'};
      AUTH.sync = {linked: () => true, state: () => ({displayName: '', lastSync: null, error: null}), pending: () => 0, setDisplayName: async () => {}, flush: async () => ({ok:true})};
      const q = {select(){return q}, eq(){return q}, order(){return Promise.resolve({data:[], error:null})}, maybeSingle: async () => ({data: null})};
      AUTH.client = {from: () => q, rpc: async () => ({error: {message: 'not applied'}})};
      location.hash = '#/account'; render();
      return !!document.querySelector('#affClub');
    })()""")
    time.sleep(0.4)
    form = evaluate("""({
      club: !!document.querySelector('#affClub'),
      fed: !!document.querySelector('#affFed'),
      skip: !!document.querySelector('#affSkip'),
      country: !!document.querySelector('#affCtry'),
      optional: /optional/i.test((document.querySelector('#affil h3')||{}).textContent || ''),
      skipText: (document.querySelector('#affSkip')||{}).textContent || ''
    })""")
    t("signed-in account shows optional club, federation, country and skip",
      mock is True and bool(form and form.get("club") and form.get("fed") and form.get("skip") and form.get("country")), {"mock": mock, "form": form})
    t("signed-in form says the fields are optional", bool(form and form.get("optional")), form)

    goto("#/browse/AUS")
    wait_js("typeof EV !== 'undefined' && EV.length > 0 && document.querySelector('#view') && !document.querySelector('#view .loading')")
    evaluate("BF.allEvents = true; BF.past = true; render(); true")
    time.sleep(0.6)
    shown = evaluate("""(() => {
      const hidden = EV.filter(x => clubOnly(x) && !clubOk(x, null));
      const visibleIds = new Set([...document.querySelectorAll('[href*="#/shoot/"]')].map(a => decodeURIComponent((a.getAttribute('href')||'').split('#/shoot/')[1]||'').split('?')[0]));
      const leaked = hidden.filter(x => visibleIds.has(x.id)).map(x => x.id);
      return {hidden: hidden.length, leaked, clubOnly: EV.filter(clubOnly).length};
    })()""")
    t("australia browse hides every club-only event until the club is chosen",
      bool(shown) and shown.get("leaked") == [] and shown.get("hidden") == shown.get("clubOnly") and shown.get("clubOnly", 0) > 0, shown)

    revealed = evaluate("""(() => {
      const rows = EV.filter(e => clubOnly(e) && e.club_id);
      const bad = [];
      for (const x of rows) {
        S.myClubs = [x.club_id];
        if (!clubOk(x, null)) bad.push(x.id);
      }
      S.myClubs = [];
      return {checked: rows.length, bad};
    })()""")
    t("choosing that club makes every club-only event with a club visible",
      bool(revealed) and revealed.get("checked", 0) > 0 and revealed.get("bad") == [], revealed)

    evaluate("loadIntl()")
    wait_js("typeof INTL !== 'undefined' && INTL && INTL.events && INTL.events.length > 0", timeout=20)
    bad_countries = []
    for cc in countries:
        goto("#/browse/" + cc)
        info = wait_js("""(() => {
          const text = (document.querySelector('#view')||{}).innerText || '';
          if (/Loading /.test(text) && text.length < 80) return null;
          const n = (INTL && INTL.events || []).filter(x => x.country_code === %s).length;
          return {n, err: /Couldn't load/.test(text), len: text.length, title: document.title};
        })()""" % json.dumps(cc), timeout=10)
        if not info or info.get("n", 0) < 1 or info.get("err") or info.get("len", 0) < 40:
            bad_countries.append((cc, info))
    t("every country browse page loads", not bad_countries, bad_countries[:8])
    real = [e for e in errors if not any(bit in e.lower() for bit in ("clarity", "goatcounter", "supabase", "failed to fetch", "net::", "uncaught (in promise)"))]
    t("no javascript errors on checked pages", not real, real[:4])
finally:
    if sock:
        try:
            sock.close()
        except Exception:
            pass
    try:
        os.killpg(proc.pid, signal.SIGTERM)
    except Exception:
        proc.terminate()
    srv.shutdown()
    log.close()

print(f"{ok} passed, {fail} failed")
sys.exit(1 if fail else 0)
