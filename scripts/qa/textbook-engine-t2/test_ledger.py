import copy
import importlib.util
import json
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('ledger', Path(__file__).with_name('build-ledger.py'))
ledger = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ledger)


class LedgerIdentityTest(unittest.TestCase):
    def setUp(self):
        self.groups = [{'id': 'g', 'name': 'group', 'section': 'section', 'count': 2, 'difficulty': 'easy'}]
        self.population = [{'id': str(i), 'problem_code': 'code' + str(i), 'group': 'g', 'record_sha256': 'hash' + str(i), 'source_line': i} for i in [1, 2]]
        self.hashes = {row['id']: row['record_sha256'] for row in self.population}
        self.review = {'groups': [{'groupId': 'g', 'decision': 'extend', 'reason': 'reason', 'typeKeys': ['key'], 'reviewedCodes': ['code1', 'code2']}], 'rows': [{'id': '1', 'problemCode': 'code1', 'groupId': 'g', 'typeKey': 'key', 'reason': 'same mathematical request', 'sampleSeed': 173, 'sampleVariant': 0, 'sourceRecordSha256': 'hash1'}], 'deferred': [{'id': '2', 'problemCode': 'code2', 'groupId': 'g', 'reason': 'needs a different layout'}]}

    def build(self):
        return ledger.assemble(self.groups, self.population, self.hashes, {'review.json': self.review})

    def test_partition_and_provenance(self):
        result = self.build()
        self.assertEqual(json.loads(result['summary.json'])['replacementRows'], 1)
        self.assertEqual(json.loads(result['summary.json'])['deferredRows'], 1)
        self.assertEqual(json.loads(result['replacement-ledger.jsonl'])['recordSha256'], 'hash1')
        self.assertEqual(result, self.build())

    def test_duplicate_cannot_count_as_two(self):
        self.review['deferred'].append(copy.deepcopy(self.review['rows'][0]))
        with self.assertRaisesRegex(ValueError, '중복 판정'): self.build()

    def test_omission_is_not_acceptance(self):
        self.review['deferred'] = []
        with self.assertRaisesRegex(ValueError, '누락 행'): self.build()

    def test_source_change_invalidates_review(self):
        self.hashes['1'] = 'changed'
        with self.assertRaisesRegex(ValueError, '원문 행 지문'): self.build()

    def test_review_change_cannot_reuse_source_hash(self):
        self.review['rows'][0]['sourceRecordSha256'] = 'changed'
        with self.assertRaisesRegex(ValueError, '검토 지문'): self.build()

    def test_unreviewed_row_and_unapproved_key_rejected(self):
        for field, value, error in [('reviewedCodes', ['code2'], '직접 검토'), ('typeKeys', ['other'], '유형 키')]:
            original = self.review['groups'][0][field]
            self.review['groups'][0][field] = value
            with self.assertRaisesRegex(ValueError, error): self.build()
            self.review['groups'][0][field] = original

    def test_code_identity_and_missing_seed_rejected(self):
        self.review['rows'][0]['problemCode'] = 'different'
        with self.assertRaisesRegex(ValueError, '신분 불일치'): self.build()
        self.review['rows'][0]['problemCode'] = 'code1'
        self.review['rows'][0]['sampleVariant'] = -1
        with self.assertRaisesRegex(ValueError, '견본 씨앗'): self.build()


if __name__ == '__main__': unittest.main()
