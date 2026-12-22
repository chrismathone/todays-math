"""은행에 실은 짧은 풀이(원장)를 채택 코드가 읽는 표로 옮긴다.
   python3 scripts/qa/brief-solutions/sync-code.py
같은 문항을 다시 담을 때 은행의 글과 같은 글이 나와야 «내용이 달라졌다»로 막히지 않는다."""
import glob
import hashlib
import json

RUBRIC = "\n\n채점 기준 (총 "
table = {}
paths = glob.glob("scripts/import/ledgers/brief-solutions-*.json")
# 실은 글을 고쳐 다시 실은 원장(`fix-…`)은 맨 뒤에 읽는다 — 앞 글을 이어받은 것이면 글만 바꾸고 `from`(엔진 글)은 지킨다.
for path in sorted(paths, key=lambda p: ("-fix-" in p, p)):
    for row in json.load(open(path, encoding="utf-8")):
        source = row["before"].split(RUBRIC)[0]
        entry = {
            "from": hashlib.sha256(source.encode()).hexdigest()[:16],
            "text": row["after"].split(RUBRIC)[0],
        }
        old = table.setdefault(row["externalId"], entry)
        if "-fix-" in path and old["text"] == source:
            old["text"] = entry["text"]
            continue
        if old != entry:
            raise SystemExit(f"원장끼리 다르다: {row['externalId']}")
# 은행의 옛 긴 풀이가 줄이기 전부터 엔진보다 낡아 있던 문항 — 짧은 글이 지금 엔진의 문항에도 맞는지
# 사람이 견준 것만 적는다(2026-12-22 일곱). `from` 을 지금 엔진 글의 지문으로 바꾼다.
for external_id, moved in json.load(
    open("scripts/qa/brief-solutions/engine-moved.json", encoding="utf-8")
).items():
    table[external_id]["from"] = moved["from"]
with open("src/lib/examStudy/briefSolutions.json", "w", encoding="utf-8") as out:
    json.dump(dict(sorted(table.items())), out, ensure_ascii=False, indent=2)
    out.write("\n")
print(len(table))
