"""Run against the checked-in prototype without network access or a server."""
from pathlib import Path
from shutil import which
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def serve(route):
    path = (ROOT / urlparse(route.request.url).path.lstrip('/')).resolve()
    if ROOT in path.parents and path.is_file():
        route.fulfill(path=path)
    else:
        route.abort()


def verify(browser, entry):
    page = browser.new_page()
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('**/*', serve)
    page.goto('http://sea.test/' + entry)
    assert page.locator('.card img').evaluate_all(
        'imgs => imgs.length === 4 && imgs.every(img => img.naturalWidth > 0)'
    )
    for step, name in enumerate(['bloom', 'reef', 'sonar', 'ember', 'bloom']):
        page.click(f'a[href="#{name}"]')
        page.frame_locator('iframe').locator('body > canvas').first.wait_for()
        game = page.frames[1]
        if name == 'bloom':
            game.click('#settings')
            selected = game.locator('[aria-pressed=true] b').inner_text()
            assert ('Twinfin' if step else 'Bumble') in selected
            game.get_by_role('button', name='Twinfin', exact=False).click()
            page.keyboard.press('Escape')
            assert not game.locator('dialog').is_visible()
            # Count calls at launch, independent of shot collisions and lifetime.
            game.evaluate("""() => {
                window.launches = 0
                const original = shoot
                shoot = () => { window.launches++; original() }
            }""")
            game.locator('body > canvas').hover(position={'x': 300, 'y': 200})
            page.mouse.down()
            page.wait_for_timeout(400)
            page.mouse.up()
            assert game.evaluate('window.launches') == 1
            game.locator('body > canvas').click()
            assert game.evaluate('window.launches') == 2
        else:
            page.keyboard.press('ArrowRight')
        page.keyboard.press('p')
        assert game.evaluate('typeof paused === "undefined" ? pause : paused')
        page.keyboard.press('p')
        page.keyboard.press('r')
        page.keyboard.press('Escape')
        page.wait_for_selector('#gallery')
    assert not errors, errors
    page.close()
    print(f'{entry} passed')


if __name__ == '__main__':
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=which('chromium'))
        for entry in ['index.html', 'Sea-Quest.html']:
            verify(browser, entry)
        browser.close()
