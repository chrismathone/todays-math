"""강의 확인 문제에 저장된 그림이 지금 엔진의 출력과 바이트까지 같은가.

그림은 수록 판 지문과 운영 은행의 적재 키에 들어간다. 엔진만 고치고 그림을 두면 강의 교재 시험과 발행 대조가 깨진다.
2026-12-18 모서리 이음 때 엔진 시험만 돌려 여섯 날 동안 몰랐다. 그래서 엔진 시험 묶음에 둔다.

어긋나면 scripts/import/lectureChecks/rebakeFigures.ts 로 다시 굽고 replaceEdition.ts 로 운영 행을 옮긴다.
"""

import json
import subprocess
import sys
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parents[1]
CHECKS = SCRIPTS / "lecture-pilot" / "checks"


def stored_figures():
    for path in sorted(CHECKS.glob("*.json")):
        lecture = json.loads(path.read_text(encoding="utf-8"))
        shared = [m["figure"] for m in lecture["sharedMaterials"] if m.get("figure")]
        own = [f for q in lecture["problems"] for f in q["figures"] + q["answerFigures"]]
        yield from shared + own


def render(spec):
    """extract-checks.mjs 의 renderPrintFigure 와 같은 입구로 그린다."""
    board = spec.get("version") == "board-check-1"
    tool = SCRIPTS / ("lecture-pilot/render-check-figure.py" if board else "figure/render_spec.py")
    done = subprocess.run([sys.executable, "-B", str(tool)], input=json.dumps(spec, ensure_ascii=False),
                          capture_output=True, text=True, encoding="utf-8", timeout=30)
    return json.loads(done.stdout).get("svg")


class LectureCheckFigures(unittest.TestCase):
    def test_stored_figures_match_engine(self):
        figures = list(stored_figures())
        self.assertGreater(len(figures), 30, "강의 그림을 찾지 못했다")
        with ThreadPoolExecutor(max_workers=4) as pool:
            drawn = list(pool.map(render, [f["spec"] for f in figures]))
        stale = [f["id"] for f, svg in zip(figures, drawn) if svg != f["svg"]]
        self.assertEqual(stale, [], "scripts/import/lectureChecks/rebakeFigures.ts 로 다시 굽는다")


if __name__ == "__main__":
    unittest.main()
