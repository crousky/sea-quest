"""Build a self-contained offline edition using only the Python standard library."""
import base64
import json
from pathlib import Path

root = Path(__file__).resolve().parent

def data(path, mime):
    return f'data:{mime};base64,' + base64.b64encode(path.read_bytes()).decode()

# Keep the trial playable offline with the same vehicle art and settings as Bloom.
bloom = (root / 'bloom.html').read_text()
trial_path = root / 'Vehicle-Trials.html'
trial = trial_path.read_text()
for start, end in [('<!-- vehicle settings -->', '<!-- end vehicle settings -->'),
                   ('// Vehicle controls', '// End vehicle controls')]:
    source = bloom[bloom.index(start):bloom.index(end)]
    trial = trial[:trial.index(start)] + source + trial[trial.index(end):]
if trial != trial_path.read_text():
    trial_path.write_text(trial)

css = (root / 'style.css').read_text()
for font in root.glob('fonts/*.woff2'):
    css = css.replace(str(font.relative_to(root)), data(font, 'font/woff2'))
licenses = '\n'.join(path.read_text() for path in sorted(root.glob('fonts/*-LICENSE')))
shots = {path.stem: data(path, 'image/jpeg') for path in sorted(root.glob('shots/*.jpg'))}
games = {name: (root / f'{name}.html').read_text() for name in shots}
script = 'window.shots=' + json.dumps(shots) + ';\n'
script += 'window.games=' + json.dumps(games).replace('<', r'\u003c') + ';\n'
script += (root / 'arcade.js').read_text()
html = (root / 'index.html').read_text()
html = html.replace('<link rel="stylesheet" href="style.css">', f'<style>{css}</style>\n<!--{licenses}-->')
html = html.replace('<script src="arcade.js"></script>', f'<script>{script}</script>')
(root / 'Sea-Quest.html').write_text(html)
