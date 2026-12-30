# Sea Quest · Game design and implementation plan

**Release goal** — A player can finish six handcrafted dives in one sitting, then chase a personal best in Endless. A skilled player can clear every dive without firing.

**Release build** — All five implementation phases are included in the campaign. See the [README](README.md) for how to play, rebuild and test. The original [four experiments](prototypes.html) remain available for comparison. The design notes below record the decisions and acceptance targets used during development.

## The player experience

Start in still water. Spot the safest string of pearls. Turn toward the first one, fire into a jelly’s path and coast past it. The next pearl stuns a cluster, opening a shortcut. When the last pearl lights the descent current, decide whether to cut through the middle or circle around to the exit.

Keep the whole arena visible. Reserve the center for readable movement and put the richest scenery along the edges. Give the player a bright nose light, the pearls a white glint and the exit a moving ribbon of bubbles. Pair color with shape and motion. The HUD shows dive, score, pearl count and hearts.

| Opening palette | Final region reference |
| --- | --- |
| ![Blue and violet water with glowing pearls](shots/bloom.jpg) | ![Volcanic vents and deep reds](shots/ember.jpg) |
| Keep the luminous water and soft coral silhouettes. | Carry over the volcanic lighting. Keep the same sub, gold pearls and controls. |

## Decisions and tuning

**Agreed direction** — Desktop browser first, 360° mouse steering, gentle glide, one slower pulse per click. Bumble starts selected. Raywing and Twinfin are immediately available in Settings. All three share handling and collision geometry. Six campaign dives unlock Endless.

**Team recommendations for playtesting** — The values below are starting points. Record any changes with a replayable example of the problem they solve.

| System | Rule |
| --- | --- |
| Steering | Use a 1280 × 720 logical field. Pointer distance controls speed up to 300 px/s. Start with the prototype’s 115 ms smoothing time. A small dead zone prevents jitter. Offer sensitivity adjustment. Keyboard movement cancels the previous pointer target. |
| Firing | Fire along the nose at 410 px/s. Each primary click or new Space press produces one pulse. Holding produces no repeats. Turning after launch leaves its path unchanged. Consume it on first jelly hit so positioning matters. The prototype currently allows piercing. |
| Pearls | Eight per dive, +100 each. On pickup, stun jellies within 205 px for two seconds. Center the visual ring at the pickup event and show recovery before contact becomes dangerous. |
| Damage | Three hearts. Lose one per contact event, with two seconds of visible protection. Stunned jellies are harmless. Urchins and active vents remain dangerous. |
| Exit and score | The last pearl lights a current leading to the bottom exit. Crossing the exit gives +500 and heals one heart up to three. Add +250 for a clean dive and +50 per jelly cleared. No kill quota or countdown. |
| Retry | At zero hearts, retry the current campaign dive with three hearts and its entry score. Discard failed-attempt points. Track retries separately so they cannot earn a flawless run. A new run clears run state only. |
| Persistence | Save vehicle, settings, cleared dives, cosmetic rewards and separate campaign and Endless bests locally. Save campaign checkpoints at dive boundaries. Keep playing in memory when storage is unavailable. |

## Campaign

Each pair introduces one navigation problem, then asks the player to solve it under pressure.

| Dive | Arena | Player decision |
| --- | --- | --- |
| 1 · First Light | Abyssal Bloom, open ring, three slow jellies | Follow the outer pearls or cut across the center to trigger a stun. |
| 2 · Crossroads | Bloom, figure eight, four jellies and two fixed urchins | Time the center crossing or take the longer outer loop. |
| 3 · Slipstream | Drift Narrows, one visible current, four hunters | Ride the current through a pearl line or approach from calm water. |
| 4 · The Divide | Narrows, opposing lanes, sheltered crossing, five hunters | Switch lanes at the still center to avoid two urchins. |
| 5 · First Ember | Ember Rift, two alternating vents, five hunters | Read the warning bubbles and cross during the lull. No heat meter. |
| 6 · Last Descent | Rift, three staggered vents, one current, six hunters | Choose between a timed central sprint and two safer flanks. Reach the exit for the campaign finish. |

**Fairness checks.** Start with 180 px of clearance at spawn and 110 px at the exit from fixed hazards and initial enemy positions. Keep a traversable route at least 120 px wide. Cap current speed at 80 px/s and taper within 50 px of pearls. Give vents 1.2 seconds of visible warning before 0.8 seconds of activity. Confirm a safe crossing exists through every cycle and no pearl requires damage.

**Endless.** Unlock on the first campaign finish. Cycle validated layouts across the three regions, adding one hunter per circuit up to eight and capping pursuit at 145 px/s. Vary routes and timing within tested limits. Zero hearts ends the run. Record best score and deepest dive separately from campaign saves.

**Optional cosmetics.** Test Ghost Ray after Bloom, Nautilus after Narrows and Inferno after Rift. Reserve Golden Bumble for all six dives without damage or retries. These are stretch goals. No reward changes speed, health or hitbox.

## Implementation phases

Build in order. Each phase ends with a playable review before expanding scope.

| Phase | Deliverable | Ready to advance when |
| --- | --- | --- |
| 1 · Handling | Extract Bloom’s input, simulation, renderer and vehicle selection into a single Canvas game. Add explicit ready, playing, paused, settings and results states. Keep the gallery as a reference. | Ten taps yield ten pulses and a hold yields one. A turn leaves shots on course. Compare steering at 30, 60 and 120 fps. Focus loss, Settings and keyboard takeover leave no stale movement. |
| 2 · First playable pair | Define levels as data. Build dives 1–2, anchored stuns, first-hit pulses, damage recovery, exit, scoring and retry. | A new player can identify pearls and find the exit. Complete both dives without shooting. Test stun distances of 200 and 210 px, simultaneous hits, retry score restoration and switching subs mid-dive. |
| 3 · Full descent | Add current fields, urchins, vent timing, regional art, distinct warning sounds and the victory screen. Author dives 3–6. | Complete all six in sequence with mouse and keyboard in separate runs. Verify clearance, warning timing, safe routes and readable hazards with sound off. |
| 4 · Replay and rewards | Add versioned local saves, Continue, Endless, best scores and the vehicle collection. Add cosmetic rewards as art becomes available. | Check fresh, completed, unavailable and corrupt saves. Confirm Endless unlocks exactly once, respects caps and cannot overwrite a campaign checkpoint. |
| 5 · Release | Make the campaign the main entry. Build the offline edition from explicit sources, replacing screenshot-based discovery and copied code blocks. Include mute, reduced motion, concise help and credits. | Play from a fresh download with networking disabled and via HTTP. Test Chromium, Firefox and Safari, fullscreen, resizing, background tabs, restart and return visits. Verify stable frame pacing on a named reference laptop. |

### First review question

After two Bloom dives, ask players to describe the last time they changed course. If they mostly stayed still and fired, adjust pearl spacing, enemy approaches and stun feedback before adding more hazards.

### Scope and tradeoffs

The handling review favored clearer shot feedback. Keep the slower agreed speed and test visibility and first-hit behavior first. The campaign review favored adding heat management in the Rift. Use timed vents instead so late difficulty comes from reading the water. The engineering review favored one shared game loop and explicit level data. Keep the current prototype runnable throughout that transition.

Defer multiplayer, accounts, online leaderboards, weapon upgrades and dedicated mobile controls. Estimate remaining work after timing the first two playable dives.
