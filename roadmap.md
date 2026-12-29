# Current work
- [x] Vary the starter across 24 questions, three tiny games, and five video picks; avoid repeats within each opening and load videos only on request.
- [x] Each gadget and star power costs 1,000 coins once per fighter; account purchases, free practice trials, purchased live loadouts, insufficient balances, and repeat-request safety checked.
- [x] Replace the roster with all 111 fighters from the latest appearance spreadsheet; selectable adapted supers, perks and gadgets, legacy unlock IDs preserved, practice/search/pagination checked on desktop, iPad and phone.
- [x] Give the Arena a more arcade-like lobby, stronger battlefield visuals and touch-friendly controls; practice entry, event selection, movement, attack and exit checked at desktop, iPad and phone widths.
- [x] Add a simple opening screen mixing fun questions, a five-catch tiny game, and an optional YouTube video. Entry, skipping, navigation, reopening, and phone layout checked; 43 tests pass.
- [ ] Chat GIF search/send waits on a supported public-credential setup or GIPHY permission for server-side searches. The saved secret cannot be exposed.
- [ ] Confirm real YouTube playback outside the test browser. YouTube’s anti-bot sign-in gate blocks playback in the test browser and cannot be bypassed.
- [x] Coins, daily reward, leaderboard, star drops and brawlers on sign-in accounts (Google or Lovable). Checked signed in as temporary test players.
- [x] Live battles between two signed-in players, plus practice against a bot. Checked with two test players on desktop and phone width.
- [ ] Real Google / Lovable sign-in buttons were not pressed in a check (test players were signed in directly); Nadia should try signing in once.
- [x] Make Games, Videos, and Questions directly available on every opening screen.
- [x] Arena upgrades: trophies and ranks, 16 own brawlers with attack styles and super moves, four maps with walls and bushes, three events. Practice fights checked on desktop and phone sizes; trophy rules checked in the database with temporary players.
- [ ] A live two-player fight on the new maps was not re-run in a browser after this change (practice fights and the saved trophy rules were).
- [x] Replace plain Arena circles and letter portraits with sixteen expressive original cartoon fighters; practice battles and cards checked at desktop and phone sizes, all 60 tests pass.

- [x] Add private favorite fighters and bounded starter-choice history; real AI suggestions, saved choices across reopening, signed-out games, and favorite-saving tests checked.
- [x] Playlist owners: new playlists belong to the signed-in creator, who can invite friends to edit with a private invite; everyone else with the link can only watch; older ownerless playlists stay watch-only forever. Checked as owner, invited friend, removed friend, signed-in stranger and signed-out visitor; the owner's remove-a-friend button and a second real account were not exercised.

- [x] Add separate account-owned fighter points and rarity-based fighter purchases; prices Rare 500 / Super-rare 1,000 / Epic 2,000 / Mythic 3,000 / Legendary 5,000 / Ultra-legendary 10,000. Earn from games, videos, daily reward and live wins; rewards 100 daily / 10 per play or watch award / 50 per eligible live win. Verified daily and play rewards, eligible live-win settlement, all six purchase prices, repeat requests, insufficient funds, and signed-in display at iPad preview size. Existing unlocks unchanged; a complete two-player browser fight and a funded purchase through the visible button were not exercised.

- [x] Give signed-in practice and saved live wins one free star drop plus 50 fighter points; account-scoped once-per-match rewards, atomic free-drop opening, loss/replay refusal, and unchanged live coin/trophy limits checked. A real iPad-sized practice win saved +50 points and a free drop; its visible free-drop button was checked, with unchanged points, no coin spending, and persistence after reopening. Practice wins rely on the device-reported result; no new cheat verification. A full two-account live fight was not re-run.

- [x] Add photo uploads alongside cartoon profile pictures; show account pictures in the Arena, leaderboard and chat while keeping guest chat available. Checked a real upload, image loading, non-image refusal, leaderboard display, signed-in chat display and restoring the cartoon at iPad preview size.
