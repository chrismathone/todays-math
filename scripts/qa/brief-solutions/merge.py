"""쓴 글(out)과 검토 판정(check)을 합쳐 «검토 끝»(done)을 만든다.
   python3 scripts/qa/brief-solutions/merge.py <done 이름> <묶음> [<묶음> …]"""
import json
import sys

ROOT = ".qa-artifacts/brief-solutions/"
read = lambda path: json.load(open(ROOT + path, encoding="utf-8"))

done, passed, fixed, held = [], 0, 0, []
for batch in sys.argv[2:]:
    keys = [row["key"] for row in read(f"in/{batch}.json")]
    texts = {row["key"]: row for row in read(f"out/{batch}.json")}
    checks = {row["key"]: row for row in read(f"check/{batch}.json")}
    if not set(keys) == set(texts) == set(checks):
        sys.exit(f"{batch}: 쓴 것과 검토한 것의 열쇠가 다르다")
    for key in keys:
        verdict = checks[key]["verdict"]
        if texts[key].get("problem") or verdict not in ("통과", "고침"):
            held.append((batch, key, texts[key].get("problem") or checks[key].get("why")))
            continue
        text = texts[key]["text"] if verdict == "통과" else checks[key].get("text")
        if not text:
            sys.exit(f"{batch} {key}: 글이 없다")
        passed += verdict == "통과"
        fixed += verdict == "고침"
        done.append({"key": key, "text": text})
json.dump(done, open(f"{ROOT}{sys.argv[1]}.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"통과 {passed} · 고침 {fixed} · 싣지 않음 {len(held)}", *held, sep="\n")
