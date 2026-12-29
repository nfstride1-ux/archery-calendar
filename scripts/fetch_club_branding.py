#!/usr/bin/env python3
"""Fetch club branding for the dedicated club pages (owner 26 Dec 2026: "if its a dedicated page to this
archery club we should add there home page to the background and use there logo for calendars etc. not just
this club but all of them").

For every club in data/clubs.json it looks for the club's own PUBLIC website:
  * the club record's website (when it is not Facebook / Instagram),
  * the club's own site recorded in data/club_logos.json (source_page),
  * the club's own site linked from its state association's public club directory
    (Archery WA Find Your Club, Archery SA Find a club, Archery Victoria Club information, SQAS club pages).
From that homepage it takes:
  * the club logo (a header <img> whose name/alt/class says "logo", else apple-touch-icon, else a large favicon,
    else og:image only when its file name says logo) -> img/clubs/<id>.webp (max 256 px) + <id>-sm.webp (max 128 px),
  * a desktop capture of the homepage top fold (Playwright, 1280x800) -> img/club-bg/<id>.jpg (max 1280 px wide, q80).
Clubs without their own website but listed with their logo on a state association's public club directory get that
directory logo (same source already used for some WA clubs). Nothing is drawn or invented.
Never fetched: Facebook / Instagram / login-gated pages, archersdiary.com.
Writes data/club_branding.json (backgrounds + homepage per club, with sources) and adds new logos to
data/club_logos.json. Existing logo files are never replaced unless --refresh-logos is given.

Usage: python3 scripts/fetch_club_branding.py [--only id,id] [--no-shots] [--dry-run]
"""
import argparse, io, json, os, re, sys, time, hashlib
from datetime import date
from urllib.parse import urljoin, urlparse, unquote
import requests
from bs4 import BeautifulSoup
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36 ArcheryCalendars-branding/1.0'}
BLOCKED = re.compile(r'(facebook\.com|fb\.com|fb\.me|instagram\.com|archersdiary\.com|assemble\.?sports|tidyhq\.com|google\.com|goo\.gl|flickr\.com|gmpg\.org|wordpress\.(org|com)|w\.org)', re.I)
DIRECTORY_HOSTS = re.compile(r'(archerysqas\.org\.au|spordiregister\.ee)', re.I)
TODAY = date.today().isoformat()

def P(*a): return os.path.join(ROOT, *a)

def host(u):
    try: return urlparse(u).netloc.lower()
    except Exception: return ''

def is_public_site(u):
    if not u or not u.startswith('http'): return False
    h = host(u)
    return bool(h) and not BLOCKED.search(h) and not DIRECTORY_HOSTS.search(h)

def get(url, timeout=20):
    r = requests.get(url, headers=UA, timeout=timeout, allow_redirects=True)
    r.raise_for_status()
    return r

# ---------------- state association directories ----------------
def directory_data():
    """Returns {club_id: {'logo': url, 'site': url, 'page': directory url, 'org': name}} from public state directories."""
    out = {}
    clubs = json.load(open(P('data/clubs.json')))['clubs']
    by_name = {}
    norm = lambda s: re.sub(r'[^a-z0-9]', '', (s or '').lower().replace('&', 'and').replace('inc', ''))
    for c in clubs:
        by_name[norm(c['name'])] = c['id']
        for a in c.get('aliases') or []: by_name.setdefault(norm(a), c['id'])
    alias = {  # directory label -> our club id, where names differ
        'benarabowmenarcheryclub': 'benara-bowmen', 'kalamundagovernorstirlingarchers': 'kgsa',
        'hillsarchers': 'hills-archery-club', 'edenfieldarchers': 'eden-field-archers',
        'aimarchersinmelbourneindoor': 'a-i-m-archers-in-melbourne', 'aimarchersinmelbourne': 'a-i-m-archers-in-melbourne',
        'tooboracarcheryclub': 'tooborac-archers', 'plantaganetcompanyofarchers': 'plantaganet-company-of-archers',
        'ginginshirearchers': 'gingin-shire-archers',
    }
    def match(label):
        n = norm(label)
        if n in alias: return alias[n]
        if n in by_name: return by_name[n]
        for k, v in by_name.items():
            if k and (n.startswith(k) or k.startswith(n)) and min(len(k), len(n)) >= 8: return v
        return None

    # Archery SA – Find a club (table rows: logo | club link | suburb)
    page = 'https://archerysa.org.au/archery-is-for-all/find-a-club/'
    try:
        soup = BeautifulSoup(get(page).text, 'html.parser')
        for tr in soup.find_all('tr'):
            tds = tr.find_all('td')
            if len(tds) < 2: continue
            img = tds[0].find('img')
            a = tds[1].find('a')
            if not a: continue
            cid = match(a.get_text(' ', strip=True))
            if not cid: continue
            logo = (img.get('data-src') or img.get('src')) if img else None
            if logo and logo.startswith('//'): logo = 'https:' + logo
            if logo and logo.startswith('http://'): logo = 'https://' + logo[7:]
            href = a.get('href') or ''
            out.setdefault(cid, {}).update({'logo': logo if logo and logo.startswith('http') else None, 'page': page, 'org': 'Archery SA club directory'})
            if is_public_site(href): out[cid]['site'] = href
    except Exception as e:
        print('ASA directory failed:', e, file=sys.stderr)

    # Archery WA – Find Your Club (cards with "<Club> Logo" images)
    page = 'https://www.archerywa.com.au/FindYourClub'
    try:
        html = get(page).text
        soup = BeautifulSoup(html, 'html.parser')
        for img in soup.find_all('img'):
            alt = img.get('alt') or ''
            if not alt.endswith(' Logo') or alt.startswith('Archery WA'): continue
            src = unquote(img.get('src') or '')
            m = re.search(r'url=([^&]+)', src)
            src = urljoin(page, m.group(1) if m else src)
            if 'ArcheryWA_logo' in src: continue   # placeholder = club has no logo there
            cid = match(alt[:-5])
            if not cid: continue
            out.setdefault(cid, {}).update({'logo': src, 'page': page, 'org': 'Archery WA club directory (club-supplied logo)'})
        # websites listed on the cards
        for card in soup.find_all(href=True):
            href = card['href']
            if not is_public_site(href) or 'archerywa' in host(href) or 'typekit' in host(href) or 'limitlessdevs' in host(href): continue
            # nearest preceding club name
            prev = card.find_previous(string=re.compile(r'Archers|Archery|Bowmen|KGSA'))
            cid = match(prev) if prev else None
            if cid: out.setdefault(cid, {}).setdefault('site', href)
    except Exception as e:
        print('WA directory failed:', e, file=sys.stderr)

    # Archery Victoria – Club information (logo image, then club name and website)
    page = 'https://archeryvic.org.au/club-information/'
    try:
        soup = BeautifulSoup(get(page).text, 'html.parser')
        for img in soup.find_all('img'):
            src = img.get('src') or img.get('data-src') or ''
            if 'AV_logo' in src or not src: continue
            # club name: alt without "Logo", else the text after the image
            label = re.sub(r'\s*Logo\s*$', '', img.get('alt') or '').strip()
            nxt = img.find_next(string=re.compile(r'\w'))
            text_label = (nxt or '').strip()
            cid = match(text_label) or (match(label) if label and label.upper() != 'KBA' else None)
            if label.upper() == 'KBA': cid = 'koondrook-barham-archers'
            if not cid: continue
            out.setdefault(cid, {}).update({'logo': urljoin(page, src), 'page': page, 'org': 'Archery Victoria club directory'})
            # website: first public link before the next club logo
            for a in img.find_all_next('a', href=True):
                if a.find_previous('img') is not img: break
                if is_public_site(a['href']) and 'archeryvic' not in host(a['href']) and 'box.com' not in host(a['href']):
                    out[cid].setdefault('site', a['href']); break
    except Exception as e:
        print('VIC directory failed:', e, file=sys.stderr)

    # SQAS – each club page links to the club's own website
    try:
        clubs_page = get('https://archerysqas.org.au/clubs/').text
        for p in sorted(set(re.findall(r'href="(https://archerysqas\.org\.au/(?:clubs/)?[a-z0-9\-]+/)"', clubs_page))):
            slug = p.rstrip('/').split('/')[-1]
            cid = None
            for c in clubs:
                base = c['id']
                if slug == base or slug.startswith(base) or base.startswith(slug.replace('-inc', '')): cid = c['id']; break
            if slug == 'centenary-archery-club-inc': cid = 'centenary-archers'
            if not cid: continue
            t = get(p).text
            for l in re.findall(r'href="(https?://[^"]+)"', t):
                l = l.replace('&amp;', '&')
                if 'archerysqas' in host(l) or 'ceewp' in host(l) or 'mail.google' in host(l) or 'gmpg.org' in host(l): continue
                if is_public_site(l):
                    out.setdefault(cid, {}).setdefault('site', l); break
    except Exception as e:
        print('SQAS directory failed:', e, file=sys.stderr)
    return out

# ---------------- logo picking on a club homepage ----------------
BAD_LOGO = re.compile(r'(sponsor|facebook|instagram|youtube|twitter|payment|visa|mastercard|paypal|badge|banner|slide|avatar|gravatar|flag|world-?archery|archery-?australia|good-?sports|placeholder|loading|spinner)', re.I)

def pick_logo(page_url, html):
    soup = BeautifulSoup(html, 'html.parser')
    cands = []
    for img in soup.find_all('img'):
        src = img.get('src') or img.get('data-src') or img.get('data-lazy-src') or ''
        if not src or src.startswith('data:'):
            ss = img.get('srcset') or img.get('data-srcset') or ''
            src = ss.split(',')[-1].strip().split(' ')[0] if ss else ''
        if not src: continue
        tag = ' '.join([src, img.get('alt') or '', ' '.join(img.get('class') or []), img.get('id') or ''])
        parent_tag = ' '.join(' '.join(p.get('class') or []) + ' ' + (p.get('id') or '') for p in img.parents if getattr(p, 'get', None))[:400]
        if re.search(r'logo', tag, re.I) or re.search(r'(custom-logo|site-logo|logo)', parent_tag, re.I):
            if BAD_LOGO.search(src): continue
            score = 3 if re.search(r'logo', src, re.I) else 2
            # prefer header logos: earlier in the document
            cands.append((score, -len(cands), urljoin(page_url, src), 'header logo image'))
    for l in soup.find_all('link', rel=True):
        rel = ' '.join(l['rel']).lower()
        if 'apple-touch-icon' in rel and l.get('href'):
            cands.append((1.5, 0, urljoin(page_url, l['href']), 'apple-touch-icon'))
    for l in soup.find_all('link', rel=True):
        rel = ' '.join(l['rel']).lower()
        if 'icon' in rel and 'apple' not in rel and l.get('href'):
            sizes = l.get('sizes') or ''
            big = max([int(x) for x in re.findall(r'(\d+)x', sizes)] or [0])
            if big >= 128 or re.search(r'(192|256|512)', l['href']):
                cands.append((1, big, urljoin(page_url, l['href']), 'large favicon'))
    og = soup.find('meta', property='og:image')
    if og and og.get('content') and re.search(r'logo', og['content'], re.I) and not BAD_LOGO.search(og['content']):
        cands.append((1.2, 0, urljoin(page_url, og['content']), 'og:image logo'))
    cands.sort(reverse=True)
    return [(u, why) for _, _, u, why in cands]

def load_image(url):
    r = get(url, timeout=25)
    data = r.content
    ct = r.headers.get('content-type', '')
    if b'<svg' in data[:2000] or 'svg' in ct:
        return svg_to_png(data)
    im = Image.open(io.BytesIO(data))
    im.load()
    return im

_SVG_PAGE = None
def svg_to_png(data):
    global _SVG_PAGE
    from playwright.sync_api import sync_playwright
    if _SVG_PAGE is None:
        pw = sync_playwright().start()
        br = pw.chromium.launch(executable_path=os.environ.get('CHROME_PATH', '/usr/bin/google-chrome'), args=['--no-sandbox'])
        _SVG_PAGE = br.new_page(viewport={'width': 512, 'height': 512}, device_scale_factor=1)
    pg = _SVG_PAGE
    svg = data.decode('utf-8', 'ignore')
    pg.set_content(f'<html><body style="margin:0;background:transparent"><div id="w" style="display:inline-block">{svg}</div></body></html>')
    pg.eval_on_selector('#w svg', 's => { s.setAttribute("width", 512); s.setAttribute("height", 512); s.style.width="512px"; s.style.height="512px"; }')
    png = pg.locator('#w').screenshot(omit_background=True)
    return Image.open(io.BytesIO(png))

def trim(im):
    im = im.convert('RGBA')
    # trim fully transparent border
    bbox = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    if bbox: im = im.crop(bbox)
    return im

def good_logo(im):
    w, h = im.size
    if min(w, h) < 48: return False
    if max(w, h) / max(1, min(w, h)) > 4.5: return False
    # reject (almost) single-colour images
    small = im.convert('RGBA').resize((32, 32))
    cols = small.getcolors(1024) or []
    visible = [c for n, c in cols if c[3] > 40]
    if len(visible) < 2: return False
    return True

def save_logo(im, cid):
    im = trim(im)
    full = im.copy(); full.thumbnail((256, 256), Image.LANCZOS)
    sm = im.copy(); sm.thumbnail((128, 128), Image.LANCZOS)
    f1, f2 = P('img/clubs', cid + '.webp'), P('img/clubs', cid + '-sm.webp')
    full.save(f1, 'WEBP', quality=88, method=6)
    sm.save(f2, 'WEBP', quality=86, method=6)
    return os.path.relpath(f1, ROOT), os.path.relpath(f2, ROOT), full.size

def mostly_white(im):
    im = im.convert('RGBA').resize((48, 48))
    px = [p for p in im.getdata() if p[3] > 60]
    if not px: return False
    light = sum(1 for r, g, b, a in px if r > 225 and g > 225 and b > 225)
    return light / len(px) > 0.8

def save_bg(png_bytes, cid):
    im = Image.open(io.BytesIO(png_bytes)).convert('RGB')
    if im.width > 1280: im = im.resize((1280, round(im.height * 1280 / im.width)), Image.LANCZOS)
    os.makedirs(P('img/club-bg'), exist_ok=True)
    f = P('img/club-bg', cid + '.jpg')
    q = 80
    im.save(f, 'JPEG', quality=q, optimize=True, progressive=True)
    while os.path.getsize(f) > 170_000 and q > 55:
        q -= 6
        im.save(f, 'JPEG', quality=q, optimize=True, progressive=True)
    return os.path.relpath(f, ROOT), os.path.getsize(f)

def looks_blank(png_bytes):
    im = Image.open(io.BytesIO(png_bytes)).convert('L').resize((64, 40))
    cols = im.getcolors(3000) or []
    return len(cols) < 12

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', default='')
    ap.add_argument('--no-shots', action='store_true')
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--refresh-logos', action='store_true')
    a = ap.parse_args()
    only = set(x for x in a.only.split(',') if x)

    clubs = json.load(open(P('data/clubs.json')))['clubs']
    logos_doc = json.load(open(P('data/club_logos.json')))
    logos = logos_doc['logos']
    brand_path = P('data/club_branding.json')
    brand = json.load(open(brand_path)) if os.path.exists(brand_path) else {'note': '', 'clubs': {}}
    dirs = directory_data()
    report = []

    from playwright.sync_api import sync_playwright
    pw = sync_playwright().start()
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROME_PATH', '/usr/bin/google-chrome'), args=['--no-sandbox'])
    ctx = browser.new_context(viewport={'width': 1280, 'height': 800}, user_agent=UA['User-Agent'], locale='en-AU')

    for c in clubs:
        cid = c['id']
        if only and cid not in only: continue
        # find the club's own public website
        site, site_src = None, None
        if is_public_site(c.get('website') or ''):
            site, site_src = c['website'].strip(), 'club record'
        L = logos.get(cid)
        if not site and L:
            sp = (L.get('source_page') or '').split(' ')[0]
            if is_public_site(sp) and 'archerywa.com.au' not in host(sp):
                site, site_src = sp, 'logo source page'
        if not site and dirs.get(cid, {}).get('site'):
            site, site_src = dirs[cid]['site'], dirs[cid].get('org', 'state directory') + ' link'
        if site and not site_src: site_src = ''
        row = {'id': cid, 'name': c['name'], 'site': site, 'site_src': site_src, 'logo': None, 'bg': None, 'note': ''}

        html, final_url = None, site
        if site:
            try:
                r = get(site)
                if BLOCKED.search(host(r.url)): raise RuntimeError('redirected to a blocked host')
                html, final_url = r.text, r.url
            except Exception as e:
                row['note'] = f'site failed: {type(e).__name__}'

        # ---- logo ----
        have = cid in logos and os.path.exists(P(logos[cid]['file']))
        if (not have or a.refresh_logos) and html:
            for url, why in pick_logo(final_url, html)[:5]:
                if BLOCKED.search(host(url)): continue
                try:
                    im = load_image(url)
                except Exception:
                    continue
                if not good_logo(trim(im)): continue
                if not a.dry_run:
                    f, sm, size = save_logo(im, cid)
                    logos[cid] = {'name': c['name'], 'file': f, 'sm': sm, 'source_url': url, 'source_page': final_url,
                                  'source_type': "club's own website (" + why + ')', 'kind': 'club', 'retrieved': TODAY}
                    if mostly_white(trim(im)): logos[cid]['bg'] = '#0d1b2a'
                row['logo'] = 'site: ' + why
                have = True
                break
        if (not have or (a.refresh_logos and not row['logo'])) and dirs.get(cid, {}).get('logo'):
            url = dirs[cid]['logo']
            try:
                im = load_image(url)
                if good_logo(trim(im)):
                    if not a.dry_run:
                        f, sm, size = save_logo(im, cid)
                        logos[cid] = {'name': c['name'], 'file': f, 'sm': sm, 'source_url': url, 'source_page': dirs[cid]['page'],
                                      'source_type': dirs[cid]['org'], 'kind': 'club', 'retrieved': TODAY}
                        if mostly_white(trim(im)): logos[cid]['bg'] = '#0d1b2a'
                    row['logo'] = 'directory'
                    have = True
            except Exception as e:
                row['note'] += f' dir logo failed: {type(e).__name__}'

        # ---- homepage background ----
        if html and not a.no_shots:
            pg = ctx.new_page()
            try:
                pg.goto(final_url, wait_until='domcontentloaded', timeout=35000)
                try: pg.wait_for_load_state('networkidle', timeout=12000)
                except Exception: pass
                pg.wait_for_timeout(1500)
                # close common cookie / consent banners without clicking anything else
                for sel in ['button:has-text("Accept")', 'button:has-text("Accept all")', 'button:has-text("I agree")', 'button:has-text("Got it")', '#onetrust-accept-btn-handler']:
                    try:
                        b = pg.locator(sel).first
                        if b.is_visible(timeout=300): b.click(timeout=1000); pg.wait_for_timeout(400); break
                    except Exception: pass
                png = pg.screenshot(type='png')
                title = pg.title()
                if looks_blank(png) or re.search(r'(domain|parked|for sale|coming soon|account suspended|not found|403|404)', title, re.I):
                    row['note'] += f' screenshot skipped ({title[:40]})'
                elif not a.dry_run:
                    f, size = save_bg(png, cid)
                    brand['clubs'][cid] = {'bg': f, 'homepage': final_url, 'homepage_from': site_src, 'captured': TODAY,
                                           'kind': 'desktop capture of the club homepage top fold', 'bytes': size, 'title': title[:120]}
                    row['bg'] = f'{size // 1024} KB'
                else:
                    row['bg'] = 'dry'
            except Exception as e:
                row['note'] += f' shot failed: {type(e).__name__}'
            finally:
                pg.close()
        if site and not brand['clubs'].get(cid) and html and not a.dry_run:
            pass
        report.append(row)
        print(f"{cid:42} site={site or '-'}  logo={row['logo'] or ('kept' if have else '-')}  bg={row['bg'] or '-'}  {row['note']}", flush=True)

    browser.close(); pw.stop()
    if not a.dry_run:
        brand['note'] = ("Dedicated club page backgrounds: a desktop capture of each club's own public homepage top fold (1280x800), "
                         "saved by scripts/fetch_club_branding.py. Clubs without their own public website use the plain archery range fallback. "
                         "Facebook / Instagram pages and archersdiary.com are never captured.")
        brand['generated'] = TODAY
        json.dump(brand, open(brand_path, 'w'), indent=1, ensure_ascii=False)
        json.dump(logos_doc, open(P('data/club_logos.json'), 'w'), indent=1, ensure_ascii=False)
    json.dump(report, open('/workspace/club-branding-src/report.json', 'w'), indent=1)

if __name__ == '__main__':
    main()
