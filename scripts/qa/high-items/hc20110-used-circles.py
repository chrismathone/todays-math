"""HC20110 문항이 쓴 원을 모아 HC20111 `kit.ts` 의 얼린 목록(USED_IN_HC20110)을 다시 뽑는다.

쓰기: python3 -I scripts/qa/high-items/hc20110-used-circles.py <draft-rows 로 뽑은 HC20110.json>
HC20110 이 닫힌 뒤(총괄 HC20111 답 ⑽) 다시 돌려 kit.ts 의 목록을 맞춘다. 해설 · 발문에서 정수 표준형
(x-h)^{2}+(y-k)^{2}=r2 를 읽어 «|h| · |k|(작은 것 먼저) · r²» 열쇠로 모은다. 문자 k 가 든 원은 읽지 않는다.
"""
import json
import re
import sys

rows = json.load(open(sys.argv[1]))["rows"]
pat = re.compile(
    r"(?:\(x([+-]\d+)\)\^\{2\}|x\^\{2\})\+(?:\(y([+-]\d+)\)\^\{2\}|y\^\{2\})=(\d+)"
)
found = set()
tangent = set()
for r in rows:
    text = (r.get("solution") or "") + (r.get("content") or "")
    for m in pat.finditer(text):
        h = -int(m.group(1)) if m.group(1) else 0
        k = -int(m.group(2)) if m.group(2) else 0
        r2 = int(m.group(3))
        u, v = sorted([abs(h), abs(k)])
        found.add((u, v, r2))
        if h * h == r2 or k * k == r2:
            tangent.add((u, v, r2))
print("원", len(found), "· 축에 접하는 원", len(tangent))
print(" ".join(f"{u}|{v}|{w}" for u, v, w in sorted(found)))
