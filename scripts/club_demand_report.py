#!/usr/bin/env python3
"""Print last week's overseas club and federation demand.

Reads the SQL view club_demand_overseas_weekly (or RPC club_demand_weekly_report).
Needs the migration supabase/club_demand.sql applied first.

Auth, in order:
  SUPABASE_SERVICE_ROLE_KEY  – reads the view directly
  SUPABASE_ACCESS_TOKEN      – admin user JWT, calls the RPC
Without a key the script prints the SQL to run in the Supabase SQL editor.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE_URL = "https://sllsqpfqwckwtljzjxli.supabase.co"
AU = {"AUS", "AU", "AUSTRALIA"}


def perth_today() -> dt.date:
    try:
        from zoneinfo import ZoneInfo
        return dt.datetime.now(ZoneInfo("Australia/Perth")).date()
    except Exception:
        return dt.datetime.utcnow().date()


def week_start(day: dt.date) -> dt.date:
    return day - dt.timedelta(days=day.weekday())  # Monday


def last_week_start(today: dt.date | None = None) -> dt.date:
    today = today or perth_today()
    return week_start(today) - dt.timedelta(days=7)


def load_json(path):
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def overseas_names():
    """Club and federation names outside Australia, used to tag search terms."""
    names = {}
    clubs = load_json(os.path.join(ROOT, "data", "clubs.json")).get("clubs") or []
    for c in clubs:
        cc = (c.get("country") or "").upper()
        if not cc or cc in AU:
            continue
        for n in [c.get("name"), *(c.get("aliases") or [])]:
            key = " ".join("".join(ch.lower() if ch.isalnum() else " " for ch in (n or "")).split())
            if len(key) >= 3:
                names[key] = cc
    orgs_path = os.path.join(ROOT, "data", "organisations.json")
    if os.path.exists(orgs_path):
        for o in load_json(orgs_path).get("organisations") or []:
            cc = (o.get("country_code") or "").upper()
            if not cc or cc in AU:
                continue
            key = " ".join("".join(ch.lower() if ch.isalnum() else " " for ch in (o.get("name") or "")).split())
            if len(key) >= 3:
                names[key] = cc
    return names


def sql_for(week: dt.date) -> str:
    return (
        "select week_start, term, kind, country, count\n"
        "from public.club_demand_overseas_weekly\n"
        f"where week_start = date '{week.isoformat()}'\n"
        "order by count desc, kind, term;"
    )


def fetch_rows(week: dt.date):
    url = os.environ.get("SUPABASE_URL", SITE_URL).rstrip("/")
    service = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    token = os.environ.get("SUPABASE_ACCESS_TOKEN", "").strip()
    anon = os.environ.get("SUPABASE_ANON_KEY", "").strip()
    if service:
        q = urllib.parse.urlencode({
            "week_start": f"eq.{week.isoformat()}",
            "select": "week_start,term,kind,country,count",
            "order": "count.desc,kind.asc,term.asc",
        })
        req = urllib.request.Request(
            f"{url}/rest/v1/club_demand_overseas_weekly?{q}",
            headers={"apikey": service, "Authorization": f"Bearer {service}", "Accept": "application/json"},
        )
    elif token:
        body = json.dumps({"p_week_start": week.isoformat()}).encode()
        req = urllib.request.Request(
            f"{url}/rest/v1/rpc/club_demand_weekly_report",
            data=body,
            headers={
                "apikey": anon or token,
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
            method="POST",
        )
    else:
        return None
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return json.loads(resp.read().decode())
    except urllib.error.HTTPError as exc:
        sys.stderr.write(f"Query failed ({exc.code}): {exc.read()[:300]!r}\n")
        return []


def enrich(rows, names):
    out = []
    for r in rows:
        country = (r.get("country") or "").upper()
        term = r.get("term") or ""
        kind = r.get("kind") or ""
        if country in AU:
            continue
        if not country and kind == "search":
            hit = names.get(term)
            if not hit:
                continue
            country = hit
        if not country:
            continue
        out.append({
            "week_start": r.get("week_start"),
            "term": term,
            "kind": kind,
            "country": country,
            "count": int(r.get("count") or 0),
        })
    out.sort(key=lambda x: (-x["count"], x["kind"], x["term"]))
    return out


def print_table(rows, week):
    print(f"Overseas club and federation demand for week starting {week.isoformat()} (Monday, Perth)")
    if not rows:
        print("No overseas rows for that week.")
        return
    print(f"{'count':>6}  {'kind':<20}  {'country':<8}  term")
    for r in rows:
        print(f"{r['count']:6d}  {r['kind']:<20}  {r['country']:<8}  {r['term']}")


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--week", help="Monday of the week to report, YYYY-MM-DD. Default: last week in Perth.")
    ap.add_argument("--sql", action="store_true", help="Print the SQL and exit.")
    args = ap.parse_args()
    week = dt.date.fromisoformat(args.week) if args.week else last_week_start()
    if args.sql:
        print(sql_for(week))
        return 0
    rows = fetch_rows(week)
    if rows is None:
        print("No SUPABASE_SERVICE_ROLE_KEY or SUPABASE_ACCESS_TOKEN in the environment.")
        print("Run this in the Supabase SQL editor after supabase/club_demand.sql is applied:\n")
        print(sql_for(week))
        print("\nOr: python3 scripts/club_demand_report.py --sql")
        return 0
    print_table(enrich(rows, overseas_names()), week)
    return 0


if __name__ == "__main__":
    sys.exit(main())
