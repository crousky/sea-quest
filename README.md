# Sea Quest

Pilot a sub through six single-screen dives. Collect eight gold pearls in each dive, then escape through the glowing ring at the bottom. Every dive has a route you can complete without firing.

[Download the offline game](Sea-Quest.html) · [Design and milestones](DESIGN.md) · [Prototype gallery](prototypes.html)

![Sea Quest opening screen](docs/first-light.jpg)

## Play

Download the raw **Sea-Quest.html** file and open it in a desktop browser. The game includes its fonts, artwork and sound effects. No network connection or account is required.

| Action | Controls |
| --- | --- |
| Steer | Move the mouse farther away to swim faster, or use WASD or arrows |
| Fire | Click or press Space once per pulse |
| Pause and resume | P or the pause button |
| Change sub, adjust sensitivity, mute, reduce motion or view help | Settings |

A pearl stuns nearby jellyfish for two seconds. Watch the countdown around each bell. Pulses clear a single jelly. Avoid spiked urchins, follow current arrows and watch vents for the warning before an eruption.

Earn 100 points per pearl, 50 per jelly cleared, 500 on escape and 250 for a clean dive. Escape repairs one heart. A retry restores three hearts and rolls back points earned on the failed attempt.

Clear dives 2, 4 and 6 to unlock Ghost Ray, Nautilus and Inferno. Complete the campaign without damage or retries for Golden Bumble. All seven subs have the same handling and hitbox. Endless unlocks after dive 6. It cycles through the regions with mirrored routes, faster pursuit and more hunters. Running out of hearts ends the run.

### Saves

Checkpoints update at campaign results. Starting a new campaign replaces the old checkpoint when the new dive ends. Endless tracks its own best and deepest dive. Saves stay in the current browser and origin. Local file storage varies by browser and file path. If storage is blocked, progress lasts for the session. Use the same web address for reliable repeat visits.

## Develop

Edit the sources in `game/`. Rebuild the root web entry and standalone file with Python 3.9+ before committing. To play the served version, run the commands below and open the local server on port 3000.

```sh
python3 bundle.py
python3 -m http.server 3000
```

The web entry requires `game/` and `fonts/` alongside `index.html`. The standalone build embeds the scripts, styles, fonts and licenses. No external runtime libraries are used.

### Verification

Use Node 20+ and Python with Playwright and Chromium installed. Browser tests intercept local requests so a web server is unnecessary.

```sh
python3 bundle.py --check
node --test tests/*.js
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/release.py
python3 tests/smoke.py
```

The Node suite checks handling, scoring, hazards, progression, persistence and two deterministic no-fire routes through the whole campaign. The release suite drives the browser with accelerated simulation time, including a checkpoint reload and an Endless dive. The smoke test covers the earlier gallery. For a manual check, try both input methods, resize during a dive, enter fullscreen, switch tabs and resume, and verify vent timing with audio muted.

### Earlier work

The [vehicle trial](Vehicle-Trials.html), [design experiment](Design-Review.html) and [illustrated notes](Design-Review.pdf) are historical references. The release uses 360° mouse steering and one shot per click. Space Grotesk and Russo One are distributed with their licenses in `fonts/`.
