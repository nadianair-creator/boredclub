<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project architecture
- Use TanStack Start file-based routing for the website; keep client-only activity state in activity components so games need no accounts or external services.
- Keep reusable activity definitions and game rules in `src/lib/activities.ts` and interactive activity panels in `src/components/activities.tsx` for independently testable rules.
- Chat rooms need no accounts: the `chat_messages` table has no browser policies, and only the server functions in `src/lib/chat.functions.ts` read or write it, scoped to a validated room code, so one room can never list another.
- Profile photos use private Cloud storage: browsers upload only into their own verified user folder, server functions validate the saved path and issue short-lived display URLs, and chat stores an optional verified sender id so guest messages remain account-free.
- Playlists are watched through their link but edited by account: their tables have no browser access, reads are scoped to the validated UUID code, and every write checks the signed-in session against the owner or the invited editors on the server; ownerless legacy playlists stay read-only, and the owner and invite code never leave the server except to the owner.
- The third-party game library is data, not code: rows live in the `library_games` table (public view-only, unique `title_key` enforces no duplicates) and are read a page at a time through `src/lib/games.functions.ts`; `scripts/import-games.ts` builds the rows from the catalog feed, and embed/cover URLs are derived from the validated game id, never stored or taken from the address bar.
- Shorts history is private, bounded Cloud data scoped only to a server-issued HttpOnly partitioned viewer cookie; never accept viewer identity from client input or expose history via public policies. Count actual visible playback, not scrolls, and keep recommendation rules in `src/lib/shorts.ts` independently testable.

- Keep the opening challenge in a root-level wrapper around the route outlet with in-memory entry state, so each full opening shows it once without changing shared links or interrupting in-app navigation.
- Coins, brawlers and battles belong to sign-in accounts: their tables have no browser access, every server function in `src/lib/arena.functions.ts` takes the player id from the verified session (never from input), and amounts, limits and rewards are decided in database functions so a browser cannot grant itself anything. Game rules stay in `src/lib/brawl.ts` for independent tests.
- Live battles sync over a broadcast room named after the private battle id; each player's own game decides the hits it takes, and coins move only when the loser's signed-in session reports the defeat. Treat every room message as untrusted input.
- Arena events and maps are data in `src/lib/brawl.ts`; both players derive the map from the event and the private battle id, never from a room message, and trophies change only in the database function that settles a battle.

- The fixed 111-fighter roster lives in `src/lib/fighter-roster.json`; retain the first sixteen legacy IDs when renaming fighters so account unlocks, power and trophies remain attached.
- Apply combat ability and incoming-damage helpers from `src/lib/brawl.ts` to both player and practice-bot paths so shields, control hits and storm stay consistent.
- Ability purchases are account-owned, charged atomically in the database, and live loadouts are validated and snapshotted there; never derive live perks from broadcast messages, so free practice trials cannot unlock paid live abilities.
- Video search and Shorts recommendations spend the shared video-search allowance, so their server functions require a signed-in session and are fetched from the component, never the route loader (no session during server render).

- Personal starter preferences are account-private and bounded to three favorites and thirty choices; AI Gateway runs only on an authenticated explicit request and can select only validated existing starter activities.
- Fighter points are separate account-owned balances: database functions atomically charge the fixed fighter price and preserve existing unlocks; daily claims and triggers on valid play awards and settled live wins decide rewards, never browser input. Practice rewards require a server-issued account-scoped match ID and settle once; free-drop consumption is atomic and uses fixed server rewards.
