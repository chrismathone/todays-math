"""Run the requested middle unit bundle once under the shared-machine lock."""
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / 'docs/planning/tracks/reports/textbook-engine-t2'
LOCK = Path('/tmp/textbook-t2-vitest.lock')

processes = subprocess.check_output(['ps', '-axo', 'pid=,args='], text=True)
active = [line.strip().split()[0] for line in processes.splitlines()
          if re.match(r'\s*\d+\s+(?:\S*/)?(?:node|vitest)(?:\s|$)', line) and 'vitest' in line]
if active: raise SystemExit('Another Vitest session is active: ' + ', '.join(active))
LOCK.mkdir()  # atomic: never delete another session's lock
try:
    (LOCK / 'owner').write_text('root integration\n')
    tests = sorted(str(p.relative_to(ROOT)) for p in (ROOT / 'src/__tests__/unit').glob('middle*.test.*'))
    tests += ['src/__tests__/unit/bankDecideMiddleLoader.test.ts']
    print('Running', len(tests), 'files with --maxWorkers=3', flush=True)
    with (OUT / 'middle-all.log').open('w') as log:
        result = subprocess.run([str(ROOT / 'node_modules/.bin/vitest'), 'run', *tests, '--maxWorkers=3', '--reporter=default', '--reporter=json', '--outputFile=' + str(OUT / 'middle-all.json')], cwd=ROOT, stdout=log, stderr=subprocess.STDOUT)
    print('\n'.join((OUT / 'middle-all.log').read_text().splitlines()[-35:]))
    raise SystemExit(result.returncode)
finally:
    (LOCK / 'owner').unlink()
    LOCK.rmdir()
