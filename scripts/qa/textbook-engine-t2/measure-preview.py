"""Measure generated previews sequentially in one already-created Orca tab.

Serve the external preview directory on localhost, create one Orca tab, then pass
its browserPageId. No additional browsers, app build, DB or network API is used.
"""
import argparse
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[3]
EVIDENCE = ROOT / 'docs/planning/tracks/reports/textbook-engine-t2'

def command(*args):
    process = subprocess.run(['orca', *args, '--json'], cwd=ROOT, text=True, capture_output=True, timeout=60)
    if process.returncode:
        raise RuntimeError(process.stderr or process.stdout)
    value = json.loads(process.stdout)
    if not value.get('ok', False): raise RuntimeError(process.stdout)
    return value

def measurement(value):
    if isinstance(value, dict):
        if {'items', 'katexErrors', 'overflows', 'bodyFontLoaded', 'viewportWidth'} <= value.keys(): return value
        for item in value.values():
            found = measurement(item)
            if found is not None: return found
    elif isinstance(value, str):
        try: return measurement(json.loads(value))
        except (ValueError, RecursionError): pass
    return None

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--page', required=True)
    parser.add_argument('--base-url', default='http://127.0.0.1:43912')
    args = parser.parse_args()
    generated = json.loads((EVIDENCE / 'preview-generation.json').read_text())
    expression = Path(__file__).with_suffix('.js').read_text()
    results = []
    for row in generated['results']:
        command('goto', '--page', args.page, '--url', args.base_url.rstrip('/') + '/' + row['file'])
        measurements = []
        for width in [800, 390]:
            command('viewport', '--page', args.page, '--width', str(width), '--height', '1000', '--scale', '1')
            raw = command('eval', '--page', args.page, '--expression', expression)
            found = measurement(raw)
            if found is None: raise RuntimeError('No DOM measurement in Orca response: ' + json.dumps(raw))
            if found['viewportWidth'] != width or found['items'] != 3:
                raise RuntimeError('Wrong viewport or missing samples: ' + json.dumps(found))
            measurements.append({'width': width, **found})
        results.append({**row, 'measurements': measurements})
        print(row['key'], sum(len(m['overflows']) for m in measurements), flush=True)
    summary = {
        **generated['summary'],
        'viewportWidths': [800, 390],
        'browser': 'Orca single pinned page',
        'renderKatexErrors': sum(m['katexErrors'] for row in results for m in row['measurements']),
        'horizontalOverflows': sum(len(m['overflows']) for row in results for m in row['measurements']),
        'fontErrors': sum(not m['bodyFontLoaded'] or bool(m['fontsFailed']) for row in results for m in row['measurements']),
    }
    (EVIDENCE / 'preview.json').write_text(json.dumps({'summary': summary, 'results': results}, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps(summary, ensure_ascii=False))
    if any(summary[k] for k in ['strictKatexErrors', 'figureErrors', 'renderKatexErrors', 'horizontalOverflows', 'fontErrors']):
        raise SystemExit(1)

if __name__ == '__main__': main()
