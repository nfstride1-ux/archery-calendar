# Handoff

Read this file first. Before you stop, add a new entry at the top: who you are, the date and time in Perth (AWST), what is done, what is only half done, what is next, and any decision you made. Sign it. Tag the commit with `[Claude]`, `[ChatGPT]`, `[OpenAI]`, `[Jarvis]`, `[Grok Bot]`, or `[Cursor]`.

The rules for the site are in [PROJECT_RULES.md](PROJECT_RULES.md). Ideas wait in [IDEAS.md](IDEAS.md).

## 2027-01-01 12:13 AWST — [Grok Bot]

- **Who:** Grok Bot, for Nathe.
- **Done:** Corrected Gosnells Archers’ Saturday 2 January 2027 club event after the club said a forecast 44°C limits it to a maximum 72-arrow round. Event id `ad-gosnells-archers-inc-saturday-club-shoot-90-arrow-8-2027-01-02-94406` keeps the same id, URL, Archer’s Diary registration link, and saved-event key. Name is now “Saturday Club Shoot 72 Arrow 8:30am arrive – Gosnells Archers Inc”, matching the current Archer’s Diary feed. Notes say the event is limited to a maximum 72-arrow round because of forecast extreme heat of 44°C; previous 90-arrow registrations were removed and those archers need to re-register for 72 arrows on Archer’s Diary; bring plenty of water, wear sunscreen and a hat, and take regular breaks. `public_note` is set so the generated event page shows that note. Pages rebuilt with `scripts/build_seo.py`. The 9 January 90-arrow event is unchanged. Nightly refresh matches this row by diary URL and feed id, and `ad_apply` leaves the curated name and notes in place. Local smoke 23/23 and seo 21694/0.
- **Half done:** Pull request, then smoke and preview, then squash-merge on Nathe’s standing approval for approved-club corrections, then a live check.
- **Next:** Confirm the live event page and the in-app listing show 72 arrows and the heat note, and that 9 January still says 90 arrows.
- **Decisions:** The event id still contains `90-arrow` so existing links and saved events keep working. Generated pages normally omit notes; this listing opts in with `public_note` because the heat limit has to be visible on the public event page. Other notes stay off those pages.

— [Grok Bot]

## 2026-12-31 18:01 AWST — [Grok Bot]

- **Who:** Grok Bot, for Nathe.
- **Done:** Draft pull request only. Preview, not merged. Optional Club, Federation / governing body, and Country fields on the signed-in Account page (`#/account`). Suggestions come from clubs and organisations already on the calendar, with free text if the name is not listed. Skip for now leaves them blank. Anonymous daily counts of search words, club picks, and saved club/federation names go to a new table with no email, IP, or cookie. Privacy Visit counts wording is updated. Weekly overseas report: SQL view `club_demand_overseas_weekly`, RPC `club_demand_weekly_report`, and `scripts/club_demand_report.py`. Club-only events stay hidden unless that club is chosen. Local smoke 23/23, seo 21604/0, club demand checks 31/31, including every country browse page and every Australian club-only event.
- **Half done:** Preview only. The migration `supabase/club_demand.sql` is in the repo and has **not** been applied to production. Until it is applied, the account fields still show and save on the device; the database copy and the anonymous tally wait for that SQL.
- **Next:** Nathe reviews the pull request and the preview. Apply `supabase/club_demand.sql` only after he approves. Merge only on his explicit OK. ScoreTool’s own account screen still needs the same optional fields, reading and writing `archer_affiliations` / `save_archer_affiliation`.
- **Decisions:** Shared account fields live in `archer_affiliations` with row-level security so each signed-in user can only read and write their own row. Counts are insert-only through `record_club_demand`. The weekly overseas list is last week, Monday start, Perth time. Generated pages were rebuilt because the stylesheet cache tag changed.

— [Grok Bot]

## 2026-12-29 13:35 AWST — [Grok Bot]

- **Who:** Grok Bot, for Nathe.
- **Done:** Brought pull request #77 up to date with main after #96 and #97 squash-merged. The three 22 December flyers were not already on main, so they are kept: `aa-2027-youth`, `ifaa-aprfac-2027`, and `aba-2027-national-safari`. Main's later listing details stay, including ABA branch fields and the 29 December last-checked dates. Youth Championships still get the flyer close date, registrations-open note, and `org_status` `flyer`. Safari stays `no_details`. Pages rebuilt with `scripts/build_seo.py`. What's new keeps the 29 December flyer note and the 22 December flyer note. `whatsnew.js` `?v=fb1229b`. Nathe approved making these live on 29 Dec 2026.
- **Half done:** Local smoke and seo tests, then GitHub `smoke` and `preview`, then squash-merge.
- **Next:** Confirm `scottish-national-indoor-championship-2027`, `dsb-dm-bogen-halle-2027`, `dfbv-dm-halle-2027`, `tac-2027-boyne-mi` and `tac-2027-sd` are still on main after merge.
- **Decisions:** Generated pages were rebuilt rather than hand-merged. No test file was edited.

— [Grok Bot]

## 2026-12-29 13:30 AWST — [Grok Bot]

- **Who:** Grok Bot, for Nathe.
- **Done:** Brought pull request #97 up to date with main after #96 squash-merged. Kept both sides: the three overseas championships from #96 (`scottish-national-indoor-championship-2027`, `dsb-dm-bogen-halle-2027`, `dfbv-dm-halle-2027`) and this week's flyer check (`tac-2027-boyne-mi`, `tac-2027-sd`, flyers for `ac-cdn-indoor-3d-2027` and `tac-2027-mi`). USA counts include the two new TAC events; Great Britain and Germany counts still include the #96 events. Map pins from both sides are kept. Event pages, sitemap and llms.txt rebuilt with `scripts/build_seo.py`. Nathe approved making these live on 29 Dec 2026.
- **Half done:** Local smoke and seo tests, then GitHub `smoke` and `preview`, then squash-merge.
- **Next:** After this pull request is on main, bring #77 up to date the same way.
- **Decisions:** Generated pages were rebuilt rather than hand-merged. Preview folders were left as they are on main. No test file was edited.

— [Grok Bot]

## 2026-12-29 10:45 AWST — [Grok Bot]

- **Who:** Grok Bot, for Nathe.
- **Done:** Tuesday Facebook flyer check, 29 December 2026. Pull request only, preview, not merged. Nothing goes live without Nathe's OK. Last week's flyer pull request #77 was left untouched, and its three flyers were not added again.
  - Flyer only: `ac-cdn-indoor-3d-2027` (2027 Canadian 3D Indoor Championships, 19–21 March 2027, City of Regina Fieldhouse). Image from the Archery Canada Facebook post of 29 Dec 2026. Dates, venue, name and registration URL are unchanged. `org_status` is now `flyer`, the same way pull request #77 marked a listing that had `no_details` and an entry link, so the badge no longer says "No flyer yet".
  - Flyer only: `tac-2027-mi` (Total Archery Challenge – Crystal Mountain, MI, 11–13 June 2027). Image from the Total Archery Challenge Facebook post of 22 Dec 2026. Dates and venue unchanged. The existing Red Lodge flyer on `tac-2027-mt` was not replaced.
  - Added `tac-2027-boyne-mi` — Total Archery Challenge – Boyne Mountain, MI, 4–6 June 2027, Boyne Mountain, 1 Boyne Mountain Rd, Boyne Falls MI 49713. Same Michigan Facebook graphic as its flyer. Source and entry: https://totalarcherychallenge.com/pages/boyne-mountain-mi
  - Added `tac-2027-sd` — Total Archery Challenge – Terry Peak, SD, 18–20 June 2027, Terry Peak Ski Area, 21120 Stewart Slope Rd, Lead SD 57754. Flyer from the Total Archery Challenge Facebook post of 24 Dec 2026. Source and entry: https://totalarcherychallenge.com/pages/terry-peak-sd
- **Date mismatch, listing unchanged:** The Archery Canada Facebook image says March 19–21, 2027, which matches the listing and Archery Canada's page. The same post's caption says March 18–21, 2027, in English and French. The listing dates were not changed.
- **Not added:** Colorado TAC (July 9–11) and Utah TAC (July 15–18). The 29 Dec 2026 Facebook post names those dates but does not show a venue. No other TAC events from the website were added.
- **Half done:** Preview only. Not live until Nathe says so.
- **Next:** Nathe reviews the pull request and the preview. Merge only on his explicit OK.
- **Decisions:** Year 2027 for Boyne and Terry Peak is from Total Archery Challenge's own 2027 events page, and the Crystal Mountain and Red Lodge listings already match the same Facebook graphics. USA counts in `data/intl.json` and `data/intl_countries.json` went up by 2. Map pins are the US Census matches for the two street addresses. Pages rebuilt with `scripts/build_seo.py`. What's new entry added. `whatsnew.js` `?v=fb1229`.

## 2026-12-29 09:50 AWST — [Grok Bot]

- **Who:** Grok Bot, for Nathe.
- **Done:** Tuesday world events sweep. Pull request only, not merged (preview). Added three overseas national championships to `data/intl.json`, checked 29 Dec 2026 against the organisers' pages. Nothing goes live without Nathe's OK.
  - `scottish-national-indoor-championship-2027` — 2027 Scottish National Indoor Championship, 27–28 Mar 2027, University of Stirling, Scotland. Organiser Scottish Archery. Indoor national championship. Official news post dated 11 Nov 2026 says entries are now live. Source: https://www.scottisharchery.org.uk/news/entries-now-live-for-2027-scottish-national-indoor-championship
  - `dsb-dm-bogen-halle-2027` — Deutsche Meisterschaft Bogen Halle 2027, 19–21 Mar 2027, Krafthalle im Landschaftspark Nord, Emscherstraße 71, 47137 Duisburg. Organiser Deutscher Schützenbund. Indoor national championship. Entry deadline 16 Feb 2027. Separate from the DFBV indoor field championship. Source: https://www.dsb.de/schiesssport/ausschreibungen-2027/deutsche-meisterschaften/terminuebersicht
  - `dfbv-dm-halle-2027` — Deutsche Meisterschaft Halle 2027, 13–14 Mar 2027, Erbig-Halle, Steinweg 25, 63743 Aschaffenburg, Deutschland. DFBV indoor field-archery national championship. Registration window 17 Jan to 21 Feb 2027. Source: https://www.dfbv.de/events/deutsche-meisterschaft-halle-2027/
- **Not added:** S3DA Indoor Open, S3DA Vegas Open, Canadian Regional Indoor Championships, ordinary club shoots, Australian events, and IBO state events.
- **Half done:** Not live. The pull request is preview only until Nathe says to merge.
- **Next:** Nathe reviews the preview. Merge only on his explicit OK.
- **Decisions:** Great Britain counts went up by 1 and Germany counts by 2 in `data/intl.json` and `data/intl_countries.json`, the same way earlier curated events were counted. None of the three venues already had a stored pin. Map pins were added from public OpenStreetMap / Wikidata points: University of Stirling campus (Nominatim), Erbig-Halle at Steinweg 25 (Nominatim), and the 170 m Krafthalle / Kraftzentrale at Landschaftspark Duisburg-Nord (OSM way 24949249 / Wikidata Q43062347). No fees, times, emails, or phone numbers were added. No registration URL was stored, because none was in the details given. No test file was edited. Cache `archcal-world1229`.

— [Grok Bot]

## 2026-12-27 20:05 AWST — [Jarvis]

- **Who:** Jarvis, for Nathe.
- **Done:** Draft pull request. `authshare.js` keeps the Supabase sign-in in a chunked cookie for .archerycalendars.com as well as in localStorage, so scoretool.archerycalendars.com opens with the same account. Existing sign-ins move into the cookie on the next visit. Signing out clears both. Other addresses and `/pr-preview/` keep plain localStorage. Cache `archcal-share1227`.
- **Half done:** Live after merge, together with the matching ScoreTool pull request.
- **Next:** Nathe approves. Do not merge without his OK.
- **Decisions:** Only the session itself is shared; the one-time sign-in verifier stays on this site. No database change.

— [Jarvis]

## 2026-12-27 08:20 AWST — [Grok Bot]

- **Who:** Grok Bot.
- **Done:** Pull request. Added Coast Archers Club Championship, Sat 9 Jan 2027, NSW, as `ad-coast-archers-club-championship-2027-01-09` in `data/events.json`. Date and time come from the Archer's Diary CalendarFeed weekly sync on 27 Dec 2026. Venue is Coast Archers, Fred Pinkstone Oval, Peats Ridge NSW 2250. Practice starts at 8:00 AM. Members only. No register link: there are no entry details yet, so the listing says to check with the club. The Bega Valley Christmas Fun Shoot (`taa-2026-bega-christmas`) register link was not changed. What's new entry added; cache stamp `coast1227`; pages rebuilt with `scripts/build_seo.py`.
- **Half done:** Live after merge.
- **Next:** Merge after `smoke` and preview checks are green, then check the live event page.
- **Decisions:** No Archer's Diary or iscored.today registration link. Existing Gosnells listings, WA Indoor naming, membership cards, and the club-only visibility filter were left as they are.

— [Grok Bot]

## 2026-12-25 08:05 AWST — [Grok Bot]

- **Who:** Grok Bot, for Nathe.
- **Done:** Newsletter Nathe approved for Christmas morning, Friday 25 December 2026. `/newsletter/merry-christmas-january-2027-major-events/`. Title and body are the approved copy. No photo. Newest issue on the Newsletter list; older issues stay listed. `NEWS` has this story first, `current: true`, `plain: true`, `global: true`. The 19 December squads and Commonwealth Games stories stay in `NEWS` without `current`, so Latest news is this Christmas card only. `newsItems()` now includes a `global` story on every country home, because `where: ['AUS']` alone would have hidden it from visitors outside Australia. Sitemap, llms.txt, and the generator lines in `scripts/build_seo.py` are updated. Cache `archcal-xmas1225`. `app.js` and `whatsnew.js` `?v=xmas1225`. `privatecal.js` stays out.
- **Half done:** Live after merge.
- **Next:** Merge after `smoke` is green, then check the live article, the Newsletter list, and Latest news on the Australian home and a country home such as the United States.
- **Decisions:** No image, matching the Hicks and squads text-only newsletters. The approved body is used as written, including the two event lists. No extra greeting, sources, or invented photo.

— [Grok Bot]

## 2026-12-22 09:46 AWST — [Grok Bot]

- **Who:** Grok Bot, for Nathe.
- **Done:** Tuesday world events sweep. Pull request only, not merged (preview). Added three United States events to `data/intl.json`, checked 22 Dec 2026 against the organisers' pages. Nothing goes live without Nathe's OK.
  - `nfaa-3d-challenge-2027` — NFAA 3D Challenge 2027, 8–10 Jan 2027, Indiana Convention Center, Indianapolis IN. National event / 3D challenge (not a world-level event). Separate from Rushmore Rumble 2027, which was not changed. Source: https://nfaausa.com/events/national-tournaments/nfaa-3d-challenge-2027
  - `s3da-eastern-indoor-nationals-2027` — 2027 S3DA Eastern Indoor National Championship, 18–21 Feb 2027, Owensboro Convention Center, Owensboro, Kentucky. National indoor. Source: https://s3da.sport80.com/pub/e_locator/events/view/39734
  - `s3da-western-indoor-nationals-2027` — 2027 S3DA Western Indoor National Championship, 5–7 Mar 2027, Easton Salt Lake City Archery Center, Salt Lake City, Utah. National indoor. Source: https://s3da.sport80.com/pub/e_locator/events/view/39735
- **Not added:** 2027 Westman ASA 3D Winter Classic (already open PR #73), S3DA Indoor Open, S3DA Vegas Open, Canadian Regional Indoor Championships, and anything in Australia.
- **Half done:** Not live. The pull request is preview only until Nathe says to merge.
- **Next:** Nathe reviews the preview. Merge only on his explicit OK.
- **Decisions:** USA counts in `data/intl.json` and `data/intl_countries.json` went up by 3, the same way earlier curated events were counted. Map pins for Owensboro and the Easton Salt Lake center reuse coordinates already stored for those venues. The Indiana Convention Center pin was already on file for Rushmore Rumble's venue string, so no new pin was added there. No fees, times, or venues were added beyond the organisers' pages. No organiser email or phone. No test file was edited. Cache `archcal-world1222`.

## 2026-12-22 10:49 AWST — [Grok Bot]

- **Who:** Grok Bot, for Nathe.
- **Done:** Tuesday Facebook flyer check, 22 December 2026. Pull request only, preview, not merged. Attached three flyers from Facebook posts in the last 7 days to listings that were already on the calendar and had no flyer: Archery Australia National Youth Championships 2027 (`aa-2027-youth`), IFAA Asia Pacific Regional Field Archery Championships 2027 (`ifaa-aprfac-2027`), and National Safari Championships 2027 (`aba-2027-national-safari`). Each image is saved as `flyers/<name>.jpg` plus a 640px-wide `-sm.jpg`. Names, dates, venues and other listing details are unchanged, except the Youth Championships: `entry_close_date` is now 2027-02-16, the notes now say registrations are open (Archery Australia Facebook post, 16 December 2026) and that entries close 16 February 2027, and `org_status` is now `flyer` so the app badge no longer says "No flyer yet". `registration_url` is unchanged. Pages rebuilt with `scripts/build_seo.py`. What's new entry added. `whatsnew.js` `?v=fb1222`. No new events. The Archery WA 2027 Event Calendar events and the S3DA Eastern Target National Championship were not added.
- **Half done:** Preview only. Not live until Nathe says so.
- **Next:** Nathe reviews the pull request and the preview. Merge only on his explicit OK.
- **Decisions:** Youth close date and the registrations-open note fit the existing `entry_close_date` and notes fields. The post links to the event page already stored as `source_url`, so `registration_url` stays the Archery Australia how-to-register page.

— [Grok Bot]

## 2026-12-19 15:25 AWST — [Grok Bot]

- **Who:** Grok Bot, for Nathe.
- **Done:** Published the 19 December 2026 newsletter on Archery Australia’s 2027 National Squads. Page `/newsletter/archery-australia-2027-national-squads/`. No photo. The 50 athlete names are as in the approved copy, checked against Archery Australia’s 16 December announcement. `NEWS` has this story `current: true`, `plain: true`, `where: ['AUS']`. The Commonwealth Games story stays `current: true`, so the Australian home shows both cards. On a computer the two cards sit side by side; other country homes still show one Commonwealth Games card. On a phone both Australian stories stay in the Latest news drop-down. Newsletter list, sitemap, llms.txt, and the generator lines in `scripts/build_seo.py` are updated. Cache `archcal-squads1219`. `app.js`, `whatsnew.js` and `styles.css` `?v=squads1219`. `privatecal.js` stays out.
- **Half done:** Live after merge.
- **Next:** Merge after `smoke` is green, then check the live article, the Australian home at desktop and phone widths, and that India still shows only its Commonwealth Games card.
- **Decisions:** No image, matching the Hicks text-only newsletter. The new story is listed first because `NEWS` is newest first. Country homes are unchanged because the squads story is Australia only.

— [Grok Bot]

## 2026-12-19 14:10 AWST — [Grok Bot]

- **Who:** Grok Bot, for Nathe.
- **Done:** Follow-up: each country home page now shows its own Latest news card for the 2030 Commonwealth Games story. India, Canada, Malaysia, New Zealand, South Africa and Singapore open `/newsletter/archery-2030-commonwealth-games-brisbane-2032-olympics/<country-slug>/` with that country's headline. Australia and the root home stay on the default Australia story. Great Britain opens the England edition, because the site has one Great Britain home and Delhi 2010 listed the UK nations separately. Countries with no Delhi 2010 edition, including the United States and Ireland, fall back to the default story. The News tab uses the same mapping. Cache `archcal-cwghome1219`. `app.js` and `whatsnew.js` `?v=cwghome1219`. `privatecal.js` stays out.
- **Half done:** Live after merge.
- **Next:** Merge after `smoke` is green, then check India, Canada, New Zealand, Great Britain and USA home cards on the live site.
- **Decisions:** Static `/countries/` pages have no Latest news card, so they were left unchanged. Scotland, Wales, Northern Ireland, Isle of Man and Jersey have editions but no separate country home on this site.

— [Grok Bot]

## 2026-12-19 08:20 AWST — [Grok Bot]

- **Who:** Grok Bot, for Nathe.
- **Done:** Published the 19 December 2026 newsletter on archery returning to the 2030 Commonwealth Games in Amdavad and being recommended for Brisbane 2032. Main page `/newsletter/archery-2030-commonwealth-games-brisbane-2032-olympics/` is the Australia edition. The other 23 Delhi 2010 countries have static editions under that path, plus `/australia/` which canonicalises to the main URL. Each edition leads with that country's official Delhi 2010 FITA 70m ranking round scores from `data/delhi-2010-ranking-scores.md`. Photos: Taylor Worth at full draw, London 2012 (Andy Rogers, CC BY-SA 2.0) and Narendra Modi Stadium in Amdavad, 2023 (A Cricket Premi, CC BY-SA 4.0), captioned as the host-city stadium because the 2030 archery venue is not named. Home Latest news is this story only. Asia Cup stays on the Newsletter list. Historical calendar events: Brisbane 1982 and Delhi 2010, with a Historical filter and `#/historical`. The news story is linked from those event pages through `data/news-events.json`. Amdavad 2030 and Brisbane 2032 were not added as dated events because archery dates are not published. Cache `archcal-cwg1219`. `privatecal.js` stays out.
- **Half done:** Live after merge.
- **Next:** Merge after `smoke` is green, then check the live story, country editions, historical event pages, and that Asia Cup still returns 200.
- **Decisions:** Ranking names are shown given-name first from the official surname-first sheets. No score, archer, date or medal was added beyond the verified draft and ranking file. 2030/2032 calendar rows were not invented.

— [Grok Bot]

## 2026-12-15 16:27 AWST — [Grok Bot]

- **Who:** Grok Bot, for Nathe.
- **Done:** Newsletter Nathe approved on 15 December 2026. `/newsletter/australia-asia-cup-hangzhou-compound-gold-2026/`. Photo is the Wikimedia file of Huanglong Sports Center Stadium (Damingsama, CC BY-SA 4.0), resized to 1600×1200 and saved as `img/newsletter-asia-cup-hangzhou-huanglong-stadium-2025.jpg`, with a 400px credit thumbnail. Caption and credit are unchanged. It is on the Photo credits page. It is the only `current: true` item in `NEWS`, so it is the only home Latest news card. Rio results and Hicks stay in `NEWS` without `current`. They stay on the Newsletter list, with this story at the top, dated Tue 15 Dec 2026. The 22 November Asia Cup article is unchanged. Sitemap, llms.txt, and the generator lines in `scripts/build_seo.py` are updated. Cache `archcal-news1215`. `app.js` and `whatsnew.js` `?v=news1215`. Article wording is unchanged. Nothing was posted to Facebook. `privatecal.js` stays out.
- **Half done:** It goes live when this pull request is merged.
- **Next:** Merge after `smoke` is green, then check the live article, the image, the home card, and that Rio and Hicks still return 200.
- **Decisions:** `scripts/build_news_cols.py` only rebuilds the two desktop side-column stories (JVD Open and the 22 November Asia Cup). Those pages were not edited, and the home no longer places those columns, so it was not run. The News tab reads `NEWS`, which still lists every issue.

— [Grok Bot]

## 2026-12-13 12:55 AWST — [Grok Bot]

- **Who:** Grok Bot, for Nathe.
- **Done:** Pull request only, not merged (preview). Traditional Archery Australia (TAA) already had an organiser page (`/organisers/taa/`, built by `scripts/build_seo.py`), so it was improved in the same layout rather than replaced: `data/organisations.json` `taa` now has a plain description (national volunteer association, not a governing body), Facebook link, and the 28 affiliated clubs by state (QLD 9, NSW 5, VIC 3, TAS 4, WA 7, from the TAA clubs page). `build_seo.py` shows them on the page only for organisations that have those fields (the clubs list is a closed `<details>`); the ABA, Archery WA and Archery Australia pages are unchanged apart from the cache tag. Added 8 confirmed public 2027 TAA events to `data/events.json` (org_id `taa`, discipline Traditional, last_checked 2026-12-13, source = the club's 2027 calendar on the TAA club shoot calendars page): Robin Hood Tournament (Loxley, Burnie TAS, 6 Mar), YDAC Interclub (Talbot WA, 10–11 Apr), SWB Interclub (Boyanup WA, 24–25 Apr), Sunraysia Muster (White Rose, Carwarp VIC, 15–16 May), Phoenix Trad Shoot (Gympie, Imbil QLD, 28–30 May), Sticks, Strings & Pointy Things (Gladstone, Awoonga Dam QLD, 12–14 Jun), Gladstone Classic (7–8 Aug), TAA National Muster (White Rose, Carwarp VIC, 25–26 Sep). Pages, sitemap and llms.txt rebuilt with `scripts/build_seo.py`. A Traditional Archery Australia chip was added to the app's Australia home next to ABA and Archery WA. What's new entry added. Cache `archcal-taa1213`.
- **Not added, on purpose:** Golden Triangle Trad Shoot (White Rose, Jul/Aug 2027). The club's 2027 calendar prints the name on the August heading row, not against a date, so the date would be a guess. Invite-only (Tully Valhalla and Invitational, Gympie Hornmaster Quad), members-only, TBA and question-mark events, and the ATAF events, were also left out. No duplicates found: the only existing York and Southwest-area entries are different events.
- **Next:** Nathe reviews the preview. Merge only on his explicit OK. If he wants Golden Triangle, ask White Rose (Roadie) for the exact dates first.
- **Decisions:** Locations carry club and town only, no street address, no phone numbers or emails. HANDOFF entries in this file are newest first, so this entry is at the top.

— [Grok Bot]

## 2026-12-13 12:35 AWST — [Grok Bot]

- **Who:** Grok Bot, for Nathe.
- **Done:** Pull request. Added Mountain Archers' Xmas fun shoot, Sun 20 Dec 2026, NSW (Mount Victoria), practice from 7:30 AM, as `ad-mountain-archers-xmas-fun-2026-12-20` in `data/events.json`. Nathe approved adding it on 13 Dec 2026. Date and time come from the Archer's Diary NSW CalendarFeed (id 94074). Venue is the club ground listed on mountainarchers.com (Browntown Oval, 152 Great Western Hwy, Mount Victoria NSW 2786). No register link: the club's site has no entry details, so the listing says "No entry details yet". The Bega Valley Christmas Fun Shoot (`taa-2026-bega-christmas`) was not touched (Nathe skipped that fix). What's new entry added; cache stamp `mountain1213`; pages rebuilt.
- **Next:** Merge after `smoke` is green (Nathe approved this change), then check the live site.

— [Grok Bot]

## 2026-12-11 10:10 AWST — [Grok Bot]

- **Who:** Grok Bot, for Nathe.
- **Done:** Pull request only, not merged yet. Added the TAAF Winter Games Archery Tournament flyer (South Texas Archery JOAD Facebook photo, supplied 11 Dec 2026) to `taaf-winter-games-archery-2027`: `flyers/taaf-winter-games-archery-2027.jpg` and `-sm.jpg` (640×700), with the usual `flyer_*` fields (`flyer_year` 2027, current, source South Texas Archery JOAD Facebook post). Merged latest `main` first. Pages rebuilt; cache `archcal-taaf1211f`. Location stays "Victoria TX" (Nathe: "Yes not Australia").
- **Next:** Nathe said "Go live" for this pull request with the flyer. Merge after CI is green, then check the live event page and app page.

— [Grok Bot]

## 2026-12-11 AWST — [Grok Bot]

- **Who:** Grok Bot, for Nathe.
- **Done:** Pull request only, not merged (preview). Added the TAAF Winter Games Archery Tournament (2027 TAAF Winter Games of Texas), Sat 23 Jan 2027, Victoria TX, USA, to `data/intl.json` (`taaf-winter-games-archery-2027`), stored like the other US indoor events (country USA, `us_state` TX, Indoor, `tz` America/Chicago, `dates_confirmed` true, `last_checked` 2026-12-11). Shooting lines 9:00 AM or 1:00 PM Texas time; Vegas 5-spot or 40 cm single-spot; hosted by South Texas Archery JOAD with the City of Victoria and TAAF. No venue was given, so the location is the city only, written "Victoria TX" because the page builder drops a bare "Victoria" (it matches the Australian state name). Date and details come from a Facebook post by South Texas Archery JOAD shared in the Archery All Events group; `source_url` is https://taaf.com/winter-games/. No duplicate found (searched TAAF, South Texas, JOAD, Victoria TX). USA counts in `intl.json` and `intl_countries.json` +1. Pages rebuilt; cache `archcal-taaf1211`.
- **Next:** Nathe reviews the preview. Merge only on his explicit OK.

— [Grok Bot]

## 2026-12-09 19:16 AWST — [Grok Bot]

- **Who:** Grok Bot, for Nathe.
- **Done:** Home Latest news cards now show only the current batch. Right now that is the two 9 December articles, Rio Indoor 250 results then Oliver Hicks. Older issues stay in the `NEWS` list, on the Newsletter page, and on the News tab. `current: true` marks the batch; the comment above `NEWS` in `app.js` says each new batch replaces the previous one. Cache `archcal-newscards1209`. `app.js` and `whatsnew.js` `?v=newscards1209`. No article page was deleted. `privatecal.js` stays out.
- **Half done:** It goes live when this pull request is merged. Nathe approved this on 9 December 2026.
- **Next:** Merge after `smoke` is green, then check the Australian home shows only those two cards.
- **Decisions:** The cards are filtered in `newsCard()`, which is what the Australian home and the other country homes use, including the phone drop-down. The old side columns (JVD Open and Asia Cup) are no longer placed on the home pages, and the cards stay visible on a wide screen, so the home shows the current batch and not the older stories.

— [Grok Bot]

## 2026-12-09 18:41 AWST — [Grok Bot]

- **Who:** Grok Bot, for Nathe.
- **Done:** Two newsletters Nathe approved for publishing on 9 December 2026. Rio Indoor 250 results (`/newsletter/rio-indoor-250-2026-results/`) and Oliver Hicks’s indoor barebow world record (`/newsletter/oliver-hicks-barebow-indoor-world-record-2026/`). They are at the top of the Newsletter list and on the Australian home Latest news, Rio results first, then Hicks, both dated Wed 9 Dec 2026. The Rio page reuses the Arena Carioca 3 file photo already on the 1 December preview (`/img/newsletter-rio-indoor-250-arena-carioca-3-2016.jpg`, 1600×900). Caption and credit are unchanged. Hicks has no figure and no og:image, and its Newsletter list and News tab cards have no thumbnail. Sitemap, llms.txt, and the llms.txt lines in `scripts/build_seo.py` are updated. What’s new has a 9 December line, kept alongside the Archery WA 2027 and QRE flyer notes from the same day. Cache `archcal-news1209`. `app.js` and `whatsnew.js` `?v=news1209`. Article wording is unchanged. Lingkana data was not touched. `privatecal.js` stays out. Brought the branch up to date with main so the pull request can merge.
- **Half done:** It goes live when this pull request is merged. Nathe approved publishing these two.
- **Next:** Merge after `smoke` is green, then check both live URLs return 200 with the right titles.
- **Decisions:** The Rio image path is the file already in the repo, not a new upload and not the draft `photos/rio/` path. The draft’s 1200×675 size was the local file; the published file is 1600×900, the same as the 1 December preview. Hicks stays without an og:image because Nathe said no picture and the page does not need one. The shared Galston Gorge thumbnail stays on the other Newsletter list rows, including the Rio results row. Hicks is the text-only row. Latest news cards were already text-only. Both cards are on the Australian home only. The desktop side columns stay on the JVD Open and the Asia Cup.

— [Grok Bot]

## 2026-12-09 18:40 AWST — [Grok Bot]

- **Who:** Grok Bot, for Nathe.
- **Done:** Added the 16 new Archery WA 2027 events from Archery WA's 2027 Event Calendar (emailed 9 Dec 2026) to `data/events.json`, after Nathe approved publishing all 16. Fletchling's Shoot and Old Coot Shoot are listed as Club/State, as he asked. The Open Field Championships and the 5 events already listed were not touched. Pages rebuilt with `scripts/build_seo.py`; What's new entry added.
- **Half done:** Nothing.
- **Next:** Fill in details (times, fees, entry links) as Archery WA releases flyers; Baldivis Breakfast Field still needs a date.
- **Decisions:** Names, dates and venues are as printed by Archery WA; no times, fees or links invented.

— [Grok Bot]

## 2026-12-07 10:28 AWST — [Claude]

- **Who:** Claude, for Nathe.
- **Done:** Pull request only, not merged. Added Peel Archers' Level One Field Archery Instructors Course (ABA), registration & re-registration, Sat 19 Dec 2026, 9:30am-4:30pm, to `data/events.json` (`peel-level1-coaching-registration-2026-12-19`), category `coaching` (confirmed against `app.js` `CATS.coaching` / `catOf()` that this is the exact key the "Coaching & judging" filter reads). Source is the club's registration form PDF Nathe supplied (open to current instructors needing re-registration and aspiring Level One instructors; 18+, club-executive recommendation, 12 months ABA membership for new coaches; entries close Mon 14 Dec 2026 via secretary@peelarchers.org). Flyer form rendered to image and saved as `flyers/peel-level1-coaching-registration-2026.jpg` + `-sm.jpg`. Pages rebuilt with `scripts/build_seo.py`. Uses the existing `peel-archers` club record. Rebased onto main after PR #61 (Gosnells Christmas Family Fun Shoot) merged, to avoid the generated-file conflicts that caused.
- **Half done:** Not live until Nathe says so.
- **Next:** Nathe reviews the pull request / preview. Merge only on his explicit OK.
- **Decisions:** `secretary@peelarchers.org` is the club's own published contact (from the form), not a personal address, so it's fine under the privacy rule. No fee was listed on the form, so `fee` stays null.

— [Claude]

## 2026-12-07 10:04 AWST — [Claude]

- **Who:** Claude, for Nathe.
- **Done:** Pull request only, not merged. Added Gosnells Archers' Christmas Family Fun Shoot (Sat 19 Dec 2026, 10:30 am) to `data/events.json` (`gosnells-christmas-family-fun-shoot-2026`), category `club`, `members_only: true`. Source is the club poster Nathe supplied (bring a share plate; club provides sausage sizzle lunch; festive games and archery). Flyer image saved as `flyers/gosnells-2026-christmas-family-fun-shoot.jpg` + `-sm.jpg` (converted from the supplied poster). Pages rebuilt with `scripts/build_seo.py` (new page at `events/gosnells-christmas-family-fun-shoot-2026/`, sitemap updated). No existing event, club record, or other data touched. De-duped against existing Gosnells Archers events first — nothing else on 19 Dec 2026 for this club.
- **Half done:** Not live until Nathe says so.
- **Next:** Nathe reviews the pull request / preview. Merge only on his explicit OK.
- **Decisions:** Used the existing `gosnells-archers` club record (address, website) rather than inventing a new one. No registration link given on the poster, so `registration_url` stays null and the event reads as a club/family day, not a competition entry.

— [Claude]

## 2026-12-05 08:29 AWST — Grok Bot

- **Who:** Grok Bot (for Nathe, JAC-51).
- **Done:** Pull request only, not merged. **Standing rule: every dropdown starts closed.** Nathe asked for this so it's easier to find the rule you want to read. Changes:
  - Event-page rules (`about_panel` in `scripts/build_seo.py` and `line-times.js`): no `open`. The Peel IFAA `"open": true` flags were removed.
  - Results division tables (`app.js`, `selfscore.js`), "Next to come in <month>", "No set date / Book any time" and weather days (`weather.js`) now all start closed.
  - The Mia video is not a dropdown and stays visible.
  - New smoke check `check_closed()` fails on `<details open>`, `' open'` ternaries, `.open = true`, or `setAttribute('open')` without an `allow-open:` comment. Rule added to PROJECT_RULES.md.
  - Cache `archcal-closed1205`. Script `?v=closed1205` on app, line-times, selfscore and weather. The styles token is unchanged, so only the Peel page was regenerated.
- **Kept on purpose:** the event form opens "More details" only after the user taps submit and a field in it has an error. The lightbox `<dialog>` fallback stays. The ScoreTool "My scores" box remembers the user's own tap (it starts closed).
- **Next:** Nathe reviews the preview. Merge only on his explicit OK.

— [Grok Bot]

## 2026-12-04 06:49 AWST — Grok Bot

- **Who:** Grok Bot (for Nathe).
- **Done:** Pull request only, not merged. Mia's IFAA video "IFAA: marked arrows, which arrows count & re-shoots" (75 s, captions burned in) is on IFAA event pages, right under the rules/About box. Static pages: `ifaa_video_panel()` in `scripts/build_seo.py`, after `about_panel()`. App shoot view: `ifaaVideoBox()` after the line-times/About box in `app.js`. Files: `media/ifaa-marked-arrows-reshoots.mp4` (H.264 720x1280, about 3 MB, faststart) and `img/ifaa-marked-arrows-reshoots-poster.jpg`. The video uses `controls playsinline preload="none"`, and the poster and source are set only when it scrolls near view. Royal/neon blue styling. Cache `archcal-ifaavid1204`, `?v=ifaavid1204`.
- **Half done:** Not live until Nathe says so.
- **Next:** Nathe reviews the preview. Merge only on his explicit OK.
- **Decisions:** Events have no IFAA flag. An event counts as IFAA when the word `IFAA` (case-sensitive, whole word) is in its name, level, organiser, discipline or rounds, or `org_id` is `ifaa`. Notes are not checked, so club events that only mention IFAA in the notes do not get the video. 28 events match today. The Hoosier 690 (Indiana Field Archery Association, NFAA rules) does not match and shows no video. The same test is in `is_ifaa()` (Python) and `isIfaaEvent()` (app.js). Keep them in step.

— [Grok Bot]

## 2026-12-03 13:51 AWST — Grok Bot

- **Who:** Grok Bot (for Nathe).
- **Done:** Added Boolaroo Bowmen's 2027 shoot calendar (Rev. 1) and the Sunday 13 Dec 2026 9:00 am novelty shoot and Club Pointscore Presentations. 38 new events in `data/events.json`, pages rebuilt. Club, working-bee and novelty/presentation events have no registration link and say "Register at the club". Branch and other events of interest also have no invented entry link; notes say to enter via the host club. Venue pins reuse existing club records (Boolaroo at Fassifern Oval; other hosts use their existing club pins where the site already has one). Source is the PDF and email Boolaroo sent on 3 Dec 2026. None of these were added to Facebook posts. `privatecal.js` stays out.
- **Half done:** Live check and screenshots after merge and GitHub Pages deploy.
- **Next:** Smoke check, then merge (Nathe asked for these to go on the calendar) and confirm the live pages.
- **Decisions:** The National Safari (26–29 Mar 2027, Mount Clay Archers) and IFAA PRFAC / IFAA Nationals (6–10 Jul 2027, Renegade Bowmen) were already on the site. They were not added again. A line was added to each event's notes that it is also on the Boolaroo 2027 calendar. BMC is left as "BMC" because the calendar does not spell it out.

— [Grok Bot]

## 2026-12-02 14:45 AWST — Grok Bot

- **Who:** Grok Bot (for Jarvis / Nathe).
- **Done:** Pull request only, not merged. Hoosier 690 shoot-page banner caption is now "Hosted by IFAA · Sanctioned by NFAA" for this event only (`banner_credit` on the record). Cache `archcal-ltimes1202c`.
- **Half done:** Still not live until Nathe says so. Organiser upload is not built.
- **Next:** Nathe reviews the preview. Merge only on his explicit OK.

— [Grok Bot]

## 2026-12-02 14:30 AWST — Grok Bot

- **Who:** Grok Bot (for Jarvis / Nathe).
- **Done:** Pull request only, not merged. Hoosier 690 Pro/Am (`nfaa-hoosier-690-pro-am-2026`): discipline stays Indoor (research shows it is an indoor event: NFAA 5-spot 360 Saturday, Vegas 330 Sunday, at an indoor venue; "Field" is only in the NFAA/IFAA names); Indiana Field Archery Association logo is now the banner on the `#/shoot/` page (new optional `banner_image` / `banner_alt` fields); line times block above How to register (name search first, full list closed by default, day tabs, bale column only shows once bales exist, credit line); data in `data/line-times/`. Generated event pages rebuilt: the header nav no longer marks Australia as current on non-Australian event pages (Countries is marked instead).
- **Half done:** Organiser upload is NOT built (Nathe has not picked how Justin Waldrip's access works).
- **Next:** Nathe reviews the preview. Merge only on his explicit OK.
- **Decisions:** `styles.css?v=` left at `newsdrop1130` so the other ~1,600 generated pages did not need rewriting. Service worker cache `archcal-ltimes1202b`.

— [Grok Bot]

## 2026-12-01 19:39 AWST — Grok Bot

- **Who:** Grok Bot.
- **Done:** Pull request only, not merged. Added the ABA Branch J (WA) 2027 shoot calendar (10 new events in `data/events.json`, pages rebuilt). Source is Nathe's photo of the Branch J 2027 calendar. Interclub and 3D Saturday events include the calendar's Saturday and Sunday sign-in, muster and start times in notes and `start_times`. Club pins come from the existing club records (Peel Archers has a street address in `clubs.json`; Greenough Field Archery, Western Plains Archers and WA Field & Bowhunters Club stay as the club name only). The Branch J calendar page still shows the 2026 source photo, with a line that 2027 dates are from the 2027 calendar. Cache `archcal-abaj1201`; `app.js` `?v=abaj1201`. Lingkana data was not touched. `privatecal.js` stays out.
- **Half done:** It does not go live until Nathe says so. The 2027 calendar photo is not in `sources/` (the 2026 photo is).
- **Next:** Nathe reviews the pull request and the preview. Merge only on his explicit OK.
- **Decisions:** The National Safari (26–29 Mar 2027, Mount Clay Archers) was already on the site as a national event in Victoria (`aba-2027-national-safari`). It was not added again. A line was added to its notes that it is also on the Branch J 2027 calendar. 3D Saturday and Interclub Sunday are listed as separate events, as on the 2027 calendar. The Greenough Interclub on 6 June falls during the Greenough Open (5–7 June) at the same club; both are listed, with a note on each.

— [Grok Bot]

## 2026-12-01 11:12 AWST — Grok Bot

- **Who:** Grok Bot.
- **Done:** Pull request for three newsletters Nathe approved for publishing, dated 1 December 2026. Rio Indoor 250 (`/newsletter/rio-indoor-250-2026/`), Dubai Para Series (`/newsletter/dubai-para-series-2026/`) and GT Open Strassen (`/newsletter/gt-open-strassen-2026/`). Header photos are the file photos named in the drafts, resized to 1600px wide and kept under 400 KB, with the same captions, credits and licence links. They are on the Newsletter list and at the top of Latest news (Rio, then Dubai, then GT Open) on the Australian home and on the home pages of the countries named in each article. Sitemap, llms.txt (and the generator in `scripts/build_seo.py`, so the daily refresh keeps the lines), photo credits, and What's new are updated. Cache `archcal-news1201`; `app.js` and `whatsnew.js` `?v=news1201`. Article wording is unchanged apart from the image paths and sizes. Lingkana data was not touched. `privatecal.js` stays out.
- **Half done:** It does not go live until this pull request is merged. Nathe approved publishing these three.
- **Next:** Merge after `smoke` is green, then check the three live URLs, the Newsletter list, and Latest news on the home page.
- **Decisions:** The three share the date 1 December 2026 and are ordered Rio, Dubai, GT Open, as requested. Each card includes Australia so it shows on the main home, plus the host and the countries named in the article that already have a home page. The desktop side columns stay on the JVD Open and the Asia Cup. The Newsletter list thumbnails stay the shared Galston Gorge photo, the same as the other issues. The article pages use their own header photos.

— [Grok Bot]

## 2026-12-01 10:26 AWST — Grok Bot

- **Who:** Grok Bot.
- **Done:** Pull request only, not merged. Added the 2027 Canadian 3D Indoor Championships (`ac-cdn-indoor-3d-2027`) to `data/intl.json`, in the same shape as the other Archery Canada championships. Archery Canada's page, checked 1 Dec 2026, says 19–21 March 2027 in Regina, Saskatchewan, hosted by Frontier Bowmen Archery Club, under ASA rules. Entry is the 2mev series link printed on that page. The Directions pin is the City of Regina Fieldhouse at 1717 Elphinstone Street (the city's own address; the map point is the centre of that building). It is a Canada event. Search for regina, canadian 3d, and saskatchewan finds it. Canada pages and the sitemap were rebuilt. `privatecal.js` stays out. Lingkana data was not touched. No test file was edited.
- **Half done:** Nothing in the change itself. It does not go live until Nathe says so.
- **Next:** Nathe reviews the pull request. Merge only on his explicit OK.
- **Decisions:** Dates are 19–21 March, from Archery Canada's page. The host club page still says 18–21, and that range was not used. The entry link is `https://2mev.com/#!/series/2027-canadian-3d-indoor-championships`, the address on the official page. The Fieldhouse street is 1717 Elphinstone Street, from the City of Regina. A separate map point at 1700 Elphinstone sits by the Brandt Centre, so it was not used. The draft schedule on the official page is stored as `start_times`.

— [Grok Bot]

## 1 Dec 2026, 07:10 AWST — [Jarvis]

- Who: Jarvis.
- Done: PR #48, branch `cursor/scoretool-link-rename`. Nathe t1274u ("Home Screen. To start."): the "ScoreTool" footer link (#footStPlans) and the ScoreTool panel line (#stlPlans) now open the ScoreTool home screen (https://nfstride1-ux.github.io/scoretool-demo/), not Plans (#plans). Cache `archcal-sthome1201`; scoretool.js `?v=sthome1201`.
- Half-done: PR only, not merged. Needs Nathe's go.

## 1 Dec 2026, 07:05 AWST — [Jarvis]

- Who: Jarvis.
- Done: Branch `cursor/scoretool-link-rename`. Nathe t1273u ("Just score tool. No need for plus and pro written"): the footer Explore link (#footStPlans) and the ScoreTool panel line (#stlPlans) now read "ScoreTool" instead of "ScoreTool Plus & Pro". Same href (the ScoreTool Plans page). No generated or SEO page carried the old text. Cache `archcal-strename1201`; scoretool.js `?v=strename1201`.
- Half-done: PR only, not merged. Needs Nathe's go.

## 1 Dec 2026, 06:55 AWST — [Jarvis]

- Who: Jarvis.
- Done: PR #45 (ScoreTool Plus & Pro footer link) brought up to date with main (keeps #47 countdown and #46 news drop-down). Cache `archcal-stplans1201`; scoretool.js `?v=stplans1201`. Nathe t1271u: "Show score tool link live".
- Next: verify live at 390 and 1280 after merge.

## 2026-11-30 17:50 AWST — Grok Bot

- **Who:** Grok Bot.
- **Done:** Nathe said "go 46". Merged latest `main` (including the live countdown fix from PR #47, merge 8b8ae6317, and the Archery WA Matchplay 8:30 start times) into this branch with no force-push. The mobile Latest news drop-down is kept. Countdown code and the AWA flyer times were not overwritten. Cache bumped to `archcal-newsdrop1130`. Lingkana data was not touched. `privatecal.js` stays out.
- **Half done:** Smoke and preview must go green on this commit, then the pull request can be merged and checked on the live site.
- **Next:** Wait for checks, merge, then verify archerycalendars.com at 390×844 and 1280×800, including the countdown on an event page.
- **Decisions:** Latest main event data is used for everything except keeping PR #47's countdown behaviour and the curated AWA 8:30 start.

— [Grok Bot]

## 2026-11-28 19:50 AWST — Grok Bot

- **Who:** Grok Bot.
- **Done:** Pull request only, not merged. The event-page countdown no longer treats a missing shooting time as midnight. It now prefers a published start or shooting time, falls back to practice, muster, or another clock time if that is all there is, and uses the event's own timezone. If no time is known, the badge says "Starts tomorrow" or "Starts in N days" (or "On today" on the day) instead of ticking hours and minutes down to midnight. The Archery WA Non-Elimination Teams Matchplay + AGM (29 Nov 2026) times were wrong in the data: the TIMES card said "Practice starts at 8:00 AM" and the countdown ran to midnight. The official flyer (`flyers/awa-teams-matchplay-2026.jpg`) says "Shooting commences at 8:30 AM" (already in `notes` and `flyer_extract`). `start_times` is now that flyer wording, and the SEO page Times line matches. Cache `archcal-cdfix1128`. `scripts/countdown_tz_test.js` covers this event, the no-time case, and an eastern-states event viewed from Perth. Lingkana data was not touched. `privatecal.js` stays out. PR #46 was not changed.
- **Half done:** Nothing in the change itself. It does not go live until Nathe says so.
- **Next:** Nathe reviews the pull request and the preview. Merge only on his explicit OK.
- **Decisions:** The flyer does not list an 8:00 am practice; the 30-minute team practice is after the ranking round. I did not invent an 8:00 practice time. Events that only publish a practice time now count down to that practice time rather than midnight. Daily refresh will keep the curated 8:30 start because it does not overwrite a filled `start_times` field.

— [Grok Bot]

## 2026-11-28 07:37 AWST — Grok Bot

- **Who:** Grok Bot.
- **Done:** Fix on pull request 46, not merged. The expanded Latest news headlines were clipping their second lines because a height cap shrank the flex items, and long titles also leaked a half-hidden third line. Each headline is now a full two-line clamp (`line-clamp: 2` on an inner span, with 1.4 line-height and 12px padding), so the text is not cut and an ellipsis shows if the title is longer. The height cap was removed; all six Australian items fit at that size, and there is extra space under the open list so the last headline can scroll above the + and ? buttons. Cache `archcal-newsdrop1128b`. New screenshots are in `/workspace/ac-news-dropdown-shots/` on the box, not in the repo.
- **Half done:** Nothing in the change itself. It does not go live until Nathe says so.
- **Next:** Preview job republishes `pr-preview/pr-46/`. Nathe reviews the preview and screenshots. Merge only on his explicit OK.
- **Decisions:** No inner scroll and no shrinking. Desktop layout is still unchanged.

— [Grok Bot]

## 2026-11-28 07:30 AWST — Grok Bot

- **Who:** Grok Bot.
- **Done:** Pull request only, not merged. On phones (768px and under), the stacked Latest news cards on the Home page (Australian and country homes) are now one collapsed drop-down: "Latest news (N)", the newest headline on one line, and a chevron. Tap the row to open compact one- or two-line links to the same articles. It uses a `details`/`summary` element and starts closed. The desktop layout is unchanged (stacked cards below 1280px, side newsletter columns at 1280px and up). Cache `archcal-newsdrop1128`. Screenshots (collapsed and expanded at 390, plus desktop at 1280) go in `/workspace/ac-news-dropdown-shots/` on the box, not in the repo.
- **Half done:** Nothing in the change itself. It does not go live until Nathe says so.
- **Next:** Nathe reviews the pull request, the preview, and the screenshots. Merge only on his explicit OK.
- **Decisions:** The open/closed state is not remembered, so it always starts collapsed. Generated SEO pages and the sitemap were left unchanged. Lingkana data was not touched. `privatecal.js` stays out.

— [Grok Bot]
## 25 Nov 2026, 18:30 AWST — [Jarvis]

- Who: Jarvis.
- Done: Branch `cursor/scoretool-plans-link`. Nathe t1193u: the ScoreTool panel line is now just the "ScoreTool Plus & Pro" link (no description). Footer link unchanged. scoretool.js query `stplans1125b`.
- Half-done: PR only, not merged; goes with or after ScoreTool PR #88.

## 25 Nov 2026, 17:40 AWST — [Jarvis]

- Who: Jarvis.
- Done: Branch `cursor/scoretool-plans-link`. Nathe t1191u: a link to ScoreTool's Plans from Archery Calendar. Footer > Explore gets "ScoreTool Plus & Pro", and the signed-in ScoreTool panel gets one line ("The ScoreTool score card is free. ScoreTool Plus & Pro add analysis, diary, gear and tuning."). Both open https://nfstride1-ux.github.io/scoretool-demo/#plans in a new tab. scoretool.js cache query bumped. Generated SEO pages and the sitemap are unchanged.
- Half-done: PR only, not merged. Goes live only together with or after ScoreTool PR #88, because before that `#plans` just opens the normal app.
- Decision: no announcement, no prices on this site.

## 2026-11-25 17:15 AWST — Grok Bot

- **Who:** Grok Bot.
- **Done:** Nathe said "go" on pull request 43. Merged latest `main` (including the live 2027 Archery Australia calendar from PR #42) into this branch with no force-push. The seven Lingkana League nights stay as public listings with live ScoreTool score and ladder links. Cache bumped to `archcal-lkgo1715` so it is unique after the main merge. `privatecal.js` stays out. League relay data was not written.
- **Half done:** Smoke and preview must go green on this commit, then the pull request can be merged and checked on the live site.
- **Next:** Wait for checks, merge, then verify archerycalendars.com at 390×844.
- **Decisions:** No scores, names, passcode or invite code were committed. The 18 Nov night stays listed as a past event.

— [Grok Bot]

## 2026-11-25 16:42 AWST — Grok Bot

- **Who:** Grok Bot.
- **Done:** Pull request only, not merged. The seven Lingkana League nights are public calendar listings again, with live ScoreTool links for scores, the ladder, the registered list and the pot. They were missing because the 25 Nov site audit (PR #37) removed `privatecal.js`, which was the only place the nights lived. They had never been in the public `events.json` catalogue (they started owner-only on My events in PR #12, then any signed-in account in PR #19). This change does not restore `privatecal.js`. Cache `archcal-lkpub1125`. Screenshots (390×844) go in `/workspace/ac-lingkana-cal/` on the box, not in the repo.
- **Half done:** Nothing in the change itself. It does not go live until Nathe says so.
- **Next:** Nathe reviews the pull request and the screenshots. Merge only on his explicit OK.
- **Decisions:** Viewing the registered list, scoresheets, ladder and pot is open to anyone, by linking to the live ScoreTool league pages (`#lk-results&n=N` and `#lk-home`). No scores, names, passcode or invite code were committed. Scoring stays on ScoreTool for registered archers. League relay data was not written. The 18 Nov night is listed as a past event.

— [Grok Bot]
## 2026-11-25 16:46 AWST — Jarvis

- **Who:** Jarvis.
- **Done:** Pull request only until merged on Nathe's "go". Merged latest `main` (event data refresh) into this branch with no force-push, keeping the 2027 calendar additions. Fixed the Asian Para Championships venue so the SEO page says Beijing, China, not "Beijing, China, China". Cache bumped to `archcal-aa20271125b`. Lingkana data was not touched.
- **Half done:** After checks are green, merge pull request 42 and verify the live site.
- **Next:** Merge on this "go", then confirm the live cache and screenshots.
- **Decisions:** Location for Asian Para is now "Beijing" (country still China). Open Field and World Para dates stay as they were.

— [Jarvis]


## 2026-11-25 16:38 AWST — Jarvis

- **Who:** Jarvis.
- **Done:** Pull request only, not merged. Archery Australia 2027 Event Calendar (version 3.3, https://archery.org.au/wp-content/uploads/2026/11/AA-2027-EVENT-CALENDAR.pdf) updates: added Pacific Games (Tahiti, 23 Jul–8 Aug 2027) and Asian Para Championships (Beijing, 17–25 Sep 2027); set National Youth Championships venue to target at Werribee Archery Club (VU Werribee Campus) and field at Geelong Archers, Waurn Ponds; added the eight 2027 AA Matchplay Weekend listings (various clubs, same style as 2026); added Central Coast to the XXI Australian Masters Games location. Open Field and World Para Championship dates were left as they were. All 31 listed 2027 QREs now include the note to register on both Assemble and Archer's Diary. Cache `archcal-aa20271125`. SEO pages rebuilt. Phone screenshots (390×844) are in `/workspace/ac-aa2027/` on the box, not in the repo.
- **Half done:** Nothing in the change itself. It does not go live until Nathe says so.
- **Next:** Nathe reviews the pull request and the screenshots. Merge only on his explicit OK.
- **Decisions:** Open Field stays 21–26 Apr and World Para stays 30 Aug–6 Sep, matching AA's event page and earlier announcement rather than the PDF start days. No events were removed. Lingkana league listings were not part of this change.

— [Jarvis]


## 2026-11-25 14:15 AWST — Jarvis

- **Who:** Jarvis.
- **Done:** Pull request only, not merged. On My events, the Scores I shot in [month] card under the calendar is now a drop-down. It starts closed, with the heading, a score count, and a chevron. Tap the heading to open or close it. The choice is remembered in localStorage (`ac-stl-box-open`). The button uses `aria-expanded`. Score data, the day marks, the day panel, and the event-page My score panel are unchanged. Cache `archcal-stlbox1125` (`styles.css`, `scoretool.js`, `whatsnew.js`, and `help.js` query tags too). What's new and the ScoreTool help line mention the drop-down. Phone screenshots (collapsed and expanded, 390×844, fictional fixture scores) are in `/workspace/ac-scores-dropdown/` on the box, not in the repo.
- **Half done:** Nothing in the change itself. It does not go live until Nathe says so.
- **Next:** Nathe reviews the pull request and the screenshots. Merge only on his explicit OK.
- **Decisions:** Viewing is unchanged. Only the month list is collapsed, so the long list no longer fills the screen. No personal scores or names were committed. `scripts/score_photos_test.py` has one pre-existing failure on main (it still looks for a 🎯 emoji in the month grid; the mark has been an SVG for a while). I did not edit that test.

— [Jarvis]

## 2026-11-25 11:26 AWST — Grok Bot

- **Who:** Grok Bot.
- **Done:** Updated the shipping rule. Jarvis stays the lead and default builder. Claude, OpenAI, and Grok Bot may also ship code, as long as the change goes through a pull request, the `smoke` check is green, and a signed entry is added to this file. Nothing goes live without Nathe's own OK. No app code was changed.
- **Half done:** Branch protection is still not on. Nathe has to add the ruleset in `PROJECT_RULES.md`.
- **Next:** Other AIs can pick up work after a credit drop, using this rule.
- **Decisions:** Nathe approved this on 25 Nov 2026 at 11:20 Perth: any of these AIs may ship under the checks above. He also approved merging this pull request.

— [Grok Bot]

## 2026-11-25 10:56 AWST — Cursor

- **Who:** Cursor (cloud agent).
- **Done:** Pull request 38 is open and not merged. `smoke` passed in 34 seconds and `preview` passed in 38 seconds on commit `a7ba55ba`. The preview is live at https://archerycalendars.com/pr-preview/pr-38/ (banner present, live home page has no banner). The preview commit on `main` only adds `pr-preview/pr-38/`.
- **Half done:** Branch protection is still not on. Nathe has to add the ruleset in `PROJECT_RULES.md`.
- **Next:** Nathe opens the preview, and merges pull request 38 only if he wants it live. Then he turns on the ruleset, with a bypass for GitHub Actions, and leaves GitHub Pages on `main`.
- **Decisions:** None new. Adapter memory could not be saved because that connection is not signed in.

— Cursor

## 2026-11-25 10:53 AWST — Cursor

- **Who:** Cursor (cloud agent).
- **Done:** The first GitHub run of `smoke` and `preview` failed because the runner's Chrome never opened its debugger. The workflows now install Google's Chrome package and the smoke test waits longer and records Chrome's log if it still does not start. Local smoke still passes, 21 checks.
- **Half done:** The new run is not green yet. Branch protection is still not on. The preview URL is not live until the preview job passes.
- **Next:** Confirm `smoke` and `preview` are green on pull request 38. Nathe then reviews https://archerycalendars.com/pr-preview/pr-38/ and merges only if he wants it live. The ruleset steps in `PROJECT_RULES.md` are unchanged.
- **Decisions:** Use `/opt/google/chrome/chrome` from the official package instead of whatever `google-chrome` is already on the runner.

— Cursor

## 2026-11-25 10:50 AWST — Cursor

- **Who:** Cursor (cloud agent).
- **Done:** Added `PROJECT_RULES.md`, this handoff, `AGENTS.md`, `CLAUDE.md`, and `IDEAS.md`. Added the `smoke` workflow (`.github/workflows/smoke.yml`, `scripts/smoke_test.py`) and the free preview workflow (`.github/workflows/preview.yml`). The preview publishes `pr-preview/pr-<number>/` on `main` and comments `https://archerycalendars.com/pr-preview/pr-<number>/`. No app code, event data, or page content was changed.
- **Half done:** Branch protection is not on. The token cannot change it (GitHub 403). The steps for Nathe are in `PROJECT_RULES.md`. The preview link for this pull request does not exist until the preview job finishes after the branch is pushed.
- **Next:** Nathe reads the pull request, waits until `smoke` is green, and merges if he wants it live. After `smoke` has run once, he adds the ruleset in `PROJECT_RULES.md`, with a bypass for GitHub Actions so the daily refresh keeps pushing. He should leave the GitHub Pages source on `main`.
- **Decisions:** Pages stays on `main` `/`, because the daily refresh publishes by pushing to `main`. A separate `gh-pages` branch would not be served, and switching the source would risk the live site. The preview is a folder on `main` instead, and only after the smoke test passes, so a failing pull request is not copied onto the public site. The smoke test reads the committed site and does not run `tools/build_public.py`. Only `smoke` should become a required check. `preview` must not be required, because it does not run on every push.

— Cursor

## 25 Dec 2026 – Home page redesign (Draft PR, branch `home-redesign`, on top of `ux-stages-1-2`)

- Rebuilt `vHome()` (Australia) and `vCountryHome()` (other countries) in the deep navy / royal & neon blue poster theme (#081938 / #0c234d / #07152e, accents #52b8ff / #60bdff, no purple). Gold only on the primary Find events button.
- Hero: navy gradient with headline, short lead, gold **Find events** → `#/browse`, **Near me** → `#/near`, **My events** → `#/calendar`, plus the existing search box.
- New **⭐ Your upcoming events** card: saved Australian and international events with countdowns and entry status, reminders underneath, link to My events; compact ☆ prompt when nothing is saved.
- **Archery Calendar News** kept on Home in a navy card and shown as cards on phones too (the closed news drop-down stays hidden there).
- Removed the duplicate quick-links panel and bottom "Open Find events" button. Kept This weekend & coming up, Your clubs, About, app video and Send us your flyer, restyled navy.
- Cache bumped to `?v=ux1225e`.

— [Jarvis]
