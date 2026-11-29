"""Assemble explicit T2 reviews only. No source inference, database or network.

Hashes pin both the input dump and individual census rows. A missing review is
an error, never an implicit acceptance. --check verifies byte-exact reproduction.
"""
import argparse
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
EVIDENCE = ROOT / 'docs/planning/tracks/reports/textbook-engine-t2'
CENSUS = ROOT / 'docs/planning/tracks/reports/textbook-engine-census'
INPUT = Path('/Volumes/새 볼륨/today-backups/textbook-mid-rows.jsonl')
SOURCE_SHA = 'eb798a7e18b844b1fe4a2147ac0c3dc10cd8c1b00eb5f72a68432e7107496258'
REVIEWS = ['linear-review.json', 'expression-review.json', 'equation-review.json']

def sha(value): return hashlib.sha256(value).hexdigest()
def load(file): return json.loads(file.read_text())
def encode(value): return json.dumps(value, ensure_ascii=False, indent=2) + '\n'
def jsonl(rows): return ''.join(json.dumps(row, ensure_ascii=False, separators=(',', ':')) + '\n' for row in rows)

def assemble(groups, population, source_hashes, reviews):
    group_ids = {g['id'] for g in groups}
    by_id = {r['id']: r for r in population if r['group'] in group_ids}
    accepted, deferred, reviewed_groups = {}, {}, {}
    for file, review in reviews.items():
        for group in review['groups']:
            if group['groupId'] not in group_ids: raise ValueError('T2 밖 묶음')
            if group['groupId'] in reviewed_groups: raise ValueError('중복 묶음 검토')
            reviewed_groups[group['groupId']] = (group, file)
        for target, field in [(accepted, 'rows'), (deferred, 'deferred')]:
            for row in review[field]:
                source = by_id.get(row['id'])
                if not source or source['problem_code'] != row['problemCode'] or source['group'] != row['groupId']:
                    raise ValueError('원문과 검토 신분 불일치')
                if row['id'] in accepted or row['id'] in deferred: raise ValueError('중복 판정')
                if source_hashes[row['id']] != source['record_sha256']: raise ValueError('원문 행 지문 불일치')
                group = reviewed_groups[row['groupId']][0]
                if row['problemCode'] not in group['reviewedCodes']: raise ValueError('직접 검토 목록에 없는 행')
                if not row['reason'].strip(): raise ValueError('근거 없는 판정')
                if field == 'rows':
                    if row['typeKey'] not in group['typeKeys']: raise ValueError('묶음에 없는 유형 키')
                    if row['sourceRecordSha256'] != source['record_sha256']: raise ValueError('검토 지문 불일치')
                    if not isinstance(row['sampleSeed'], int) or not isinstance(row['sampleVariant'], int) or row['sampleVariant'] < 0:
                        raise ValueError('재현할 수 없는 견본 씨앗')
                target[row['id']] = {**row, 'recordSha256': source['record_sha256'], 'reviewFile': file}
    if set(reviewed_groups) != group_ids: raise ValueError('묶음 결정 누락')
    decisions = []
    for group in sorted(groups, key=lambda g: (-g['count'], g['id'])):
        members = [r for r in by_id.values() if r['group'] == group['id']]
        review, file = reviewed_groups[group['id']]
        if set(review['reviewedCodes']) != {r['problem_code'] for r in members}: raise ValueError('묶음 재독 행 수 불일치')
        n = sum(r['id'] in accepted for r in members)
        d = sum(r['id'] in deferred for r in members)
        if n + d != len(members): raise ValueError('검토한 묶음 안의 누락 행')
        if len(members) != group['count']: raise ValueError('모집단 묶음 크기 불일치')
        decisions.append({'groupId': group['id'], 'name': group['name'], 'section': group['section'], 'sourceRows': len(members), 'acceptedRows': n, 'deferredRows': d, 'decision': review['decision'], 'reason': review['reason'], 'typeKeys': review['typeKeys'], 'reviewFile': file, 'censusDifficulty': group['difficulty']})
    order = {r['id']: r['source_line'] for r in by_id.values()}
    accepted = sorted(accepted.values(), key=lambda r: order[r['id']])
    deferred = sorted(deferred.values(), key=lambda r: order[r['id']])
    summary = {'sourceSha256': SOURCE_SHA, 'groups': len(decisions), 'candidateRows': len(by_id), 'replacementRows': len(accepted), 'deferredRows': len(deferred), 'reviewedGroups': len(reviewed_groups), 'implementedOrReusedGroups': sum(g['acceptedRows'] > 0 for g in decisions), 'typeKeys': sorted({r['typeKey'] for r in accepted}), 'dbWrites': 0, 'paidApiCalls': 0, 'deploymentOrPush': False}
    return {'replacement-ledger.jsonl': jsonl(accepted), 'deferred.jsonl': jsonl(deferred), 'decisions.json': encode(decisions), 'summary.json': encode(summary)}

def build():
    raw = INPUT.read_bytes()
    if sha(raw) != SOURCE_SHA: raise ValueError('원문 지문이 동결 입력과 다릅니다')
    original = {json.loads(line)['id']: sha(line) for line in raw.splitlines()}
    groups = [g for g in load(CENSUS / 'groups.json') if g['grade'] == '중1' and g['category'] == 'B' and any(word in g['section'] for word in ['일차식', '문자', '방정식', '등식'])]
    if len(groups) != 43 or sum(g['count'] for g in groups) != 500: raise ValueError('T2 모집단 변경')
    population = [json.loads(line) for line in (CENSUS / 'rows.jsonl').read_text().splitlines() if line]
    return assemble(groups, population, original, {file: load(EVIDENCE / file) for file in REVIEWS})

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    for name, text in build().items():
        if args.check:
            if (EVIDENCE / name).read_text() != text: raise ValueError('산출물 재현 불일치: ' + name)
        else: (EVIDENCE / name).write_text(text)
    print((EVIDENCE / 'summary.json').read_text())
