# Wilderness Gnomes 3D

**[Play Wilderness Gnomes 3D in your browser](https://sheldonite.github.io/Wilderness-Gnomes-3D/)**

[![Nick and Mystery in the woods](public/preview.jpg)](https://sheldonite.github.io/Wilderness-Gnomes-3D/)

Choose one of five wanderers and see how long you and your companion can survive. Use the share button on the title screen to invite a friend. Everyone plays their own single-player run. Progress stays in the current browser profile, separate from the original game.

Pick a wanderer and enter the woods. Your starting arm attacks automatically. Collect blue crystals to gain levels, dodge red attack markers and pick up treasure before it gets left behind. The Squirrel Chief arrives after one minute. Survive each fight to start the next countdown.

The woods extend in every direction. Only nearby areas stay loaded. Each area uses a fixed seed and its coordinates, so you can retrace the same trails, trees, rocks and bridges even after a reload. Exploring farther adds nothing to your save file. Each run still starts at the clearing with fresh enemies and loot.

Scouts charge along red lanes. Step sideways when the arrows appear. Acorn barrages mark your position and the path ahead, so cut to one side or dash through the danger. Bosses attack faster below half health. Enemy strength rises with time and your level.

Only **elite creatures** drop treasure chests. Look for a gold ring and an Elite health bar. The first elite appears 45–55 seconds into a run. Later appearances are 90–150 seconds apart and wait for any active boss or elite to clear. Each defeated elite drops one chest with 3 gold and an ability rank when available. Boss relics appear as purple gems in gold rings.

## Play on an iPhone

Open [Wilderness Gnomes 3D](https://sheldonite.github.io/Wilderness-Gnomes-3D/) in Safari to play directly on your phone.

To try the local build, connect the iPhone to the same network as this PC. Double-click **Play on iPhone.cmd** on Windows, then scan the QR code with the iPhone camera and open the link in Safari. Keep the window open while playing. Anyone on that network can use the link until you close the window. The local address and the public site have separate saves.

Portrait and landscape both work. Landscape gives you a wider view of approaching enemies. New touch profiles start on **Light** graphics. Change graphics in Settings or Pause.

| Touch control | Action |
| --- | --- |
| Drag anywhere on the left half | Move. Lift your thumb to stop. |
| Tap Dash | Dash while moving or in the direction you face. |
| Swipe sideways on the right half | Turn the camera. |
| Swipe up or down on the right half | Zoom in or out. |
| Tap Trade near a stall | Open the shop. |
| Tap the pause icon | Pause, change settings or bank loot. |

## Keyboard and mouse

| Control | Action |
| --- | --- |
| WASD or arrow keys | Move |
| Space | Dash |
| Q and E or mouse drag | Rotate camera |
| Scroll wheel | Zoom |
| F | Trade near a stall or start a run at the arch |
| 1–5 or left and right arrows on the title screen | Choose Nick, Hailey, Sheldon, Ron or Jared |
| 1–3 during upgrades | Choose a card |
| R during upgrades | Reroll when available |
| Esc | Pause, resume or close a shop |

Your companion gains a rank with each level up to rank 10. Nick travels with Mystery, Hailey with Midnight, Sheldon with Frankie, Ron with Tobias and Jared with Leo.

Leo lunges at enemies and fetches nearby loot for Jared between attacks. Sheldon starts with one Frankie, gains a second at level 2 and reaches the maximum of three at level 4. All three keep gaining ranks together.

At zero health, you immediately regain control in Newnan Market Square at full health. Collected gold and rare rocks go into your permanent balance. Temporary skills, foes and attacks clear. Walk up to Ellis for new starting arms, June for permanent upgrades, Moss for cosmetics or Wren for charms. Head through the central arch with F or click **Enter the woods**.

Every repeatable market upgrade, ability and boss relic can reach **rank 100**. Market ranks carry over between runs. Abilities and relics reset when you leave the woods. The shop shows your current bonus and what the next rank adds. Trail Boots, Quilted Cloak and Wayfinder Stone gain smaller increments at higher ranks. Split Charm adds damage to the volley once you have five shots, and Firefly Orbit keeps adding damage once you have eleven fireflies.

This adaptation uses a new 3D map, movement and collision model, and rebalanced combat. Boss attack patterns, abilities, and prices differ from the 2D edition. The King Rumbles fight leads straight into the Siltbeak countdown, followed by repeating encore fights. The settings screen has a lighter graphics mode for slower hardware.

## Development

Use Node.js 22.12 or newer. Run `npm ci`, then `npm run dev` for local development. Run `npm run build` to type-check, build the site in `dist/` and regenerate the offline file. Run `npm run phone` to share the built site on your local network. It creates a build if one is missing. Rebuild after source changes.

Run `npm test` with Chrome installed for the gameplay, persistence, market, offline and iPhone touch checks. The tests create their own temporary browser profile. Run `node tests/balance.mjs 3` to compare three seeded runs per wanderer with different movement strategies and gear.

Run `node tests/first-boss.mjs` for 25 automated fresh starts per wanderer with the Spell Charm, five movement strategies and no purchases. It records surviving the Squirrel Chief’s arrival and defeating it separately in `artifacts/first-boss.csv`. Each simulation stops at death, victory or 180 active seconds. Use `node tests/first-boss.mjs second-batch 25` for a separate set of seeds. The bots read game state directly, so use the keyboard and touch tests to check controls.

The terrain maps, market textures, music, portraits, and selected mesh data are included. [Credits](CREDITS.md) lists their sources.

For offline play, open **Play Wilderness Gnomes.html** after building. Keep it in the same location and browser profile to retain your local save. The offline copy and the website have separate saves.

Pushes to `main` build the game and publish only the contents of `dist/` to GitHub Pages.
