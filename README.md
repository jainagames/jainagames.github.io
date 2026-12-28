# Jaina Games

Home page and the four games of jainagames.github.io.

- `index.html` home page
- `eriya/` Jaina Eriya Yatana (memory game)
- `dobble/` Jaina Dobble with the Spot It cards. Same Firebase project as sjhubli-glitch/jaina-dobble (`jaina-dobble`)
- `orbit/` Jaina Timeless Orbit, a copy of sjhubli-glitch/timeless-orbit v12.27-b. Same Firebase project (`timeless-orbit`)
- `vibes/` Jaina Vibes (Leshya puzzle)
- `shared/` colours, fonts, sound and pictures used by the games
- `admin/` one admin page for all games. Dobble, Eriya and Vibes share one login; Timeless Orbit opens its own admin inside
- `shared/online.js` rooms, computer player, events, exam, results, leaderboard of Eriya and Vibes (data in `gm/eriya`, `gm/vibes` of the `jaina-dobble` database)
- `firebase/gm-rules.json` database rules of that folder. Replace ADMIN_CONDITION with the admin condition of the live rules
