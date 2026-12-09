"""성적표 v2 한마디의 기호 글꼴 부분 집합과 글리프 범위 표를 만든다.

    python -m venv .venv && .venv/bin/pip install fonttools brotli
    npx tsx scripts/fonts/report-symbols/dump-policy.ts /tmp/policy.txt
    .venv/bin/python scripts/fonts/report-symbols/build.py <원본 글꼴 폴더> /tmp/policy.txt

원본 글꼴 폴더에는 OFL 글꼴 넷을 둔다:
- Noto 의 unhinted TTF 셋(github.com/notofonts/notofonts.github.io 의 fonts/<이름>/unhinted/ttf/):
  NotoSansSymbols2-Regular.ttf · NotoSansSymbols-Regular.ttf · NotoSansMath-Regular.ttf
- NotoSansKR-VF.ttf — github.com/google/fonts 의 ofl/notosanskr/NotoSansKR[wght].ttf 를 이 이름으로

글자 규칙(policy)이 받는 글자 가운데 Pretendard 에 없는 것을 Noto Sans KR(동그라미 · 괄호 글자만) → Symbols 2 → Symbols → Math
차례로 골라 한 글꼴로 합친다.
- public/fonts/ReportSymbols-subset.woff2 (family «Report Symbols»)
- src/lib/examReport/v2NoteGlyphs.data.ts (Pretendard · 기호 글꼴의 받는 글자 범위 · 1.5em 보다 넓은 글자)
"""
import math
import os
import sys

from fontTools import subset
from fontTools.merge import Merger
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.."))
# 동그라미 · 괄호 글자(㉠ ① ⑴ ㈀ ⒜ ❶ — 원장님들이 한마디에 흔히 쓴다, 2026-12-09)는 한글 글꼴 모양으로 맞추려고
# Noto Sans KR 을 먼저 고른다 — 이 범위만. 한자를 두른 것(㈠ ㊀ …)은 넣지 않는다.
ENCLOSED = [
    (0x2460, 0x24FF),  # Enclosed Alphanumerics
    (0x2776, 0x2793),  # Dingbat 동그라미 숫자
    (0x3200, 0x321E),  # 괄호 한글
    (0x3248, 0x324F),  # 검은 네모 안 동그라미 숫자
    (0x3251, 0x325F),  # 동그라미 숫자 21 ~ 35
    (0x3260, 0x327F),  # 동그라미 한글
    (0x32B1, 0x32BF),  # 동그라미 숫자 36 ~ 50
]


def enclosed(c):
    return any(a <= c <= b for a, b in ENCLOSED)


# (파일 이름, 고를 글자의 조건) — 차례대로 고른다. 가변 글꼴은 굵기 400 으로 굳혀서 쓴다.
SOURCES = [
    ("NotoSansKR-VF", enclosed),
    ("NotoSansSymbols2-Regular", None),
    ("NotoSansSymbols-Regular", None),
    ("NotoSansMath-Regular", None),
]


def ranges(codes):
    out = []
    for c in sorted(codes):
        if out and out[-1][1] == c - 1:
            out[-1][1] = c
        else:
            out.append([c, c])
    return ",".join(f"{a:x}" if a == b else f"{a:x}-{b:x}" for a, b in out)


def main(src_dir, policy_path):
    policy = {int(x, 16) for x in open(policy_path).read().split()}
    pre = set(TTFont(os.path.join(ROOT, "public/fonts/PretendardVariable.woff2")).getBestCmap())
    taken = set(pre)
    parts, wide = [], {}
    tmp = os.path.join(os.path.dirname(os.path.abspath(policy_path)), "report-symbols-parts")
    os.makedirs(tmp, exist_ok=True)
    for name, only in SOURCES:
        path = os.path.join(src_dir, f"{name}.ttf")
        font = TTFont(path)
        if "fvar" in font:
            font = instancer.instantiateVariableFont(font, {"wght": 400})
            path = os.path.join(tmp, f"{name}-400.ttf")
            font.save(path)
        cmap, upm = font.getBestCmap(), font["head"].unitsPerEm
        mine = sorted(
            c for c in policy if c in cmap and c not in taken and (only is None or only(c))
        )
        taken |= set(mine)
        for c in mine:
            em = font["hmtx"][cmap[c]][0] / upm
            if em > 1.5:
                wide[c] = math.ceil(em * 100) / 100 + 0.05
        opt = subset.Options()
        opt.layout_features = []
        opt.name_IDs = ["*"]
        opt.notdef_outline = True
        opt.hinting = False
        opt.drop_tables += ["MATH", "GSUB", "GPOS", "GDEF", "vhea", "vmtx", "STAT", "HVAR", "MVAR"]
        part = TTFont(path)
        sub = subset.Subsetter(opt)
        sub.populate(unicodes=mine)
        sub.subset(part)
        out = os.path.join(tmp, f"{name}.ttf")
        part.save(out)
        parts.append(out)
        print(f"{name}: {len(mine)}자")
    merged = Merger().merge(parts)
    for rec in merged["name"].names:
        if rec.nameID in (1, 4, 16):
            rec.string = "Report Symbols"
        elif rec.nameID == 6:
            rec.string = "ReportSymbols-Regular"
    merged.flavor = "woff2"
    font_out = os.path.join(ROOT, "public/fonts/ReportSymbols-subset.woff2")
    merged.save(font_out)
    sym = set(TTFont(font_out).getBestCmap()) & policy
    data = os.path.join(ROOT, "src/lib/examReport/v2NoteGlyphs.data.ts")
    with open(data, "w") as f:
        f.write("// 만든 것: scripts/fonts/report-symbols/build.py — 손으로 고치지 않는다(v2NoteGlyphs.test.ts 가 글꼴 cmap 과 대조한다).\n")
        f.write("/** Pretendard 에 글리프가 있고 글자 규칙이 받는 글자(16진 범위). */\n")
        f.write(f'export const PRETENDARD_RANGES =\n  "{ranges(pre & policy)}";\n')
        f.write("/** 기호 부분 집합(Report Symbols)이 찍는 글자 — Pretendard 에 없는 것만. */\n")
        f.write(f'export const SYMBOL_RANGES =\n  "{ranges(sym - pre)}";\n')
        f.write("/** 기호 글꼴에서 1.5em 보다 넓은 글자의 폭(em). */\n")
        f.write("export const SYMBOL_WIDE: Record<string, number> = {\n")
        for c in sorted(wide):
            f.write(f'  "{c:x}": {round(wide[c], 2)},\n')
        f.write("};\n")
    print(f"{font_out}: {os.path.getsize(font_out)}바이트 · 기호 {len(sym - pre)}자 · Pretendard {len(pre & policy)}자")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
