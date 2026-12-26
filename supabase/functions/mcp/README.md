# Archery Calendars — Remote MCP Server (v1)

Public, read-only **Model Context Protocol (MCP)** server over **Streamable HTTP (JSON-RPC 2.0)** for [archerycalendars.com](https://archerycalendars.com).

*Created by an archer, for archers.*

## Live Endpoint

```
https://sllsqpfqwckwtljzjxli.supabase.co/functions/v1/mcp
```

- **Transport:** Streamable HTTP (JSON-RPC 2.0 via `POST`)
- **Authentication:** None required (public read-only calendar and club directory data)
- **CORS:** Enabled (`*`)

## Available Tools (Read-Only)

| Tool | Description |
| --- | --- |
| `search_events` | Filter upcoming or date-range public archery events by `country`, `state`, `discipline`, `query`, `club`, `from_date`, `to_date`, and `limit` (default 20, max 50). Hides club-only and members-only days unless a specific `club` is filtered. |
| `events_near_me` | Find upcoming public archery events near `lat`/`lng` within `radius_km` (default 100, max 1000), or fall back to `location`/`state`. Returns distance in km when coordinates are available. |
| `get_event_details` | Retrieve full public details for a single event by `id`, including dates, club/organisation, venue, discipline, rounds, entry close date, fee, registration URL, flyer URL, and direct `archerycalendars.com` link. |
| `list_clubs` | Search the public club directory by `country`, `state`, or `query` (default 20, max 50). |

Every returned event includes its direct `https://archerycalendars.com/events/<id>/` link.

## How to Connect

### Grok Bot / Cursor / Claude / ChatGPT (Remote MCP)

Add a new remote Streamable HTTP MCP server using:

```json
{
  "mcpServers": {
    "archery-calendars": {
      "url": "https://sllsqpfqwckwtljzjxli.supabase.co/functions/v1/mcp"
    }
  }
}
```

### Quick Verification with `curl`

```bash
# Initialize
curl -s -X POST https://sllsqpfqwckwtljzjxli.supabase.co/functions/v1/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"curl","version":"1.0"}}}'

# List tools
curl -s -X POST https://sllsqpfqwckwtljzjxli.supabase.co/functions/v1/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}'

# Search upcoming WA events
curl -s -X POST https://sllsqpfqwckwtljzjxli.supabase.co/functions/v1/mcp \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"search_events","arguments":{"state":"WA","from_date":"2027-01-01","to_date":"2027-02-28","limit":10}}}'
```

## Data & Privacy

- Fetches public JSON files directly from `https://archerycalendars.com/data/` (`events.json`, `intl.json`, `clubs.json`, `club_coords.json`, `intl_countries.json`) with a 5-minute in-memory cache.
- Read-only: performs no writes and accesses no private database tables, `auth.users`, or personal contact details.
