/** 격리 발행 시험의 실제 인쇄 파일과 확정 시안을 같은 화면에 놓는다. 외부 주소는 열지 않는다. */
import { execFileSync } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import puppeteer from "puppeteer-core";

const source = ".qa-artifacts/lecture-checks";
const target = "docs/design/mockups/lecture-checks-proof-20261213";
const samples = [
  ["중1-좌표", "순서쌍과 좌표평면 · 그래프의 이해", 4, 6, 3],
  ["중1-도수분포표", "도수분포표 · 공통 표와 계속 머리", 2, 3, 3],
  ["중2-닮음", "삼각형의 닮음 조건 · 함께 놓인 두 번호 묶음", 2, 1, 3],
  ["중2-수직선", "일차부등식의 풀이 · 수직선", 4, 1, 3],
  ["중3-통계", "대푯값과 산포도 · 산점도와 상관관계", 5, 3, 4],
];
const sides = ["학생용", "교사용", "별책"];
const image = (bytes) =>
  '<img alt="" src="data:image/png;base64,' +
  Buffer.from(bytes).toString("base64") +
  '">';
function printed(book, side, page) {
  const file = join(source, book + "-" + side + ".pdf");
  return image(
    execFileSync(
      "pdftoppm",
      [
        "-scale-to",
        "1360",
        "-png",
        "-f",
        String(page),
        "-l",
        String(page),
        "-singlefile",
        file,
      ],
      { maxBuffer: 8 * 1024 * 1024 },
    ),
  );
}

const browser = await puppeteer.launch({
  executablePath:
    process.env.PDF_CHROMIUM_EXECUTABLE ??
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
  pipe: true,
  defaultViewport: { width: 1280, height: 1200, deviceScaleFactor: 2 },
});
try {
  const page = await browser.newPage();
  await page.setRequestInterception(true);
  page.on("request", (request) =>
    request.url().startsWith("data:") ? request.continue() : request.abort(),
  );
  await page.setContent(
    await readFile(
      "docs/design/mockups/lecture-checks-hifi-20261213.html",
      "utf8",
    ),
  );
  await page.evaluate(() => document.fonts.ready.then(() => true));
  const originals = [];
  const shared = [];
  for (const el of await page.$$("#h1 .editions .paper"))
    originals.push(image(await el.screenshot()));
  for (const el of await page.$$("#h1 .shared-case .sample-page"))
    shared.push(image(await el.screenshot()));
  if (originals.length !== 3 || shared.length !== 2)
    throw new Error("확정 시안의 지면 수가 달라졌습니다.");
  await mkdir(target, { recursive: true });
  for (const [book, chapter, first, companion, solution] of samples) {
    const rows = sides.map((side, i) => {
      const sample =
        book === "중1-도수분포표" && i !== 2 ? shared.join("") : originals[i];
      const main = i === 2 ? solution : first;
      const auxiliary = i === 2 ? 2 : companion;
      const label =
        i === 2
          ? "권두 빠른 정답표"
          : auxiliary === 1
            ? "표지"
            : side + " " + auxiliary + "쪽";
      return (
        "<section><h2>" +
        (i === 2 ? "정답과 해설" : side) +
        '</h2><div class="grid">' +
        "<figure><figcaption>확정 시안 · 청록 머리 띠</figcaption>" +
        sample +
        "</figure>" +
        "<figure><figcaption>인쇄본 · " +
        side +
        " " +
        main +
        "쪽</figcaption>" +
        printed(book, side, main) +
        "</figure>" +
        "<figure><figcaption>인쇄본 · " +
        label +
        "</figcaption>" +
        printed(book, side, auxiliary) +
        "</figure></div></section>"
      );
    });
    await page.setContent(`<!doctype html><html lang="ko"><meta charset="utf-8"><style>
      *{box-sizing:border-box}body{margin:0;padding:32px 38px 40px;background:#f2f6f4;color:#073f3b;font-family:"Apple SD Gothic Neo",sans-serif}
      header{display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #086c61;padding-bottom:15px}
      h1{margin:0;font-size:26px}p{margin:0;font-size:14px;color:#50665e}
      h2{font-size:19px;margin:24px 0 10px}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:17px}
      figure{margin:0;background:white;border:1px solid #cedbd6}figcaption{background:#073f3b;color:#fff;font-weight:600;font-size:14px;padding:7px 14px}
      figure:first-child figcaption{background:#dee9e4;color:#073f3b}img{display:block;width:100%;height:auto}img+img{margin-top:6px}
    </style><header><h1>${book.slice(0, 2)} · ${chapter}</h1><p>격리 검수용 · 실제 강의가 열리지 않습니다.</p></header>${rows.join("")}</html>`);
    await page.evaluate(() =>
      Promise.all([...document.images].map((img) => img.decode())),
    );
    await page.screenshot({
      path: join(target, book + ".jpg"),
      type: "jpeg",
      quality: 93,
      fullPage: true,
    });
  }
} finally {
  await browser.close();
}
