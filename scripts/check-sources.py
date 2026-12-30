"""Independently reproduce the 19 public GLBs from local source inputs, offline."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from urllib.parse import urlsplit

raw, pack = [Path(arg).resolve() for arg in sys.argv[1:]]
records = json.loads(Path('public/model-sources.json').read_text(encoding='utf8'))


def verify(file, expected):
    if hashlib.sha256(file.read_bytes()).hexdigest() != expected:
        raise SystemExit(f'Unexpected bytes: {file.name}')


if len(records) != 19 or len({row['path'] for row in records}) != 19:
    raise SystemExit('Invalid model inventory')
with tempfile.TemporaryDirectory() as directory:
    work = Path(directory)
    (work / 'scripts').mkdir()
    (work / 'src/data').mkdir(parents=True)
    shutil.copy('scripts/source-hashes.json', work / 'scripts')
    subprocess.run([sys.executable, Path('scripts/bodyparts.py').resolve(), raw, pack], cwd=work, check=True)
    for path in ['src/data/bodyCatalog.json', 'src/data/bodyOverview.json', 'public/body-sources.json']:
        # Git may normalize line endings in source files.
        if (work / path).read_text(encoding='utf8') != Path(path).read_text(encoding='utf8'):
            raise SystemExit(f'Reproduction mismatch: {path}')
    for row in records:
        model = Path(row['path'])
        verify(model, row['sha256'])
        if 'member' in row:
            original = Path('node_modules/open-anatomy-3d/models') / model.name
            verify(original, row['sourceHash'])
            result = original
        elif 'doi' in row:
            original = raw / Path(urlsplit(row['source']).path).name
            verify(original, row['sourceHash'])
            if row['change'] == 'exact-source':
                result = original
            else:
                result = work / model.name
                subprocess.run(['node', pack, '-i', original, '-o', result, '-kn', '-cc', '-vp', '16'], check=True)
        else:
            result = work / model
        verify(result, row['sha256'])
print('All 19 GLBs, detailed catalog, overview and object crosswalk reproduced.')
