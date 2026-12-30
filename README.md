# Sea Quest

A single-player underwater arcade game in development. Pilot Bumble through a field of glowing pearls, dodge jellyfish and dive through the opening below.

[Game design and implementation plan](DESIGN.md) · [Offline prototype](Sea-Quest.html) · [Vehicle trials](Vehicle-Trials.html)

![Abyssal Bloom with Bumble](shots/bloom.jpg)

## Play the prototype

Download **Sea-Quest.html**, open it in a desktop browser and select **Abyssal Bloom**. The other three dives are separate design experiments. The six-level campaign is planned.

- Move the pointer to steer. Click once per shot. Arrow keys or WASD and Space also work.
- Pick up all eight golden pearls. Each stuns nearby jellies. Enter the glowing ring below to advance.
- Open Settings to switch between Bumble, Raywing and Twinfin. The browser remembers your choice when storage is available.
- P pauses, R restarts and Escape closes Settings or returns to the gallery.

## Develop

Run these commands from the checkout with Python 3.9 or newer.

```sh
python3 bundle.py
python3 -m http.server 3000
```

Open the server root for the gallery or `/bloom.html` for the chosen game. The build uses only the Python standard library. Edit the individual games and gallery sources, then rebuild and include the generated HTML with your changes. The builder also synchronizes vehicle art and Settings from `bloom.html` to `Vehicle-Trials.html`. Font licenses live in `fonts/`.

For browser checks, install Playwright in a Python environment with Chromium available, then run the test. It serves local files through request interception.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/smoke.py
```

The [early design experiment](Design-Review.html), its [PDF](Design-Review.pdf) and the [vehicle comparison](Vehicles.jpg) document earlier choices. The current plan supersedes the manta player and hold-to-fire experiment.
