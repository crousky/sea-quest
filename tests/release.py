"""Play the campaign via DOM controls at accelerated simulation time."""
import json
from pathlib import Path
from shutil import which
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ROUTES = json.loads((ROOT / "tests/routes.json").read_text())["mouse"]


def play(page, wave, route):
    page.wait_for_function("previous === 'ready' && engine.state === 'ready'")
    # Advance physics between real UI transitions. No score, entity or save edits.
    result = page.evaluate("""points => {
      document.querySelector('#action').click()
      const canvas = document.querySelector('#ocean')
      const box = canvas.getBoundingClientRect()
      for (const [x,y] of points) {
        const remaining = engine.pearls.length
        canvas.dispatchEvent(new PointerEvent('pointermove', {
          clientX: box.x + x / canvas.width * box.width,
          clientY: box.y + y / canvas.height * box.height,
          pointerType: 'mouse', isPrimary: true
        }))
        for (let i=0; i<300 && engine.state==='playing' &&
             engine.pearls.length === remaining; i++) engine.update(1/60)
      }
      return [engine.wave, engine.state, engine.pearls.length, engine.hp,
              engine.score, engine.flawless, engine.shots.length]
    }""", route)
    assert result == [wave, "results", 0, 3, wave * 1550, True, 0], result
    page.wait_for_function("previous === 'results'")


def verify(page, url):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(5000)
    page.goto(url)
    page.wait_for_function("previous === 'ready'")
    assert page.locator("#endless").is_hidden()
    page.click("#settings")
    assert page.locator("#fleet button:disabled").count() == 4
    assert "Bumble" in page.locator('#fleet [aria-pressed="true"]').inner_text()
    page.locator("#sound").uncheck()
    page.click("#done")
    assert len(ROUTES) == 6
    rewards = {2: ["Ghost Ray"], 4: ["Nautilus"], 6: ["Inferno", "Golden Bumble", "Endless"]}
    for wave, route in enumerate(ROUTES, 1):
        play(page, wave, route)
        for name in rewards.get(wave, []):
            assert name in page.locator("#news").inner_text(), name
        if wave == 2:
            page.reload()
            page.wait_for_function("previous === 'ready'")
            assert "Continue dive 3" in page.locator("#action").inner_text()
        if wave < 6:
            page.click("#action")
            page.wait_for_function("previous === 'ready'")

    assert page.locator("#endless").is_visible()
    page.click("#settings")
    assert page.locator("#fleet button:disabled").count() == 0
    page.locator("#fleet button").filter(has_text="Golden Bumble").click()
    page.click("#done")
    page.reload()
    page.wait_for_function("previous === 'ready'")
    assert page.locator("#endless").is_visible()
    assert page.locator("#new").is_hidden()
    page.click("#settings")
    assert "Golden Bumble" in page.locator('#fleet [aria-pressed="true"]').inner_text()
    assert not page.locator("#sound").is_checked()
    page.click("#done")
    page.wait_for_function("engine.state === 'ready'")
    page.click("#endless")
    page.wait_for_function("engine.endless && previous === 'ready'")
    play(page, 1, ROUTES[0])
    page.reload()
    page.wait_for_function("previous === 'ready'")
    assert page.evaluate("[data.best,data.checkpoint,data.endlessBest,data.deepest]") == [
        9300, None, 1550, 1
    ]
    assert not errors, errors
    print(f"{url} passed campaign, checkpoint, fleet, reload and Endless checks")


def run(browser, entry):
    page = browser.new_page()
    blocked = []

    def serve(route):
        url = urlparse(route.request.url)
        path = (ROOT / url.path.lstrip("/")).resolve()
        # For the download, only the HTML file itself is available.
        if (url.netloc == "sea.test" and ROOT in path.parents and path.is_file()
                and (entry == "index.html" or path == ROOT / entry)):
            route.fulfill(path=path)
        else:
            blocked.append(route.request.url)
            route.abort()

    page.route("**/*", serve)
    verify(page, "http://sea.test/" + entry)
    assert not blocked, blocked
    page.close()


if __name__ == "__main__":
    with sync_playwright() as playwright:
        chromium = playwright.chromium.launch(executable_path=which("chromium"))
        for edition in ["index.html", "Sea-Quest.html"]:
            run(chromium, edition)
        chromium.close()
