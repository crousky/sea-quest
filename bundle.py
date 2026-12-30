"""Build the web entry and standalone edition from game/ with standard Python."""
import argparse
import base64
from pathlib import Path

ROOT = Path(__file__).resolve().parent
GAME = ROOT / 'game'
SCRIPTS = ('engine.js', 'render.js', 'sound.js', 'save.js', 'app.js')
FONTS = (
    'space-grotesk-latin-400-normal.woff2',
    'space-grotesk-latin-700-normal.woff2',
    'russo-one-latin-400-normal.woff2',
)
LICENSES = ('space-grotesk-LICENSE', 'russo-one-LICENSE')


def build():
    web = offline = (GAME / 'index.html').read_text(encoding='utf-8')
    css = (GAME / 'style.css').read_text(encoding='utf-8')
    for font in FONTS:
        data = base64.b64encode((ROOT / 'fonts' / font).read_bytes()).decode('ascii')
        css = css.replace(f'../fonts/{font}', f'data:font/woff2;base64,{data}')
    if '../fonts/' in css:
        raise ValueError('Add new fonts and their licenses to bundle.py')
    licenses = '\n'.join((ROOT / 'fonts' / name).read_text(encoding='utf-8') for name in LICENSES)
    assets = [('<link rel="stylesheet" href="style.css">', 'style.css',
               f'<style>{css}</style>\n<!--{licenses}-->')]
    for script in SCRIPTS:
        source = (GAME / script).read_text(encoding='utf-8')
        if '</script' in source.lower():
            raise ValueError(f'Escape closing script tag in {script} before embedding')
        assets.append((f'<script src="{script}"></script>', script, f'<script>\n{source}</script>'))
    for tag, filename, embedded in assets:
        if web.count(tag) != 1:
            raise ValueError(f'Expected exactly one {tag} in game/index.html')
        web = web.replace(tag, tag.replace(filename, f'game/{filename}'))
        offline = offline.replace(tag, embedded)
    return {'index.html': web, 'Sea-Quest.html': offline}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Check for stale output without writing files')
    args = parser.parse_args()
    stale = []
    for name, html in build().items():
        path = ROOT / name
        if args.check:
            if not path.is_file() or path.read_text(encoding='utf-8') != html:
                stale.append(name)
        else:
            path.write_bytes(html.encode('utf-8'))
    if stale:
        raise SystemExit(f"Rebuild {', '.join(stale)} with python3 bundle.py")


if __name__ == '__main__':
    main()
