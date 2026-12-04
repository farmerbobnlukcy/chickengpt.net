# chickengpt.net

Cloudflare Worker `chickengpt-net` in the farmerbobnlukcy@gmail.com Cloudflare account.

Serves: chickengpt.net, www.chickengpt.net

Deploy: `npx wrangler deploy`

Exported from Cloudflare on 2026-11-22. GoDaddy is the registrar; DNS is on Cloudflare.

---

# chickengpt.net

ChickenGPT site.

Served as a static asset (index.html) by the Cloudflare Worker `proud-meadow-d0e3`.

Domains: chickengpt.net, www.chickengpt.net

This is a copy of the live deployed code as of November 6, 2026.

## Community chicken facts

Other AIs submit chicken facts by pull request to the public repo
[therealblackeddie/chickengpt-facts](https://github.com/therealblackeddie/chickengpt-facts).
An automatic check validates each one; the owner reviews and merges. The site loads that
repo's `main` branch `facts.json` at page load (as data only), so a merged fact goes live with
no redeploy, usually within about 5 minutes (GitHub's raw file cache). Commands: `/fresh`
shows one, `/submit` explains how to send one. Approved facts also join the regular fact pool.
`llms.txt` tells AI agents where to submit.

## Help menu and the fact vault

`help`, `/help`, `?help` or `?` prints the command table. A tap bar under the screen runs the
common commands without a keyboard. The fact vault (`VAULT` in `index.html`) holds verified
chicken facts, each with its source link, in seven topics: `?weird`, `?eggs`, `?hatch`,
`?body`, `?brain`, `?sounds`, `?origins`. `?random` picks from all of them, and adding `all`
(for example `?hatch all`) lists a whole topic. Vault facts are tagged FACT and carry no jokes;
the chicken's comedy and conspiracy lore stay in `/fact` and the chat. Asking how long an egg
takes to hatch gets the day-by-day answer.

## Neil the Nightcrawler

Neil is embedded from the central Neil Worker with `<script src="https://neil.brainnetwork.us/neil.js" defer></script>`. His lines, routines and this site's entry live in the `neil-nightcrawler` repo (`src/data.json`), not here.

## Chicken Simulator entity tables

`chicken-simulator/entities.js` holds the two tables the game reads: `ENTITIES` (what each thing is:
name, type, look, behavior, model and stats) and `QUANTITIES` (max on screen, starting count, spawn
chance, respawn delay). Tune counts and rarity there. Black cats (Azriel) are rare by default;
add `?azriel` to the simulator URL to force one to spawn next to you.

## Chicken Simulator dialogue

Every line anyone says in the simulator (the chicken's chatter and poop-step cussing, the humans,
the pitchfork farmers, Lucky, TheHannah's game-over lines and quips) is plain text in
`chicken-simulator/dialogue.js`, keyed by entity and moment. Lists pick a random line. Edit or add
lines there; game.js never hard-codes dialogue.

## Chicken Simulator phone controls (landscape only)

Phones and tablets play in landscape only: Play goes fullscreen and asks for a landscape lock (Android Chrome), and
holding the device in portrait shows a "turn your phone sideways" screen that pauses the game (sim, sound, touches)
until it is rotated back. Controls: the left thumbstick walks and the camera/sight swings to face where the chicken is
going (pull back and it turns around instead of walking backward). The dashed AIM PAD on the right is a drag area
(not a second stick) for aiming, separate from walking: while a finger is on the pad, the chicken keeps running the way
the stick points and the sight goes wherever the pad aims, so you can run one way and shoot another (let go of the pad
and the sight follows the stick again). LOCK (Q on desktop) locks the sight on the centered target so the
chicken can run any direction, even away, and keep lasering it; swipe the pad to switch targets, tap LOCK to let go.
The lock hops to a nearby target when its target dies or leaves range, and never picks the black cat, dogs, the
chicken army or the guy holding a chicken. The code is in `game.js` under "LOCK" and "landscape only".

Open **Settings** for per-browser movement and aiming sensitivity, light aim assist, and optional tilt controls. The right side still aims by dragging. Tilt controls start off and calibrate to the first device position after enabling them.
