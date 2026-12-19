#!/usr/bin/env python3
"""Build the 19 December 2026 Commonwealth Games / Brisbane 2032 newsletter
and one static country edition for each of the 24 Delhi 2010 nations.

Scores, names, ranks and divisions come only from data/delhi-2010-ranking-scores.md.
Story facts come only from the verified 19 December 2026 draft.
"""
from __future__ import annotations

import html
import json
import os
import re
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'data', 'delhi-2010-ranking-scores.md')
OUT = os.path.join(ROOT, 'newsletter', 'archery-2030-commonwealth-games-brisbane-2032-olympics')
JSON_OUT = os.path.join(ROOT, 'data', 'delhi-2010-ranking.json')
SITE = 'https://archerycalendars.com'
SLUG = 'archery-2030-commonwealth-games-brisbane-2032-olympics'
MAIN = f'/newsletter/{SLUG}/'
CSSV = 'cwg1219'

COUNTRIES = [
    ('IND', 'India', 'india'),
    ('CAN', 'Canada', 'canada'),
    ('MAS', 'Malaysia', 'malaysia'),
    ('ENG', 'England', 'england'),
    ('AUS', 'Australia', 'australia'),
    ('SCO', 'Scotland', 'scotland'),
    ('CYP', 'Cyprus', 'cyprus'),
    ('NIR', 'Northern Ireland', 'northern-ireland'),
    ('BAN', 'Bangladesh', 'bangladesh'),
    ('NZL', 'New Zealand', 'new-zealand'),
    ('WAL', 'Wales', 'wales'),
    ('MRI', 'Mauritius', 'mauritius'),
    ('NFK', 'Norfolk Island', 'norfolk-island'),
    ('SRI', 'Sri Lanka', 'sri-lanka'),
    ('RSA', 'South Africa', 'south-africa'),
    ('KEN', 'Kenya', 'kenya'),
    ('SIN', 'Singapore', 'singapore'),
    ('NAM', 'Namibia', 'namibia'),
    ('TRI', 'Trinidad and Tobago', 'trinidad-and-tobago'),
    ('IOM', 'Isle of Man', 'isle-of-man'),
    ('JEY', 'Jersey', 'jersey'),
    ('SAM', 'Samoa', 'samoa'),
    ('UGA', 'Uganda', 'uganda'),
    ('TON', 'Tonga', 'tonga'),
]
BY_CODE = {c: (n, s) for c, n, s in COUNTRIES}
DIV_ORDER = [
    "Men's individual recurve",
    "Women's individual recurve",
    "Men's individual compound",
    "Women's individual compound",
]
DIV_HEAD = {
    "## Men's individual recurve (38 archers)": "Men's individual recurve",
    "## Women's individual recurve (22 archers)": "Women's individual recurve",
    "## Men's individual compound (48 archers)": "Men's individual compound",
    "## Women's individual compound (32 archers)": "Women's individual compound",
}

SOURCES = [
    ('https://www.worldarchery.sport/news/202749/archery-confirmed-amdavad-2030-commonwealth-games', 'World Archery, 16 December 2026'),
    ('https://www.commonwealthsport.com/news/4624289/13-sports-confirmed-for-centenary-commonwealth-games-in-india', 'Commonwealth Sport, 16 December 2026'),
    ('https://commonwealthgames.com.au/13-sports-confirmed-for-centenary-commonwealth-games-in-india/', 'Commonwealth Games Australia, 16 December 2026'),
    ('https://commonwealthgames.com.au/australias-archery-history-at-the-commonwealth-games/', 'Commonwealth Games Australia, 9 October 2020'),
    ('https://www.worldarchery.sport/news/100161/7-october-2010-england-gets-first-two-golds', 'World Archery, 7 October 2010'),
    ('https://www.worldarchery.sport/news/202751/archery-recommended-inclusion-brisbane-2032-olympic-programme', 'World Archery, 15 December 2026'),
    ('https://www.olympics.com/cio/news/programme-olympique-de-brisbane-2032-la-commission-executive-du-cio-confirme-les-disciplines-dont-l-admission-est-recommandee-et-celles-necessitant-une-evaluation-plus-approfondie', 'IOC, French edition'),
    ('https://archery.org.au/december-2026-newsletter/', 'Archery Australia, December 2026 Newsletter, 18 December 2026'),
    ('https://commonwealthgames.com.au/sports/archery/', 'Commonwealth Games Australia, archery sport page'),
    ('https://www.commonwealthsport.com/commonwealth-sport/games-reset/sport-programme', 'Commonwealth Sport, Sport Programme framework'),
    ('https://www.worldarchery.sport/news/94101/23-november-2006-archery-returns-commonwealth-games', 'World Archery, 23 November 2006'),
    ('https://www.worldarchery.sport/news/93159/about-archery-commonwealth-games', 'World Archery, 4 October 2010'),
    ('https://extranet.worldarchery.sport/documents/index.php/Events/Congress/ARCHIVES/2001-2025/2011_Torino/Minutes_2011.pdf', 'World Archery Congress minutes, August 2011'),
    ('https://www.commonwealthsport.com/commonwealth-games/glasgow-2014', 'Commonwealth Sport, Glasgow 2014 sport program'),
    ('https://www.commonwealthsport.com/commonwealth-games/gold-coast-2018', 'Commonwealth Sport, Gold Coast 2018 sport program'),
    ('https://www.worldarchery.sport/news/165168/archery-confirms-bid-birmingham-2022-commonwealth-games-inclusion', 'World Archery, 20 December 2018'),
    ('https://www.worldarchery.sport/news/171254/archery-not-be-included-sport-programme-birmingham-2022-commonwealth-games', 'World Archery, 20 June 2019'),
    ('https://www.worldarchery.sport/news/200902/archery-bids-inclusion-victoria-2026-commonwealth-games', 'World Archery, 14 August 2022'),
    ('https://www.worldarchery.sport/news/200965/archery-not-selected-inclusion-victoria-2026-commonwealth-games', 'World Archery, 7 October 2022'),
    ('https://www.commonwealthsport.com/news/4153255/glasgow-confirmed-as-2026-commonwealth-games-hosts', 'Commonwealth Sport, 22 October 2024'),
    ('https://web.archive.org/web/20101008061116/http://results.cwgdelhi2010.org/en/Comp.mvc/Info/ResultList/ARM001901', 'Official Delhi 2010 results, men\'s recurve ranking round, archived'),
    ('https://web.archive.org/web/20101008061126/http://results.cwgdelhi2010.org/en/Comp.mvc/Info/ResultList/ARW001901', 'Official Delhi 2010 results, women\'s recurve ranking round, archived'),
    ('https://web.archive.org/web/20101008065323/http://results.cwgdelhi2010.org/en/Comp.mvc/Info/ResultList/ARM002901', 'Official Delhi 2010 results, men\'s compound ranking round, archived'),
    ('https://web.archive.org/web/20101008065344/http://results.cwgdelhi2010.org/en/Comp.mvc/Info/ResultList/ARW002901', 'Official Delhi 2010 results, women\'s compound ranking round, archived'),
]


def pretty_token(tok: str) -> str:
    if tok.lower() in ('de', 'da', 'van', 'von'):
        return tok.lower()
    if '-' in tok:
        return '-'.join(pretty_token(p) for p in tok.split('-'))
    up = tok.upper()
    if up.startswith('MC') and len(tok) > 2 and tok[2:].isalpha():
        return 'Mc' + tok[2:].capitalize()
    if up.startswith('MAC') and len(tok) > 3 and tok[3:].isalpha():
        return 'Mac' + tok[3:].capitalize()
    if "'" in tok:
        left, right = tok.split("'", 1)
        return left.capitalize() + "'" + right.capitalize()
    return tok[:1].upper() + tok[1:].lower() if tok else tok


def is_surname_token(tok: str) -> bool:
    if tok.lower() in ('de', 'da', 'van', 'von'):
        return True
    if re.fullmatch(r'[A-Za-z]\.', tok):
        return False   # initial such as N. is part of the given names
    letters = re.sub(r'[^A-Za-z]', '', tok)
    if not letters:
        return False
    if letters == letters.upper():
        return True
    # Official sheets sometimes print McCALL / McGIBBON with a lower-case c.
    if re.fullmatch(r'Mc[A-Z]+', tok) or re.fullmatch(r'MAC[A-Z]+', tok):
        return True
    return False


def display_name(official: str) -> str:
    parts = official.split()
    surname, i = [], 0
    while i < len(parts) and is_surname_token(parts[i]):
        surname.append(pretty_token(parts[i]))
        i += 1
    given = parts[i:]
    if not surname or not given:
        return official
    return ' '.join(given + surname)


def parse_scores(text: str):
    rows = []
    current = None
    for line in text.splitlines():
        if line in DIV_HEAD:
            current = DIV_HEAD[line]
            continue
        if line.startswith('## '):
            current = None
            continue
        if not current:
            continue
        m = re.match(r'\| \*{0,2}(\d+)\*{0,2} \| ([^|]+) \| ([A-Z]{3}) \| \*{0,2}(\d+)\*{0,2} \|', line)
        if not m:
            continue
        rank, official, cga, score = int(m.group(1)), m.group(2).strip(), m.group(3), int(m.group(4))
        rows.append({
            'division': current,
            'rank': rank,
            'official_name': official,
            'name': display_name(official),
            'cga': cga,
            'score': score,
        })
    return rows


def esc(s):
    return html.escape(str(s), quote=True)


def page_url(code: str, australia_main=True) -> str:
    name, slug = BY_CODE[code]
    if code == 'AUS' and australia_main:
        return MAIN
    return f'{MAIN}{slug}/'


def country_nav(code: str) -> str:
    opts = []
    links = []
    for c, name, slug in COUNTRIES:
        href = page_url(c)
        sel = ' selected' if c == code else ''
        opts.append(f'<option value="{esc(href)}"{sel}>{esc(name)}</option>')
        if c == code:
            links.append(f'<b>{esc(name)}</b>')
        else:
            links.append(f'<a href="{esc(href)}">{esc(name)}</a>')
    return (
        '<nav class="nl-ctry" aria-label="Country edition">'
        f'<p><b>Country edition:</b> {esc(BY_CODE[code][0])}. Australia is the default on the main article page.</p>'
        '<p><label for="nlCtry">Show this story for</label> '
        f'<select id="nlCtry">{"".join(opts)}</select></p>'
        f'<p class="nl-ctry-links">{" · ".join(links)}</p>'
        '</nav>'
        '<script>document.getElementById("nlCtry").onchange=function(){location.href=this.value;}</script>'
    )


def scores_html(code: str, rows: list) -> str:
    mine = [r for r in rows if r['cga'] == code]
    name = BY_CODE[code][0]
    bits = [
        f'<h2 class="nl-h">{esc(name)} at Delhi 2010: ranking round</h2>',
        f'<p>{esc(name)} had {len(mine)} archer{"s" if len(mine) != 1 else ""} in the Delhi 2010 Commonwealth Games ranking round. '
        'The ranking round was held on Monday 4 October 2010 at the Yamuna Sports Complex. Every division shot the FITA 70m Round, 72 arrows at 70 metres, maximum 720. '
        'The scores and ranks below are the official ranking round results.</p>',
    ]
    by_div = defaultdict(list)
    for r in mine:
        by_div[r['division']].append(r)
    for div in DIV_ORDER:
        group = by_div.get(div) or []
        if not group:
            continue
        bits.append(f'<h3 class="nl-h">{esc(div)}</h3>')
        bits.append('<ul class="nl-scores">')
        for r in group:
            bits.append(
                f'<li>Rank {r["rank"]}: {esc(r["name"])}, {r["score"]} out of 720</li>'
            )
        bits.append('</ul>')
    return '\n'.join(bits)


def photos_html() -> str:
    return '''<figure class="nl-fig"><img src="/img/newsletter-taylor-worth-london-2012.jpg" width="1600" height="1066" alt="Taylor Worth at full draw during the London 2012 Olympic Games" fetchpriority="high"><figcaption>Taylor Worth at full draw during London 2012. Not taken at Delhi 2010.<br><span class="nl-credit">Photo: Andy Rogers, <a href="https://creativecommons.org/licenses/by-sa/2.0/" target="_blank" rel="noopener">CC BY-SA 2.0</a>, via <a href="https://commons.wikimedia.org/wiki/File:Taylor_Worth_(7745179414).jpg" target="_blank" rel="noopener">Wikimedia Commons</a>. Resized for this site. More on the <a href="/#/credits">Photo credits</a> page.</span></figcaption></figure>
<figure class="nl-fig"><img src="/img/newsletter-narendra-modi-stadium-amdavad-2023.jpg" width="1600" height="892" alt="A wide view inside Narendra Modi Stadium in Amdavad (Ahmedabad), taken from the gallery" loading="lazy"><figcaption>Narendra Modi Stadium in 2030 host city Amdavad (Ahmedabad), July 2023. The 2030 archery venue has not yet been named. This is not the archery venue.<br><span class="nl-credit">Photo: A Cricket Premi, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>, via <a href="https://commons.wikimedia.org/wiki/File:Narendra_Modi_Stadium_view_from_the_gallery.jpg" target="_blank" rel="noopener">Wikimedia Commons</a>. Resized for this site. More on the <a href="/#/credits">Photo credits</a> page.</span></figcaption></figure>'''


def shared_open() -> str:
    return '''<p class="nl-greet">Hi archers,</p>
<p>Archery is heading back to the Commonwealth Games. On Wednesday 16 December, Commonwealth Sport confirmed archery for the Centenary Commonwealth Games, to be held in Amdavad (Ahmedabad), India, in 2030. The same week, the International Olympic Committee&rsquo;s Executive Board recommended archery for the Brisbane 2032 Olympic Games.</p>
<p>Archery was one of five sports added to the 2030 program, along with badminton, shooting, squash and wrestling. They join the eight sports confirmed when Amdavad was awarded the Games in November 2025, which brings the program to 13 sports. Commonwealth Sport says archery returns to the Commonwealth Games for the first time in 20 years. It was last on the program at Delhi 2010, when India last hosted the Games, and before that at Brisbane 1982.</p>'''


def history_html(code: str) -> str:
    aus_extra = ''
    if code == 'AUS':
        aus_extra = ' Australia sent 12 archers and won two medals. Matthew Gray, Mathew Masonwells and Taylor Worth beat Malaysia in the final to win the men&rsquo;s recurve team gold, the first Commonwealth Games archery gold for Australia, and Cassie McCall won bronze in the women&rsquo;s individual compound. Australia&rsquo;s men&rsquo;s compound team of Patrick Coghlan, Clint Freeman and Robert Timms finished fourth, losing the bronze medal match to South Africa 234-232.'
    elif code == 'MAS':
        aus_extra = ' Australia&rsquo;s Matthew Gray, Mathew Masonwells and Taylor Worth beat Malaysia in the final to win the men&rsquo;s recurve team gold.'
    elif code == 'RSA':
        aus_extra = ' Australia&rsquo;s men&rsquo;s compound team of Patrick Coghlan, Clint Freeman and Robert Timms finished fourth, losing the bronze medal match to South Africa 234-232.'
    eng_extra = ' England won gold in both the men&rsquo;s and women&rsquo;s compound team events.' if code in ('AUS', 'ENG') else ''
    return f'''<p>Archery has only been a Commonwealth Games sport twice, and it was never dropped by a single decision. Commonwealth Games Australia records that the Brisbane 1982 events were held from 2 to 5 October at the Murarrie Recreation Reserve, with 36 athletes from 15 nations in two events, the men&rsquo;s and women&rsquo;s individual recurve. Australia&rsquo;s Michael Coen won bronze in the men&rsquo;s individual. Delhi 2010 added team events and compound, and drew 140 competitors from 24 nations.{aus_extra}{eng_extra}</p>
<p>The Brisbane 1982 and Delhi 2010 archery events are on the calendar as historical events: <a href="/events/cwg-brisbane-1982-archery/">Brisbane 1982 Commonwealth Games archery</a> and <a href="/events/cwg-delhi-2010-archery/">Delhi 2010 Commonwealth Games archery</a>. Amdavad 2030 and Brisbane 2032 archery dates have not been published, so those Games are not listed as dated calendar events.</p>
<p>So why has archery missed so many Games? It is an optional sport. Commonwealth Games Australia says that means the host country can decide whether to include it on the program or not, and Commonwealth Sport&rsquo;s current framework lists archery among the optional sports a host may include, subject to Commonwealth Sport&rsquo;s approval. When India hosted in Delhi in 2010, the Indian organisers asked for archery to be added, and the Commonwealth Games Federation&rsquo;s Executive Committee agreed.</p>
<p>The hosts since then have not picked it. World Archery said in 2010 that archery would not be held in Glasgow in 2014 due to timing constraints, and it hoped for a return in 2018. At its 2011 Congress, World Archery reported that the Gold Coast had refused to include archery in its bid for the 2018 Games. For Birmingham 2022, Archery GB, World Archery and Archery England put in a proposal, but World Archery reported in June 2019 that a Birmingham 2022 panel decided against recommending archery. Archery Australia and World Archery then applied for the 2026 Games, which were planned for Victoria, but archery was not selected in October 2022. Victoria later pulled out as host, and Glasgow stepped in with a 10-sport program that did not include archery.</p>
<p>&ldquo;We are delighted that archery will be part of the Centenary Commonwealth Games, and we thank Commonwealth Sport and Amdavad 2030 for their confidence in our sport,&rdquo; World Archery President Greg Easton said. &ldquo;Returning to India, where archery was last contested at the Games, makes it even more special.&rdquo;</p>
<p>For Brisbane 2032, archery is one of the first 38 disciplines the IOC Executive Board is recommending to the 147th IOC Session, which will make the final decision in Punta Cana, Dominican Republic, from 28 April to 1 May 2027. So archery is recommended for Brisbane 2032, but not yet confirmed. World Archery notes that archery has been on the Olympic program without a break since Munich 1972.</p>
<p>Archery Australia welcomed both pieces of news, and said the program and disciplines included will be confirmed in 2027. The Commonwealth Sport and World Archery announcements do not say which archery divisions will be contested in 2030. Commonwealth Sport says the Games dates and the full Sport Programme, including further details of the integrated Para sport program, will be confirmed in 2027.</p>
<p>Archery Australia said it has a good relationship with Commonwealth Games Australia as an affiliate member, and that a lot of work has been done to advocate for archery&rsquo;s inclusion. It added that the Australian team is only too pleased to be joining them in 2030.</p>'''


def sources_html() -> str:
    items = ''.join(
        f'<li><a href="{esc(u)}" target="_blank" rel="noopener">{esc(u)}</a> ({esc(lab)})</li>'
        for u, lab in SOURCES
    )
    return f'<h2 class="nl-h">SOURCES</h2>\n<ul class="nl-res">{items}</ul>'


def shell(title, desc, canonical, body, h1, og_image) -> str:
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(title)} | Archery Calendars</title>
<meta name="theme-color" content="#0d1b2a">
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{esc(canonical)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Archery Calendars">
<meta property="og:title" content="{esc(title)} | Archery Calendars">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{esc(canonical)}">
<meta property="og:image" content="{esc(og_image)}">
<meta property="og:locale" content="en_AU">
<meta name="twitter:card" content="summary_large_image">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" sizes="180x180">
<link rel="icon" type="image/png" href="/favicon-32.png" sizes="32x32">
<link rel="icon" type="image/png" href="/favicon-16.png" sizes="16x16">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="preload" href="/fonts/Inter-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/BarlowCondensed-ExtraBold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/styles.css?v={CSSV}">
<script type="text/javascript">
    (function(c,l,a,r,i,t,y){{
        c[a]=c[a]||function(){{(c[a].q=c[a].q||[]).push(arguments)}};
        t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
        y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
    }})(window, document, "clarity", "script", "z660a5ongn");
</script>
</head>
<body data-page="newsletter">
<a class="skip" href="#view">Skip to content</a>
<header class="site-head">
  <div class="wrap head-row">
    <a class="logo" href="/" aria-label="Archery Calendars home"><span class="logo-mark" aria-hidden="true"></span><span>Archery<b>Calendars</b></span></a>
    <nav class="nav" aria-label="Main">
      <a href="/#/home">Home</a>
      <a href="/#/browse">Find events</a>
      <a href="/#/near">Near me</a>
      <a href="/newsletter/" class="on">Newsletter</a>
      <a href="/#/whatsnew">What&rsquo;s new</a>
    </nav>
  </div>
</header>
<main id="view" tabindex="-1">
<section class="phead split nl-head"><div class="wrap"><p class="kicker"><a class="nl-kick" href="/newsletter/">Archery Calendars newsletter</a></p><h1>{h1}</h1><p>Saturday 19 December 2026</p></div></section>
<div class="wrap narrow nl-wrap">
<p class="wn-back"><a href="/newsletter/">&larr; All newsletters</a></p>
<article class="panel nl-body">
{body}
<aside class="nl-cta"><p>Looking for your next shoot? Every event is in one place at <a href="https://archerycalendars.com" target="_blank" rel="noopener">https://archerycalendars.com</a>. Looking at events never needs an account.</p><p><a class="btn gold" href="/">Open the calendar</a></p></aside>
{sources_html()}
</article>
<p class="wn-back"><a href="/newsletter/">&larr; All newsletters</a></p>
</div>
</main>
<footer class="site-foot">
  <div class="wrap">
    <a class="logo" href="/"><span class="logo-mark" aria-hidden="true"></span><span>Archery<b>Calendars</b></span></a>
    <p class="foot-tag"><i>Created by an archer, for archers.</i></p>
    <p class="nl-foot-links"><a href="/">Calendar</a><a href="/newsletter/">Newsletter</a><a href="/#/credits">Photo credits</a><a href="/#/privacy">Privacy &amp; disclaimer</a><a href="/#/whatsnew">What&rsquo;s new</a></p>
  </div>
  <div class="wrap foot-small"><b>Dates come from organisers' public calendars; always check with the organiser.</b> Visits are counted anonymously, and we use Microsoft Clarity to see how the site is used; typed details are hidden (<a href="/#/privacy">privacy</a>).</div>
</footer>
<script data-goatcounter="https://archerycalendars.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>
</body>
</html>
'''


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(text)


def main():
    text = open(SRC, encoding='utf-8').read()
    rows = parse_scores(text)
    if len(rows) != 140:
        raise SystemExit(f'expected 140 ranking rows, got {len(rows)}')
    codes = {r['cga'] for r in rows}
    expected = {c for c, _, _ in COUNTRIES}
    if codes != expected:
        raise SystemExit(f'country codes mismatch: extra {codes - expected} missing {expected - codes}')
    payload = {
        'source': 'data/delhi-2010-ranking-scores.md',
        'round': 'FITA 70m Round, 72 arrows at 70 m, maximum 720',
        'date': '2010-10-04',
        'venue': 'Yamuna Sports Complex, Delhi, India',
        'count': 140,
        'countries': [{'code': c, 'name': n, 'slug': s} for c, n, s in COUNTRIES],
        'rows': rows,
    }
    write(JSON_OUT, json.dumps(payload, ensure_ascii=False, indent=2) + '\n')

    og = SITE + '/img/newsletter-taylor-worth-london-2012.jpg'
    default_title = 'Archery returns to the 2030 Commonwealth Games in India, and is recommended for Brisbane 2032'
    default_desc = 'Commonwealth Sport has confirmed archery for the 2030 Commonwealth Games in Amdavad (Ahmedabad), India, and the IOC Executive Board has recommended archery for the Brisbane 2032 Olympic Games.'

    for code, name, slug in COUNTRIES:
        title = default_title if code == 'AUS' else f'{name} at Delhi 2010, and archery confirmed for the 2030 Commonwealth Games'
        desc = default_desc if code == 'AUS' else f'{name} ranking round scores from Delhi 2010 Commonwealth Games archery, with archery confirmed for Amdavad 2030 and recommended for Brisbane 2032.'
        h1 = default_title if code == 'AUS' else f'{esc(name)}: Delhi 2010 ranking round, and archery confirmed for Amdavad 2030'
        canonical = SITE + (MAIN if code == 'AUS' else f'{MAIN}{slug}/')
        body = '\n'.join([
            country_nav(code),
            scores_html(code, rows),
            shared_open(),
            photos_html(),
            history_html(code),
        ])
        html_page = shell(title, desc, canonical, body, h1 if code != 'AUS' else esc(default_title), og)
        if code == 'AUS':
            write(os.path.join(OUT, 'index.html'), html_page)
            # Shareable Australia URL, canonical to the main article.
            aus_page = html_page.replace(f'<link rel="canonical" href="{SITE + MAIN}">', f'<link rel="canonical" href="{SITE + MAIN}">')
            write(os.path.join(OUT, 'australia', 'index.html'), aus_page)
        else:
            write(os.path.join(OUT, slug, 'index.html'), html_page)
    print('wrote', 1 + len(COUNTRIES), 'newsletter pages and', JSON_OUT)


if __name__ == '__main__':
    main()
