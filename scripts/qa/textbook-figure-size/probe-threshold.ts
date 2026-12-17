/** 기준 그림의 대문자 높이가 잉크 문턱에 따라 얼마나 흔들리나 — 기준값의 오차 폭. 읽기만 한다. */
import { measureRasterLabel } from "./rasterLabel";
async function main() {
  const file = process.argv[2]!;
  const mm = Number(process.argv[3]);
  for (const t of [100, 128, 150, 180, 210, 235]) {
    const r = await measureRasterLabel(file, mm, t);
    console.log(
      t,
      r.capPx,
      r.capCount,
      r.chosen.map((c) => `${c.x0},${c.y0}:${c.y1 - c.y0 + 1}`).join(" "),
      "→ cap mm",
      r.capPx && ((r.capPx * mm) / r.widthPx).toFixed(3),
    );
  }
}
main();
