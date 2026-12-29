// Archery Calendars — Public Read-Only Remote MCP Server (Streamable HTTP / JSON-RPC 2.0)
// Endpoint: https://sllsqpfqwckwtljzjxli.supabase.co/functions/v1/mcp
// Created by an archer, for archers.
//
// Read-only public calendar & club directory data fetched from https://archerycalendars.com/data/
// with a lightweight in-memory TTL cache. Touches zero private database tables or personal data.

import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SITE_BASE = "https://archerycalendars.com";
const DATA_BASE = `${SITE_BASE}/data`;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;
const DEFAULT_RADIUS_KM = 100;
const MAX_RADIUS_KM = 1000;

const SUPPORTED_PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];
const DEFAULT_PROTOCOL_VERSION = "2025-03-26";

const SERVER_INFO = {
  name: "archery-calendars",
  title: "Archery Calendars",
  version: "1.0.0",
  description:
    "Public archery event calendar and club directory for Australia and worldwide. Created by an archer, for archers.",
};

const SERVER_INSTRUCTIONS =
  "Use these read-only tools to find public archery events and clubs worldwide on archerycalendars.com. " +
  "Always include the direct archerycalendars.com link for each event. " +
  "Club-only and members-only days are hidden by default unless a specific club is explicitly requested.";

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Accept, Mcp-Session-Id, Authorization, Last-Event-ID, MCP-Protocol-Version",
  "Access-Control-Expose-Headers": "Mcp-Session-Id",
};

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface RawEvent {
  id: string;
  name: string;
  org_id?: string | null;
  org?: string | null;
  host?: string | null;
  club_id?: string | null;
  country_code?: string | null;
  country?: string | null;
  state?: string | null;
  state_code?: string | null;
  us_state?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  dates_confirmed?: boolean | null;
  location?: string | null;
  discipline?: string | null;
  level?: string | null;
  category?: string | null;
  status?: string | null;
  cancelled?: boolean | null;
  on_hold?: boolean | null;
  on_hold_note?: string | null;
  members_only?: boolean | null;
  rounds?: string | string[] | null;
  registration_url?: string | null;
  registration_opens?: string | null;
  entry_close_date?: string | null;
  fee?: string | null;
  notes?: string | null;
  source_url?: string | null;
  flyer_url?: string | null;
  flyer_web?: string | null;
  flyer_source_url?: string | null;
  start_times?: unknown;
  lat?: number | null;
  lng?: number | null;
  world_level?: boolean | null;
}

interface RawClub {
  id: string;
  name: string;
  aliases?: string[] | null;
  state?: string | null;
  suburb?: string | null;
  address?: string | null;
  venue?: string | null;
  website?: string | null;
  orgs?: string[] | null;
  n_events?: number | null;
  kind?: string | null;
  country?: string | null;
  country_name?: string | null;
  notes?: string | null;
}

interface CoordEntry {
  lat: number;
  lng: number;
  p?: string;
  q?: string;
}

interface ClubCoordsData {
  clubs?: Record<string, CoordEntry | null>;
  places?: Record<string, CoordEntry | null>;
}

interface CountryEntry {
  code: string;
  name: string;
  iso2: string;
}

interface CachedDataset {
  fetchedAt: number;
  events: RawEvent[];
  eventsById: Map<string, RawEvent>;
  clubs: RawClub[];
  clubsById: Map<string, RawClub>;
  clubCoords: Record<string, CoordEntry | null>;
  placeCoords: Record<string, CoordEntry | null>;
  placeCoordsLower: Map<string, CoordEntry>;
  countries: CountryEntry[];
}

let datasetCache: CachedDataset | null = null;
let inflightLoad: Promise<CachedDataset> | null = null;

// ---------------------------------------------------------------------------
// Reference maps (countries, Australian states, major cities fallback)
// ---------------------------------------------------------------------------

const AU_STATE_NAMES: Record<string, string> = {
  "western australia": "WA",
  "new south wales": "NSW",
  "queensland": "QLD",
  "victoria": "VIC",
  "south australia": "SA",
  "tasmania": "TAS",
  "australian capital territory": "ACT",
  "northern territory": "NT",
};

const COUNTRY_ALIASES: Record<string, string> = {
  au: "AUS",
  aus: "AUS",
  australia: "AUS",
  us: "USA",
  usa: "USA",
  "united states": "USA",
  "united states of america": "USA",
  uk: "GBR",
  gb: "GBR",
  gbr: "GBR",
  "united kingdom": "GBR",
  "great britain": "GBR",
  england: "GBR",
  scotland: "GBR",
  wales: "GBR",
  nz: "NZL",
  nzl: "NZL",
  "new zealand": "NZL",
  ca: "CAN",
  can: "CAN",
  canada: "CAN",
  de: "GER",
  ger: "GER",
  deu: "GER",
  germany: "GER",
  fr: "FRA",
  fra: "FRA",
  france: "FRA",
  dk: "DEN",
  den: "DEN",
  dnk: "DEN",
  denmark: "DEN",
  nl: "NED",
  ned: "NED",
  nld: "NED",
  netherlands: "NED",
  ie: "IRL",
  irl: "IRL",
  ireland: "IRL",
  my: "MAS",
  mas: "MAS",
  mys: "MAS",
  malaysia: "MAS",
  kr: "KOR",
  kor: "KOR",
  "south korea": "KOR",
  jp: "JPN",
  jpn: "JPN",
  japan: "JPN",
};

const MAJOR_CITY_COORDS: Record<string, { lat: number; lng: number; label: string }> = {
  perth: { lat: -31.9505, lng: 115.8605, label: "Perth, WA" },
  sydney: { lat: -33.8688, lng: 151.2093, label: "Sydney, NSW" },
  melbourne: { lat: -37.8136, lng: 144.9631, label: "Melbourne, VIC" },
  brisbane: { lat: -27.4698, lng: 153.0251, label: "Brisbane, QLD" },
  adelaide: { lat: -34.9285, lng: 138.6007, label: "Adelaide, SA" },
  hobart: { lat: -42.8821, lng: 147.3272, label: "Hobart, TAS" },
  canberra: { lat: -35.2809, lng: 149.13, label: "Canberra, ACT" },
  darwin: { lat: -12.4634, lng: 130.8456, label: "Darwin, NT" },
  "gold coast": { lat: -28.0167, lng: 153.4, label: "Gold Coast, QLD" },
  newcastle: { lat: -32.9283, lng: 151.7817, label: "Newcastle, NSW" },
  auckland: { lat: -36.8485, lng: 174.7633, label: "Auckland, NZ" },
  wellington: { lat: -41.2865, lng: 174.7762, label: "Wellington, NZ" },
  christchurch: { lat: -43.5321, lng: 172.6362, label: "Christchurch, NZ" },
  london: { lat: 51.5072, lng: -0.1276, label: "London, UK" },
  manchester: { lat: 53.4808, lng: -2.2426, label: "Manchester, UK" },
  "los angeles": { lat: 34.0522, lng: -118.2437, label: "Los Angeles, USA" },
  "new york": { lat: 40.7128, lng: -74.006, label: "New York, USA" },
  phoenix: { lat: 33.4484, lng: -112.074, label: "Phoenix, USA" },
  "las vegas": { lat: 36.1699, lng: -115.1398, label: "Las Vegas, USA" },
};

// ---------------------------------------------------------------------------
// Data loading & caching
// ---------------------------------------------------------------------------

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "archery-calendars-mcp/1.0.0" },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

async function loadDataset(): Promise<CachedDataset> {
  const now = Date.now();
  if (datasetCache && now - datasetCache.fetchedAt < CACHE_TTL_MS) {
    return datasetCache;
  }
  if (inflightLoad) {
    return inflightLoad;
  }

  inflightLoad = (async () => {
    const [ausData, intlData, clubsData, coordsData, countriesData] = await Promise.all([
      fetchJson<{ events?: RawEvent[] }>(`${DATA_BASE}/events.json`),
      fetchJson<{ events?: RawEvent[] }>(`${DATA_BASE}/intl.json`),
      fetchJson<{ clubs?: RawClub[] }>(`${DATA_BASE}/clubs.json`),
      fetchJson<ClubCoordsData>(`${DATA_BASE}/club_coords.json`),
      fetchJson<{ countries?: CountryEntry[] }>(`${DATA_BASE}/intl_countries.json`).catch(() => ({
        countries: [] as CountryEntry[],
      })),
    ]);

    const eventsById = new Map<string, RawEvent>();
    const allEvents: RawEvent[] = [];

    for (const ev of ausData.events ?? []) {
      if (ev?.id && !eventsById.has(ev.id)) {
        eventsById.set(ev.id, ev);
        allEvents.push(ev);
      }
    }
    for (const ev of intlData.events ?? []) {
      if (ev?.id && !eventsById.has(ev.id)) {
        eventsById.set(ev.id, ev);
        allEvents.push(ev);
      }
    }

    const clubs = clubsData.clubs ?? [];
    const clubsById = new Map<string, RawClub>();
    for (const c of clubs) {
      if (c?.id) clubsById.set(c.id, c);
    }

    const clubCoords = coordsData.clubs ?? {};
    const placeCoords = coordsData.places ?? {};
    const placeCoordsLower = new Map<string, CoordEntry>();
    for (const [k, v] of Object.entries(placeCoords)) {
      if (v && typeof v.lat === "number" && typeof v.lng === "number") {
        placeCoordsLower.set(k.trim().toLowerCase(), v);
      }
    }

    const ds: CachedDataset = {
      fetchedAt: Date.now(),
      events: allEvents,
      eventsById,
      clubs,
      clubsById,
      clubCoords,
      placeCoords,
      placeCoordsLower,
      countries: countriesData.countries ?? [],
    };
    datasetCache = ds;
    return ds;
  })();

  try {
    return await inflightLoad;
  } finally {
    inflightLoad = null;
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function todayPerthIso(): string {
  // Australia/Perth is UTC+8 (no daylight saving)
  const perthMs = Date.now() + 8 * 60 * 60 * 1000;
  return new Date(perthMs).toISOString().slice(0, 10);
}

function clampLimit(val: unknown): number {
  if (typeof val !== "number" || !Number.isFinite(val)) return DEFAULT_LIMIT;
  return Math.max(1, Math.min(MAX_LIMIT, Math.floor(val)));
}

function clampRadius(val: unknown): number {
  if (typeof val !== "number" || !Number.isFinite(val)) return DEFAULT_RADIUS_KM;
  return Math.max(1, Math.min(MAX_RADIUS_KM, val));
}

function cleanStr(val: unknown): string {
  return typeof val === "string" ? val.trim() : "";
}

function isIsoDate(val: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(val);
}

function eventUrl(id: string): string {
  return `${SITE_BASE}/events/${encodeURIComponent(id)}/`;
}

function normalizeUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${SITE_BASE}/${trimmed.replace(/^\/+/, "")}`;
}

function resolveFlyerUrl(ev: RawEvent): string | null {
  return (
    normalizeUrl(ev.flyer_url) ||
    normalizeUrl(ev.flyer_web) ||
    normalizeUrl(ev.flyer_source_url) ||
    null
  );
}

function isCancelledOrOnHold(ev: RawEvent): boolean {
  if (ev.cancelled === true) return true;
  if (ev.on_hold === true) return true;
  if (typeof ev.status === "string" && ev.status.toLowerCase() === "cancelled") return true;
  return false;
}

function isClubOnlyEvent(ev: RawEvent): boolean {
  if (ev.category && ev.category.toLowerCase() === "club") return true;
  if (ev.members_only === true) return true;
  if (ev.level && /members[\s-]*only/i.test(ev.level)) return true;
  return false;
}

function normalizeCountryFilter(raw: string, countries: CountryEntry[]): { code: string | null; lower: string } {
  const lower = raw.trim().toLowerCase();
  if (!lower) return { code: null, lower: "" };
  if (COUNTRY_ALIASES[lower]) {
    return { code: COUNTRY_ALIASES[lower], lower };
  }
  for (const c of countries) {
    if (
      c.code.toLowerCase() === lower ||
      c.iso2.toLowerCase() === lower ||
      c.name.toLowerCase() === lower
    ) {
      return { code: c.code.toUpperCase(), lower };
    }
  }
  return { code: lower.length === 3 ? lower.toUpperCase() : null, lower };
}

function matchesCountry(ev: RawEvent, countryFilter: string, countries: CountryEntry[]): boolean {
  if (!countryFilter) return true;
  const { code, lower } = normalizeCountryFilter(countryFilter, countries);
  const evCode = (ev.country_code ?? "").toUpperCase();
  const evName = (ev.country ?? "").toLowerCase();
  if (code && evCode === code) return true;
  if (evName && (evName === lower || evName.includes(lower))) return true;
  return false;
}

function matchesState(ev: RawEvent, stateFilter: string): boolean {
  if (!stateFilter) return true;
  const lower = stateFilter.trim().toLowerCase();
  const mappedCode = AU_STATE_NAMES[lower] ?? stateFilter.trim().toUpperCase();

  const evStateCode = (ev.state_code ?? "").toUpperCase();
  const evUsState = (ev.us_state ?? "").toUpperCase();
  const evState = (ev.state ?? "").toLowerCase();

  if (evStateCode && evStateCode === mappedCode) return true;
  if (evUsState && evUsState === mappedCode) return true;
  if (evState && (evState === lower || evState.includes(lower) || evState.toUpperCase().startsWith(mappedCode + " "))) {
    return true;
  }
  return false;
}

function matchesDiscipline(ev: RawEvent, disciplineFilter: string): boolean {
  if (!disciplineFilter) return true;
  const needle = disciplineFilter.trim().toLowerCase();
  const hay = `${ev.discipline ?? ""} ${ev.name ?? ""}`.toLowerCase();
  return hay.includes(needle);
}

function matchesClub(ev: RawEvent, clubFilter: string, clubsById: Map<string, RawClub>): boolean {
  if (!clubFilter) return true;
  const needle = clubFilter.trim().toLowerCase();
  const clubRecord = ev.club_id ? clubsById.get(ev.club_id) : undefined;
  const hay = [
    ev.club_id,
    ev.host,
    ev.org,
    ev.location,
    ev.name,
    clubRecord?.name,
    ...(clubRecord?.aliases ?? []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return hay.includes(needle);
}

function matchesQuery(ev: RawEvent, query: string): boolean {
  if (!query) return true;
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const hay = [
    ev.name,
    ev.location,
    ev.org,
    ev.host,
    ev.discipline,
    ev.level,
    ev.state,
    ev.state_code,
    ev.us_state,
    ev.country,
    ev.country_code,
    ev.notes,
    Array.isArray(ev.rounds) ? ev.rounds.join(" ") : ev.rounds,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return terms.every((t) => hay.includes(t));
}

function matchesDateRange(ev: RawEvent, fromDate: string, toDate: string): boolean {
  const start = ev.start_date ?? "";
  const end = ev.end_date || start;
  if (!start) return false;
  if (fromDate && end < fromDate) return false;
  if (toDate && start > toDate) return false;
  return true;
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

function resolveEventCoords(ev: RawEvent, ds: CachedDataset): { lat: number; lng: number } | null {
  if (typeof ev.lat === "number" && typeof ev.lng === "number") {
    return { lat: ev.lat, lng: ev.lng };
  }
  if (ev.location) {
    const exact = ds.placeCoords[ev.location];
    if (exact && typeof exact.lat === "number" && typeof exact.lng === "number") {
      return { lat: exact.lat, lng: exact.lng };
    }
    const lower = ds.placeCoordsLower.get(ev.location.trim().toLowerCase());
    if (lower) {
      return { lat: lower.lat, lng: lower.lng };
    }
  }
  if (ev.club_id) {
    const clubPt = ds.clubCoords[ev.club_id];
    if (clubPt && typeof clubPt.lat === "number" && typeof clubPt.lng === "number") {
      return { lat: clubPt.lat, lng: clubPt.lng };
    }
  }
  return null;
}

function formatEventSummary(ev: RawEvent, distanceKm?: number) {
  const stateDisplay = ev.state_code || ev.us_state || ev.state || null;
  return {
    id: ev.id,
    name: ev.name,
    start_date: ev.start_date ?? null,
    end_date: ev.end_date ?? ev.start_date ?? null,
    country: ev.country ?? null,
    country_code: ev.country_code ?? null,
    state: stateDisplay,
    location: ev.location ?? null,
    org: ev.org ?? null,
    host: ev.host ?? null,
    club_id: ev.club_id ?? null,
    discipline: ev.discipline ?? null,
    level: ev.level ?? null,
    category: ev.category ?? null,
    entry_close_date: ev.entry_close_date ?? null,
    registration_url: normalizeUrl(ev.registration_url),
    flyer_url: resolveFlyerUrl(ev),
    ...(typeof distanceKm === "number" ? { distance_km: distanceKm } : {}),
    url: eventUrl(ev.id),
  };
}

function formatEventDetails(ev: RawEvent, ds: CachedDataset) {
  const coords = resolveEventCoords(ev, ds);
  const stateDisplay = ev.state_code || ev.us_state || ev.state || null;
  return {
    id: ev.id,
    name: ev.name,
    start_date: ev.start_date ?? null,
    end_date: ev.end_date ?? ev.start_date ?? null,
    dates_confirmed: ev.dates_confirmed ?? null,
    status: ev.cancelled ? "cancelled" : ev.on_hold ? "on_hold" : ev.status ?? "scheduled",
    on_hold_note: ev.on_hold_note ?? null,
    country: ev.country ?? null,
    country_code: ev.country_code ?? null,
    state: stateDisplay,
    location: ev.location ?? null,
    coordinates: coords,
    org: ev.org ?? null,
    host: ev.host ?? null,
    club_id: ev.club_id ?? null,
    discipline: ev.discipline ?? null,
    level: ev.level ?? null,
    category: ev.category ?? null,
    members_only: ev.members_only ?? false,
    rounds: ev.rounds ?? null,
    start_times: ev.start_times ?? null,
    registration_opens: ev.registration_opens ?? null,
    entry_close_date: ev.entry_close_date ?? null,
    fee: ev.fee ?? null,
    registration_url: normalizeUrl(ev.registration_url),
    flyer_url: resolveFlyerUrl(ev),
    source_url: normalizeUrl(ev.source_url),
    notes: ev.notes ?? null,
    url: eventUrl(ev.id),
  };
}

function formatClubSummary(club: RawClub, ds: CachedDataset) {
  const pt = ds.clubCoords[club.id];
  const coordinates =
    pt && typeof pt.lat === "number" && typeof pt.lng === "number"
      ? { lat: pt.lat, lng: pt.lng }
      : null;
  const countryCode = club.country ? club.country.toUpperCase() : "AUS";
  const countryName = club.country_name || (countryCode === "AUS" ? "Australia" : countryCode);

  return {
    id: club.id,
    name: club.name,
    aliases: club.aliases ?? [],
    country: countryName,
    country_code: countryCode,
    state: club.state ?? null,
    suburb: club.suburb ?? null,
    address: club.address ?? null,
    venue: club.venue ?? null,
    orgs: club.orgs ?? [],
    website: normalizeUrl(club.website),
    upcoming_or_listed_events: club.n_events ?? null,
    coordinates,
    url: `${SITE_BASE}/#/browse?q=${encodeURIComponent(club.name)}`,
  };
}

function sortByStartDate(a: RawEvent, b: RawEvent): number {
  const da = a.start_date ?? "9999-99-99";
  const db = b.start_date ?? "9999-99-99";
  if (da !== db) return da.localeCompare(db);
  return (a.name ?? "").localeCompare(b.name ?? "");
}

// ---------------------------------------------------------------------------
// Tool Definitions
// ---------------------------------------------------------------------------

const READ_ONLY_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

const TOOLS = [
  {
    name: "search_events",
    title: "Search Archery Events",
    description:
      "Search upcoming or date-range public archery events on archerycalendars.com by country, state, discipline, keyword, club, or date range. " +
      "Club-only and members-only days are hidden by default unless a specific club is explicitly filtered. Returns up to 50 events with direct archerycalendars.com links.",
    inputSchema: {
      type: "object",
      properties: {
        country: {
          type: "string",
          description:
            "Country name or code (e.g. 'Australia', 'AUS', 'AU', 'USA', 'US', 'UK', 'GBR', 'New Zealand', 'NZ').",
        },
        state: {
          type: "string",
          description:
            "State or territory code or name (e.g. 'WA', 'NSW', 'QLD', 'VIC', 'SA', 'TAS', 'ACT', 'NT', or US state code like 'CA', 'AZ').",
        },
        discipline: {
          type: "string",
          description:
            "Archery discipline filter (e.g. 'Target', 'Indoor', 'Field', '3D', 'Clout', 'Traditional', 'Flight').",
        },
        query: {
          type: "string",
          description:
            "Free-text keyword search across event name, venue/location, organisation, rounds, and notes.",
        },
        club: {
          type: "string",
          description:
            "Specific club name or club ID. When provided, club-only and members-only days for that club are also included.",
        },
        from_date: {
          type: "string",
          description:
            "Start of date range in YYYY-MM-DD format. Defaults to today (Australia/Perth date) when omitted.",
        },
        to_date: {
          type: "string",
          description: "Optional end of date range in YYYY-MM-DD format.",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: MAX_LIMIT,
          default: DEFAULT_LIMIT,
          description: "Maximum number of events to return (default 20, max 50).",
        },
      },
      additionalProperties: false,
    },
    annotations: READ_ONLY_ANNOTATIONS,
  },
  {
    name: "events_near_me",
    title: "Find Archery Events Near a Location",
    description:
      "Find upcoming public archery events near geographic coordinates (lat/lng) within a radius in kilometres, or fall back to a city, location, or state filter. " +
      "Club-only and members-only days are hidden by default. Returns distance in km when coordinates are available, plus direct archerycalendars.com links.",
    inputSchema: {
      type: "object",
      properties: {
        lat: {
          type: "number",
          minimum: -90,
          maximum: 90,
          description: "Latitude in decimal degrees (e.g. -31.9505 for Perth).",
        },
        lng: {
          type: "number",
          minimum: -180,
          maximum: 180,
          description: "Longitude in decimal degrees (e.g. 115.8605 for Perth).",
        },
        location: {
          type: "string",
          description:
            "City, suburb, or venue name fallback when lat/lng are not supplied (e.g. 'Perth', 'Sydney', 'London').",
        },
        state: {
          type: "string",
          description: "Optional state or territory code/name filter (e.g. 'WA', 'NSW').",
        },
        country: {
          type: "string",
          description: "Optional country name or code filter (e.g. 'AU', 'USA', 'UK').",
        },
        radius_km: {
          type: "number",
          minimum: 1,
          maximum: MAX_RADIUS_KM,
          default: DEFAULT_RADIUS_KM,
          description: "Search radius in kilometres when coordinates are used (default 100, max 1000).",
        },
        discipline: {
          type: "string",
          description: "Optional discipline filter (e.g. 'Target', 'Indoor', 'Field', '3D', 'Clout').",
        },
        from_date: {
          type: "string",
          description: "Start of date range in YYYY-MM-DD format. Defaults to today (Australia/Perth date).",
        },
        to_date: {
          type: "string",
          description: "Optional end of date range in YYYY-MM-DD format.",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: MAX_LIMIT,
          default: DEFAULT_LIMIT,
          description: "Maximum number of events to return (default 20, max 50).",
        },
      },
      additionalProperties: false,
    },
    annotations: READ_ONLY_ANNOTATIONS,
  },
  {
    name: "get_event_details",
    title: "Get Archery Event Details",
    description:
      "Retrieve full public details for a single archery event by its event ID, including dates, organisation/club, venue, discipline, level, rounds, entry close date, fee, registration URL, flyer URL, notes, and direct archerycalendars.com link.",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: "The unique event ID (for example from search_events or events_near_me).",
        },
      },
      required: ["id"],
      additionalProperties: false,
    },
    annotations: READ_ONLY_ANNOTATIONS,
  },
  {
    name: "list_clubs",
    title: "List Archery Clubs",
    description:
      "Search the public archery club directory by country, state, or keyword. Returns club name, location, state, country, coordinates (if available), public website, and archerycalendars.com link.",
    inputSchema: {
      type: "object",
      properties: {
        country: {
          type: "string",
          description: "Country name or code (e.g. 'Australia', 'AUS', 'AU', 'USA', 'UK', 'NZ').",
        },
        state: {
          type: "string",
          description: "State or territory code or name (e.g. 'WA', 'NSW', 'QLD', 'VIC', 'SA', 'TAS', 'ACT', 'NT').",
        },
        query: {
          type: "string",
          description: "Keyword to match against club name, aliases, suburb, address, or organisation.",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: MAX_LIMIT,
          default: DEFAULT_LIMIT,
          description: "Maximum number of clubs to return (default 20, max 50).",
        },
      },
      additionalProperties: false,
    },
    annotations: READ_ONLY_ANNOTATIONS,
  },
];

// ---------------------------------------------------------------------------
// Tool Handlers
// ---------------------------------------------------------------------------

async function handleSearchEvents(args: Record<string, unknown>) {
  const ds = await loadDataset();
  const country = cleanStr(args.country);
  const state = cleanStr(args.state);
  const discipline = cleanStr(args.discipline);
  const query = cleanStr(args.query);
  const club = cleanStr(args.club);
  const fromDateRaw = cleanStr(args.from_date);
  const toDateRaw = cleanStr(args.to_date);
  const limit = clampLimit(args.limit);

  if (fromDateRaw && !isIsoDate(fromDateRaw)) {
    return toolError("Invalid from_date. Expected YYYY-MM-DD format.");
  }
  if (toDateRaw && !isIsoDate(toDateRaw)) {
    return toolError("Invalid to_date. Expected YYYY-MM-DD format.");
  }

  const fromDate = fromDateRaw || todayPerthIso();
  const includeClubOnly = club.length > 0;

  const filtered = ds.events
    .filter((ev) => {
      if (isCancelledOrOnHold(ev)) return false;
      if (!includeClubOnly && isClubOnlyEvent(ev)) return false;
      if (!matchesDateRange(ev, fromDate, toDateRaw)) return false;
      if (!matchesCountry(ev, country, ds.countries)) return false;
      if (!matchesState(ev, state)) return false;
      if (!matchesDiscipline(ev, discipline)) return false;
      if (!matchesClub(ev, club, ds.clubsById)) return false;
      if (!matchesQuery(ev, query)) return false;
      return true;
    })
    .sort(sortByStartDate);

  const totalMatches = filtered.length;
  const sliced = filtered.slice(0, limit).map((ev) => formatEventSummary(ev));

  const payload = {
    total_matches: totalMatches,
    returned: sliced.length,
    filters: {
      country: country || null,
      state: state || null,
      discipline: discipline || null,
      query: query || null,
      club: club || null,
      from_date: fromDate,
      to_date: toDateRaw || null,
      club_only_hidden: !includeClubOnly,
    },
    events: sliced,
  };

  return toolSuccess(payload);
}

async function handleEventsNearMe(args: Record<string, unknown>) {
  const ds = await loadDataset();
  const hasLat = typeof args.lat === "number" && Number.isFinite(args.lat);
  const hasLng = typeof args.lng === "number" && Number.isFinite(args.lng);
  const location = cleanStr(args.location);
  const state = cleanStr(args.state);
  const country = cleanStr(args.country);
  const discipline = cleanStr(args.discipline);
  const fromDateRaw = cleanStr(args.from_date);
  const toDateRaw = cleanStr(args.to_date);
  const radiusKm = clampRadius(args.radius_km);
  const limit = clampLimit(args.limit);

  if (fromDateRaw && !isIsoDate(fromDateRaw)) {
    return toolError("Invalid from_date. Expected YYYY-MM-DD format.");
  }
  if (toDateRaw && !isIsoDate(toDateRaw)) {
    return toolError("Invalid to_date. Expected YYYY-MM-DD format.");
  }
  if (!hasLat && !hasLng && !location && !state && !country) {
    return toolError("Provide lat and lng coordinates, or a location or state to search near.");
  }
  if (hasLat !== hasLng) {
    return toolError("Provide both lat and lng together when searching by coordinates.");
  }

  let originLat = hasLat ? (args.lat as number) : null;
  let originLng = hasLng ? (args.lng as number) : null;
  let resolvedOriginLabel: string | null = null;

  if (originLat === null && location) {
    const cityHit = MAJOR_CITY_COORDS[location.toLowerCase()];
    if (cityHit) {
      originLat = cityHit.lat;
      originLng = cityHit.lng;
      resolvedOriginLabel = cityHit.label;
    }
  }

  const fromDate = fromDateRaw || todayPerthIso();

  const baseCandidates = ds.events.filter((ev) => {
    if (isCancelledOrOnHold(ev)) return false;
    if (isClubOnlyEvent(ev)) return false;
    if (!matchesDateRange(ev, fromDate, toDateRaw)) return false;
    if (!matchesCountry(ev, country, ds.countries)) return false;
    if (!matchesState(ev, state)) return false;
    if (!matchesDiscipline(ev, discipline)) return false;
    return true;
  });

  if (originLat !== null && originLng !== null) {
    const withDist: { ev: RawEvent; dist: number }[] = [];
    for (const ev of baseCandidates) {
      const pt = resolveEventCoords(ev, ds);
      if (!pt) continue;
      const dist = haversineKm(originLat, originLng, pt.lat, pt.lng);
      if (dist <= radiusKm) {
        withDist.push({ ev, dist });
      }
    }

    withDist.sort((a, b) => {
      const da = a.ev.start_date ?? "9999-99-99";
      const db = b.ev.start_date ?? "9999-99-99";
      if (da !== db) return da.localeCompare(db);
      return a.dist - b.dist;
    });

    const sliced = withDist.slice(0, limit).map(({ ev, dist }) => formatEventSummary(ev, dist));
    return toolSuccess({
      mode: "coordinates",
      origin: {
        lat: originLat,
        lng: originLng,
        label: resolvedOriginLabel,
      },
      radius_km: radiusKm,
      from_date: fromDate,
      to_date: toDateRaw || null,
      club_only_hidden: true,
      total_matches: withDist.length,
      returned: sliced.length,
      events: sliced,
    });
  }

  // Fallback: text/state matching when coordinates were not provided and location isn't in built-in cities
  const fallbackMatches = baseCandidates
    .filter((ev) => !location || matchesQuery(ev, location))
    .sort(sortByStartDate);

  const sliced = fallbackMatches.slice(0, limit).map((ev) => formatEventSummary(ev));
  return toolSuccess({
    mode: "location_filter",
    location: location || null,
    state: state || null,
    country: country || null,
    from_date: fromDate,
    to_date: toDateRaw || null,
    club_only_hidden: true,
    total_matches: fallbackMatches.length,
    returned: sliced.length,
    events: sliced,
  });
}

async function handleGetEventDetails(args: Record<string, unknown>) {
  const id = cleanStr(args.id);
  if (!id) {
    return toolError("Missing required parameter: id.");
  }
  const ds = await loadDataset();
  const ev = ds.eventsById.get(id);
  if (!ev) {
    return toolError(`No event found with id '${id}'. Use search_events or events_near_me to find valid event IDs.`);
  }
  return toolSuccess({
    event: formatEventDetails(ev, ds),
  });
}

async function handleListClubs(args: Record<string, unknown>) {
  const ds = await loadDataset();
  const country = cleanStr(args.country);
  const state = cleanStr(args.state);
  const query = cleanStr(args.query);
  const limit = clampLimit(args.limit);

  const countryNorm = country ? normalizeCountryFilter(country, ds.countries) : null;
  const stateLower = state.toLowerCase();
  const stateMapped = state ? (AU_STATE_NAMES[stateLower] ?? state.toUpperCase()) : "";
  const terms = query ? query.toLowerCase().split(/\s+/).filter(Boolean) : [];

  const filtered = ds.clubs
    .filter((club) => {
      if (countryNorm) {
        const clubCode = (club.country || "AUS").toUpperCase();
        const clubCountryName = (club.country_name || (clubCode === "AUS" ? "Australia" : "")).toLowerCase();
        const matchCode = countryNorm.code && clubCode === countryNorm.code;
        const matchName = clubCountryName && clubCountryName.includes(countryNorm.lower);
        if (!matchCode && !matchName) return false;
      }
      if (state) {
        const cs = (club.state ?? "").toUpperCase();
        const csLower = cs.toLowerCase();
        if (cs !== stateMapped && !csLower.includes(stateLower)) return false;
      }
      if (terms.length > 0) {
        const hay = [
          club.id,
          club.name,
          ...(club.aliases ?? []),
          club.suburb,
          club.address,
          club.venue,
          club.state,
          ...(club.orgs ?? []),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!terms.every((t) => hay.includes(t))) return false;
      }
      return true;
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const sliced = filtered.slice(0, limit).map((c) => formatClubSummary(c, ds));

  return toolSuccess({
    total_matches: filtered.length,
    returned: sliced.length,
    filters: {
      country: country || null,
      state: state || null,
      query: query || null,
    },
    clubs: sliced,
  });
}

function toolSuccess(structured: Record<string, unknown>) {
  return {
    content: [{ type: "text", text: JSON.stringify(structured, null, 2) }],
    structuredContent: structured,
    isError: false,
  };
}

function toolError(message: string) {
  return {
    content: [{ type: "text", text: message }],
    isError: true,
  };
}

// ---------------------------------------------------------------------------
// JSON-RPC 2.0 Dispatcher
// ---------------------------------------------------------------------------

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

function rpcOk(id: string | number | null, result: unknown) {
  return { jsonrpc: "2.0", id, result };
}

function rpcErr(id: string | number | null, code: number, message: string, data?: unknown) {
  return {
    jsonrpc: "2.0",
    id,
    error: data !== undefined ? { code, message, data } : { code, message },
  };
}

async function dispatchRpc(msg: JsonRpcRequest): Promise<Record<string, unknown> | null> {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
    return rpcErr(msg?.id ?? null, -32600, "Invalid Request");
  }

  const hasId = Object.prototype.hasOwnProperty.call(msg, "id") && msg.id !== undefined;
  const id = hasId ? (msg.id as string | number | null) : null;
  const method = msg.method;
  const params = (msg.params && typeof msg.params === "object" ? msg.params : {}) as Record<string, unknown>;

  // Notifications (no id) return null -> HTTP 202 Accepted
  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return null;
  }
  if (!hasId) {
    return null;
  }

  switch (method) {
    case "initialize": {
      const requested = typeof params.protocolVersion === "string" ? params.protocolVersion : "";
      const protocolVersion = SUPPORTED_PROTOCOL_VERSIONS.includes(requested)
        ? requested
        : DEFAULT_PROTOCOL_VERSION;
      return rpcOk(id, {
        protocolVersion,
        capabilities: {
          tools: { listChanged: false },
        },
        serverInfo: SERVER_INFO,
        instructions: SERVER_INSTRUCTIONS,
      });
    }

    case "ping": {
      return rpcOk(id, {});
    }

    case "tools/list": {
      return rpcOk(id, { tools: TOOLS });
    }

    case "tools/call": {
      const toolName = typeof params.name === "string" ? params.name : "";
      const toolArgs =
        params.arguments && typeof params.arguments === "object"
          ? (params.arguments as Record<string, unknown>)
          : {};

      try {
        switch (toolName) {
          case "search_events":
            return rpcOk(id, await handleSearchEvents(toolArgs));
          case "events_near_me":
            return rpcOk(id, await handleEventsNearMe(toolArgs));
          case "get_event_details":
            return rpcOk(id, await handleGetEventDetails(toolArgs));
          case "list_clubs":
            return rpcOk(id, await handleListClubs(toolArgs));
          default:
            return rpcErr(id, -32602, `Unknown tool: ${toolName}`);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return rpcOk(id, toolError(`Tool execution failed: ${message}`));
      }
    }

    case "resources/list":
      return rpcOk(id, { resources: [] });

    case "prompts/list":
      return rpcOk(id, { prompts: [] });

    default:
      return rpcErr(id, -32601, `Method not found: ${method}`);
  }
}

// ---------------------------------------------------------------------------
// HTTP Server (Streamable HTTP MCP Transport)
// ---------------------------------------------------------------------------

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method === "DELETE") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (req.method === "GET") {
    const accept = (req.headers.get("accept") || "").toLowerCase();
    // Stateless Streamable HTTP server does not open unsolicited SSE streams
    if (accept.includes("text/event-stream") && !accept.includes("application/json") && !accept.includes("*/*")) {
      return new Response("Method Not Allowed: this stateless MCP server accepts JSON-RPC over POST.", {
        status: 405,
        headers: { ...CORS_HEADERS, Allow: "GET, POST, DELETE, OPTIONS" },
      });
    }
    return jsonResponse({
      server: SERVER_INFO,
      protocol: "MCP Streamable HTTP (JSON-RPC 2.0)",
      supported_protocol_versions: SUPPORTED_PROTOCOL_VERSIONS,
      website: SITE_BASE,
      read_only: true,
      auth_required: false,
      tools: TOOLS.map((t) => ({ name: t.name, title: t.title, description: t.description })),
    });
  }

  if (req.method !== "POST") {
    return new Response("Method Not Allowed", {
      status: 405,
      headers: { ...CORS_HEADERS, Allow: "GET, POST, DELETE, OPTIONS" },
    });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonResponse(rpcErr(null, -32700, "Parse error: invalid JSON body"), 400);
  }

  if (Array.isArray(body)) {
    if (body.length === 0) {
      return jsonResponse(rpcErr(null, -32600, "Invalid Request: empty batch"), 400);
    }
    const responses = (await Promise.all(body.map((item) => dispatchRpc(item as JsonRpcRequest)))).filter(
      (r): r is Record<string, unknown> => r !== null,
    );
    if (responses.length === 0) {
      return new Response(null, { status: 202, headers: CORS_HEADERS });
    }
    return jsonResponse(responses);
  }

  const response = await dispatchRpc(body as JsonRpcRequest);
  if (response === null) {
    return new Response(null, { status: 202, headers: CORS_HEADERS });
  }
  return jsonResponse(response);
});
