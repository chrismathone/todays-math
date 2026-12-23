/**
 * 아직 채택 명부에 없는 차시의 문항을 저장할 행 그대로 만든다. DB를 부르지 않는다.
 *   npx tsx --conditions=react-server scripts/qa/high-items/lesson-rows.ts <출력 폴더> <차시코드…>
 *
 * 명부를 만들 때와 같은 길(생성 → 그림 렌더 → 채택 준비)을 지난다. 차시마다 조판 확인 도구
 * (`high-gap-audit/textbook_sheet.ts`)의 입력 파일 하나와, 그림이 있으면 그림 모음 한 장을 적는다.
 * 그림은 실제 SVG를 망가뜨린 것도 거절되는지 함께 본다.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { highFigureFault } from "@/lib/examStudy/adoptHigh";
import { highItemFamilies } from "@/lib/examStudy/families/high";
import { FORMATS, replay, storedOf, type Format } from "./adoption/manifest";

/** 실제 그림에서 하나씩 지우거나 바꾼 것 */
const broken = (svg: string): string[] =>
  [
    svg.replace(/<path\b[^>]*>/, ""),
    svg.replace(/<circle\b[^>]*>/, ""),
    svg.replace(/<polygon\b[^>]*fill="none"[^>]*>/, ""),
    svg.replace(/<line\b[^>]*>/, ""),
    svg.replace(/ d="M ?([\d.]+)/, (_, x) => ` d="M ${Number(x) + 6}`),
    svg.replace(/ cx="([\d.]+)"/, (_, x) => ` cx="${Number(x) + 6}"`),
    svg.replace(/ y2="([\d.]+)"/, (_, y) => ` y2="${Number(y) + 9}"`),
    svg.replace("</svg>", ""),
    svg.replace("<path", '<path opacity="0"'),
    // 치수선. 점선을 실선으로, 굵게, 끝을 꼭짓점에서 떼고, 수를 옮긴 것
    svg.replace(' stroke-dasharray="0 2.1"', ""),
    svg.replace(
      /(<path\b[^>]*)stroke-width="0\.9"/,
      (_, a) => `${a}stroke-width="1.8"`,
    ),
    svg.replace(
      /( d="M[^"]*Q[^"]*? )([\d.]+)("[^>]*stroke-dasharray)/,
      (_, a, y, z) => `${a}${Number(y) + 9}${z}`,
    ),
    // 이름표의 글자. 곡선이 있는 그림에서도 글자에 닿게 따로 바꾼다.
    svg.replace(/<path data-c[^>]*>/, ""),
    svg.replace(
      /(<path data-c="[^"]+" d="M)(\d+)/,
      (_, a, x) => `${a}${Number(x) + 60}`,
    ),
    svg.replace(
      /(<path data-c=")3(\d)"/,
      (_, a, d) => `${a}3${(+d + 1) % 10}"`,
    ),
    svg.replace(
      /(data-w="[^>]*translate\()([\d.]+)/,
      (_, a, x) => `${a}${Number(x) + 40}`,
    ),
  ].filter((s) => s !== svg);

async function sheet(file: string, svgs: readonly string[]) {
  const [w, h, columns] = [320, 300, 5];
  const cells = await Promise.all(
    svgs.map(async (svg, i) => ({
      input: await sharp(Buffer.from(svg), { density: 96 })
        .resize(w - 10, h - 10, { fit: "inside" })
        .flatten({ background: "#fff" })
        .png()
        .toBuffer(),
      left: (i % columns) * w + 5,
      top: Math.floor(i / columns) * h + 5,
    })),
  );
  await sharp({
    create: {
      width: w * columns,
      height: h * Math.ceil(svgs.length / columns),
      channels: 3,
      background: "#fff",
    },
  })
    .composite(cells)
    .png()
    .toFile(file);
}

async function main() {
  const [out, ...lessons] = process.argv.slice(2);
  if (!out || !lessons.length) throw new Error("출력 폴더와 차시코드를 적는다");
  mkdirSync(out, { recursive: true });
  for (const lesson of lessons) {
    const rows = [];
    let [tried, rejected] = [0, 0];
    for (const format of Object.keys(FORMATS) as Format[]) {
      const mine = highItemFamilies().filter(
        (f) => f.high.lesson === lesson && f.formats[0] === format,
      );
      if (!mine.length) throw new Error(`${lesson} ${format}: 유형이 없다`);
      const size = Math.max(
        ...mine.map((f) =>
          f.paramDomain.kind === "finite" ? f.paramDomain.size : 0,
        ),
      );
      for (let seed = 0; seed < size; seed++) {
        const { items } = await replay(
          mine.map((f) => f.id),
          format,
          seed,
        );
        rows.push(...items.map(storedOf));
      }
      // 저장 직전의 문지기가 망가진 그림을 막는지 유형마다 전수로 본다.
      for (const f of mine.filter((f) => f.representation !== "text"))
        for (let v = 0; v < size; v++) {
          const draft = f.generate(0, v);
          const row = rows.find((r) => r.content === draft.content);
          if (!row?.figureSvg) throw new Error(`${f.id}: 그림이 없는 행`);
          const item = { ...draft, figureSpec: draft.figureSpec ?? null };
          for (const figureSvg of [null, ...broken(row.figureSvg)]) {
            tried++;
            if (highFigureFault({ ...item, figureSvg }, f)) rejected++;
          }
        }
    }
    const ids = new Set(rows.map((r) => r.externalId)).size;
    if (ids !== rows.length) throw new Error(`${lesson}: 같은 번호의 행`);
    writeFileSync(path.join(out, `${lesson}.json`), JSON.stringify({ rows }));
    const svgs = rows.flatMap((r) => (r.figureSvg ? [r.figureSvg] : []));
    if (svgs.length) await sheet(path.join(out, `${lesson}-그림.png`), svgs);
    console.log(
      JSON.stringify({
        lesson,
        rows: rows.length,
        figures: svgs.length,
        tried,
        rejected,
      }),
    );
    if (tried !== rejected) process.exitCode = 1;
  }
}
main().catch((e: unknown) => {
  console.error(e);
  process.exitCode = 1;
});
