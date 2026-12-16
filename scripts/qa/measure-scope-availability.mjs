/** Actual MathExamBuilder + deterministic API fixture, no live DB or writes.
 * Run once to build, then with --capture after the build process has exited.
 * Pass --out <directory> to both commands to write elsewhere.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";

function memoryGate(stage) {
  if (process.platform !== "win32") return;
  const free = Number(
    execFileSync(
      "powershell.exe",
      [
        "-NoProfile",
        "-Command",
        "(Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1MB",
      ],
      { encoding: "utf8" },
    ).trim(),
  );
  assert.ok(
    free >= 3,
    `${stage}: requires 3GB free, found ${free.toFixed(2)}GB`,
  );
  console.log(`${stage}: ${free.toFixed(2)}GB free`);
}
const require = createRequire(import.meta.url);
const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const outOption = process.argv.indexOf("--out");
const out = path.resolve(
  outOption === -1
    ? (process.env.OUT ??
        path.join(
          root,
          "docs/planning/tracks/reports/scope-availability-20261020",
        ))
    : process.argv[outOption + 1],
);
await mkdir(out, { recursive: true });
const captureOnly = process.argv.includes("--capture");
const fixtureKey = createHash("sha256").update(out).digest("hex").slice(0, 16);
const pointer = path.join(os.tmpdir(), `scope-availability-${fixtureKey}.json`);
const temp = captureOnly
  ? JSON.parse(await readFile(pointer, "utf8")).temp
  : await mkdtemp(path.join(os.tmpdir(), "scope-availability-"));
const entry = "virtual:scope-availability";
const fixture = `
import React,{useState} from ${JSON.stringify(require.resolve("react"))};
import {createRoot} from ${JSON.stringify(require.resolve("react-dom/client"))};
import MathExamBuilder from ${JSON.stringify(path.join(root, "src/components/exam-builder/MathExamBuilder.tsx"))};
const grades=['초1','초2','초3','초4','초5','초6','중1','중2','중3','공통수학1','공통수학2','대수','미적분Ⅰ','미적분Ⅱ','확률과 통계'];
const units=Array.from({length:28},(_,i)=>({id:'10000000-0000-4000-8000-'+String(i+1).padStart(12,'0'),grade:'초3',chapter:'평면도형',section:'도형 알아보기 '+String(i+1).padStart(2,'0'),orderIndex:i}));
globalThis.__requests=[];
globalThis.fetch=async(url,init={})=>{
 const text=String(url),body=init.body?JSON.parse(String(init.body)):null;
 const p=body?new URLSearchParams(body):new URL(text,'http://fixture').searchParams;
 globalThis.__requests.push(Object.fromEntries(p));
 if(text.includes('exam-conditions'))return Response.json({data:[],meta:{limit:50}});
 if(text.endsWith('/random'))return Response.json({countUnit:'question',status:'complete',problems:body.allocations.flatMap(({unitId,count})=>{
  const unit=units.find(item=>item.id===unitId);
  return Array.from({length:count},(_,i)=>{
   const id=unitId+'-'+i;
   return {id,unitId,questionId:'fixture:'+id,familyKey:'fixture:'+id,grade:unit.grade,chapter:unit.chapter,section:unit.section,difficulty:'기본',questionType:'short-answer',content:(i+1)+'번. 직선의 개수를 쓰세요.',answer:'2',solution:'그림에서 두 직선을 찾습니다.',source:'manual',eligible:true,figureUrls:[]};
  });
 })});
 if(text.endsWith('/labels'))return Response.json({}, {status:503});
 if(p.get('view')==='curriculum'){
  const grade=p.get('grade');
  const chapter=p.get('chapter');
  const engine=p.get('sourceGroup')==='engine'&&p.get('engineOnly')==='1';
  return Response.json({view:'curriculum',grades:grade?[]:grades,chapters:grade?['평면도형']:[],units:chapter?units:[],...(p.has('availability')?{gradeCounts:Object.fromEntries(grades.map(g=>[g,engine&&g==='초1'?0:20])),chapterCounts:{평면도형:20}}:{})});
 }
 if(p.get('view')==='scope-counts'){
  const ids=p.get('unitIds').split(',');
  return Response.json({view:'scope-counts',version:2,countUnit:'question',queryKey:'h2',unitCounts:Object.fromEntries(ids.map(id=>[id,20])),unitFamilies:Object.fromEntries(ids.map(id=>[id,12]))});
 }
 throw new Error('Unexpected fixture request '+text);
};
const data={problems:[],total:0,page:1,pageSize:12,grades:[],chapters:[],units:[],unitCounts:{},countUnit:'question'};
function App(){const [items,setItems]=useState([]),[title,setTitle]=useState('시험지');return <MathExamBuilder initialData={data} canOutput onQuestionsChange={setItems} editor={{selected:items,title,setTitle,columns:2,answers:false,savedAt:'',setColumns:()=>{},setAnswers:()=>{},save:()=>{},restore:()=>{},download:()=>{},move:()=>{},printMeta:{},navigate:()=>{},toggle:()=>{},reorder:setItems}}/>}
createRoot(document.getElementById('root')).render(<App/>);`;
const htmlPath = path.join(temp, "fixture.html");
if (!captureOnly) {
  memoryGate("Vite");
  const { build } = await import("vite");
  const result = await build({
    configFile: false,
    envDir: false,
    publicDir: false,
    root: temp,
    cacheDir: path.join(temp, "vite-cache"),
    logLevel: "error",
    resolve: {
      alias: [
        { find: "@", replacement: path.join(root, "src") },
        { find: /^react$/, replacement: require.resolve("react") },
        {
          find: /^react\/jsx-runtime$/,
          replacement: require.resolve("react/jsx-runtime"),
        },
      ],
    },
    css: { postcss: { plugins: [] } },
    oxc: { jsx: { runtime: "automatic" } },
    plugins: [
      {
        name: "scope-fixture",
        resolveId(id) {
          if (id === entry) return "\0scope-fixture.jsx";
          if (id === "next/dynamic") return "\0scope-output";
          if (/^(?:@prisma|server-only|node:)/.test(id))
            throw new Error(`Server dependency forbidden: ${id}`);
        },
        load(id) {
          if (id === "\0scope-fixture.jsx") return fixture;
          if (id === "\0scope-output")
            return "export default function dynamic(){return function Output(){return null}}";
        },
      },
    ],
    build: {
      write: false,
      assetsInlineLimit: Number.MAX_SAFE_INTEGER,
      cssCodeSplit: false,
      rollupOptions: { input: entry, output: { format: "iife" } },
    },
  });
  const assets = (Array.isArray(result) ? result : [result]).flatMap(
    (r) => r.output ?? [],
  );
  const js = assets
    .filter((r) => r.type === "chunk")
    .map((r) => r.code)
    .join("\n");
  const css = assets
    .filter((r) => r.type === "asset" && r.fileName.endsWith(".css"))
    .map((r) => String(r.source))
    .join("\n");
  const tokens = (
    await readFile(path.join(root, "src/app/globals.css"), "utf8")
  ).match(/:root\s*\{[^}]*\}/)[0];
  const font = (
    await readFile(path.join(root, "public/fonts/PretendardVariable.woff2"))
  ).toString("base64");
  const html = `<!doctype html><html lang="ko"><meta charset="utf-8"><style>${tokens}
@font-face{font-family:Pretendard;src:url(data:font/woff2;base64,${font});font-weight:100 900}*{box-sizing:border-box}body{margin:0;font:14px/1.5 Pretendard,sans-serif;background:var(--learn-bg);--workspace-sticky-inset:68px}button,input,select{font:inherit}.sidebar{position:fixed;inset:0 auto 0 0;width:240px;padding:24px;background:var(--learn-nav);color:var(--learn-on-nav)}.shellbar{position:fixed;z-index:30;top:0;left:240px;right:0;height:52px;padding:14px 20px;background:var(--learn-surface)}#root{margin-left:240px;padding:84px 20px 20px}
@media(max-width:760px){.sidebar{display:none}.shellbar{left:0}#root{margin-left:0;padding-inline:16px}}
${css}</style><aside class="sidebar">오늘의수학</aside><header class="shellbar">시험지 만들기 · 예시 자료 검증</header><main id="root"></main><script>${js.replace(/<\/script/gi, "<\\/script")}</script></html>`;
  await writeFile(htmlPath, html);
  await writeFile(pointer, JSON.stringify({ temp }));
  console.log(
    "Fixture built. Run this script with --capture after this process exits.",
  );
  process.exit(0);
}
const { chromium } = await import("@playwright/test");
memoryGate("Chromium");
const browser = await chromium.launch({
  executablePath:
    process.platform === "win32"
      ? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
      : undefined,
  headless: true,
  args: [
    "--disable-background-networking",
    "--disable-component-update",
    "--disable-sync",
    "--no-first-run",
  ],
});
try {
  const measurements = [];
  for (const viewport of [
    { width: 1280, height: 900 },
    { width: 1440, height: 900 },
    { width: 1280, height: 720 },
  ]) {
    const page = await browser.newPage({ viewport });
    const size = `${viewport.width}x${viewport.height}`;
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route(/^https?:/, (route) => route.abort());
    await page.goto(pathToFileURL(htmlPath).href);
    await page.evaluate(() => document.fonts.ready);

    const scope = page.getByRole("region", { name: "범위 고르기" });
    const conditions = page.getByRole("region", { name: "구성 조건" });
    const allocation = page.getByRole("region", { name: "출제 구성표" });
    const separator = page.getByRole("separator", { name: "범위 카드 폭" });
    const scopeBody = scope.locator("[data-scope-scroll]");
    const conditionBody = conditions.locator("[data-scope-scroll]");
    const search = scope.getByRole("searchbox", { name: "차시 검색" });
    const firstLesson = scope.getByRole("checkbox", {
      name: /^도형 알아보기 01 /,
    });
    const grade = scope.getByRole("button", { name: "초3", exact: true });
    const familyRule = conditions.getByRole("checkbox", {
      name: "같은 문항류는 1문항만",
    });
    const familyLabel = familyRule.locator("xpath=ancestor::label[1]");
    const fullConditions = conditions.getByRole("button", {
      name: "전체 조건",
    });
    const review = conditions.getByRole("button", { name: "문항 검토로" });

    async function measureCaptions(expected, suffix) {
      const footer = conditions.locator("footer");
      for (const wording of [
        "모자란 범위는 다른 범위에서 채우지 않습니다.",
        expected,
      ])
        await footer.getByText(wording, { exact: true }).waitFor();
      const captions = await footer.locator("small").evaluateAll((notes) =>
        notes.map((note) => {
          const box = note.getBoundingClientRect();
          const card = note.closest("section").getBoundingClientRect();
          return {
            lineHeight: parseFloat(getComputedStyle(note).lineHeight),
            height: box.height,
            visible:
              box.top >= card.top &&
              box.bottom <= Math.min(card.bottom, innerHeight) &&
              note.scrollWidth <= note.clientWidth,
          };
        }),
      );
      assert.equal(captions.length, 2);
      assert.ok(
        captions.every(
          ({ visible, height, lineHeight }) => visible && height >= lineHeight,
        ),
      );
      if (viewport.width === 1280)
        await conditions.screenshot({
          path: path.join(out, `${size}-${suffix}.png`),
        });
      return captions;
    }

    async function measure() {
      return page.evaluate(() => {
        const split = document.querySelector("[data-scope-layout]");
        const [left, divider, right] = split.children;
        const table = split.nextElementSibling;
        const leftBox = left.getBoundingClientRect();
        const rightBox = right.getBoundingClientRect();
        const bodyMetrics = (card) => {
          const body = card.querySelector("[data-scope-scroll]");
          return {
            scrollHeight: body.scrollHeight,
            clientHeight: body.clientHeight,
            overflow: Math.max(0, body.scrollWidth - body.clientWidth),
          };
        };
        return {
          leftHeight: leftBox.height,
          rightHeight: rightBox.height,
          bottomDifference: Math.abs(leftBox.bottom - rightBox.bottom),
          leftWidth: leftBox.width,
          rightWidth: rightBox.width,
          wide: divider.getBoundingClientRect().width > 0,
          tableWidth: table.getBoundingClientRect().width,
          layoutWidth: split.getBoundingClientRect().width,
          pageOverflow: Math.max(
            0,
            document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
          ),
          scope: bodyMetrics(left),
          conditions: bodyMetrics(right),
        };
      });
    }

    await grade.waitFor();
    assert.equal(
      await conditions.getByText("엔진", { exact: true }).isVisible(),
      true,
    );
    assert.equal(
      await conditions.getByRole("button", { name: /^출처 변경/ }).count(),
      0,
    );
    const emptyGrade = scope.getByRole("button", {
      name: "초1 · 출제 가능 문항 없음",
      exact: true,
    });
    assert.equal(await emptyGrade.isDisabled(), true);
    assert.notEqual(
      await emptyGrade.evaluate((el) => getComputedStyle(el).cursor),
      "pointer",
    );
    assert.equal(await familyRule.isChecked(), true);
    await familyRule.uncheck();
    await familyRule.check();

    const before = await measure();
    await page.screenshot({ path: path.join(out, `${size}-before.png`) });
    await grade.click();
    await scope.getByRole("button", { name: "평면도형", exact: true }).click();
    await firstLesson.waitFor();
    await firstLesson.check();
    assert.equal(await scope.getByRole("checkbox").count(), 20);
    assert.equal(
      await scope.getByRole("button", { name: "다음 차시" }).isEnabled(),
      true,
    );
    const after = await measure();
    const heightChange = [
      after.leftHeight - before.leftHeight,
      after.rightHeight - before.rightHeight,
    ];
    assert.deepEqual(heightChange, [0, 0]);
    assert.equal(after.bottomDifference, 0);
    assert.equal(after.pageOverflow, 0);
    assert.equal(after.scope.overflow, 0);
    assert.equal(after.conditions.overflow, 0);
    assert.ok(after.scope.scrollHeight > after.scope.clientHeight);
    assert.equal(after.tableWidth, after.layoutWidth);

    const searchTop = (await search.boundingBox()).y;
    const atFooter = (await review.boundingBox()).y;
    await scopeBody.evaluate((body) => {
      body.scrollTop = 300;
    });
    await conditionBody.evaluate((body) => {
      body.scrollTop = 300;
    });
    const bodyScroll = [
      await scopeBody.evaluate((body) => body.scrollTop),
      await conditionBody.evaluate((body) => body.scrollTop),
    ];
    assert.ok(bodyScroll.every((value) => value > 0));
    const searchShift = (await search.boundingBox()).y - searchTop;
    const footerShift = (await review.boundingBox()).y - atFooter;
    assert.deepEqual([searchShift, footerShift], [0, 0]);
    await conditionBody.evaluate((body) => {
      body.scrollTop = body.scrollHeight;
    });
    await page.screenshot({ path: path.join(out, `${size}-conditions.png`) });
    await scopeBody.evaluate((body) => {
      body.scrollTop = 0;
    });
    await conditionBody.evaluate((body) => {
      body.scrollTop = 0;
    });
    await page.screenshot({ path: path.join(out, `${size}-expanded.png`) });
    const captions = await measureCaptions(
      "고정이 아닌 행은 총 문항에 맞춰 다시 나눕니다.",
      "footer",
    );

    const bar = await separator.boundingBox();
    const x = bar.x + bar.width / 2;
    const y = bar.y + bar.height / 2;
    const savedWidth = () =>
      page.evaluate(() => localStorage.getItem("today-math-exam-scope-width"));
    const widthBeforeDrag = await savedWidth();
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 95, y, { steps: 10 });
    assert.equal(await savedWidth(), widthBeforeDrag);
    await page.mouse.up();
    const dragged = await measure();
    const dragDelta = dragged.leftWidth - after.leftWidth;
    assert.ok(Math.abs(dragDelta - 95) < 10);
    assert.equal(dragged.bottomDifference, 0);
    assert.equal(dragged.pageOverflow, 0);
    assert.equal(dragged.conditions.overflow, 0);
    const dragShare = await separator.getAttribute("aria-valuenow");
    assert.equal(await savedWidth(), dragShare);
    await page.screenshot({ path: path.join(out, `${size}-resized.png`) });

    await review.click();
    await page.getByRole("region", { name: "문항 검토" }).waitFor();
    assert.equal(
      await page
        .getByRole("button", { name: "2 문항 검토" })
        .getAttribute("aria-current"),
      "step",
    );
    await page.getByRole("button", { name: "1 범위 설정" }).click();
    await firstLesson.waitFor();
    assert.equal(await firstLesson.isChecked(), true);
    assert.equal(await separator.getAttribute("aria-valuenow"), dragShare);
    assert.equal(
      await allocation
        .getByRole("spinbutton", { name: "도형 알아보기 01 구성 수" })
        .inputValue(),
      "5",
    );
    const recompositionCaptions = await measureCaptions(
      "다시 구성하면 범위에 남은 문항은 그대로 두고 모자란 자리만 채웁니다.",
      "footer-recompose",
    );
    const returned = await measure();
    await allocation.scrollIntoViewIfNeeded();
    const documentScroll = await page.evaluate(() => window.scrollY);
    const atAllocation = await measure();
    assert.ok(documentScroll > 0);
    assert.equal(atAllocation.leftHeight, returned.leftHeight);
    assert.equal(atAllocation.rightHeight, returned.rightHeight);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: path.join(out, `${size}-allocation.png`),
      fullPage: true,
    });

    const requests = await page.evaluate(() => globalThis.__requests);
    const availability = requests.filter(
      (request) => request.availability === "1",
    );
    assert.ok(availability.length > 0);
    assert.ok(
      availability.every(
        (request) =>
          request.sourceGroup === "engine" && request.engineOnly === "1",
      ),
    );
    assert.deepEqual(errors, []);
    const browserResult = {
      viewport,
      before,
      after,
      heightChange,
      bodyScroll,
      searchShift,
      footerShift,
      captions,
      recompositionCaptions,
      dragged,
      dragDelta,
      dragShare,
      reviewRoundTrip: true,
      documentScroll,
      heightChangeAtAllocation: atAllocation.leftHeight - returned.leftHeight,
      errors,
    };

    if (viewport.width === 1280 && viewport.height === 900) {
      browserResult.stacked = [];
      for (const width of [1100, 390, 320]) {
        await page.setViewportSize({ width, height: 900 });
        const stacked = await measure();
        assert.equal(stacked.pageOverflow, 0);
        assert.equal(stacked.wide, false);
        assert.equal(stacked.leftWidth, stacked.rightWidth);
        assert.ok(
          (await conditions.boundingBox()).y > (await scope.boundingBox()).y,
        );
        if (width <= 390) {
          const touchTargets = await Promise.all([
            familyLabel.boundingBox(),
            fullConditions.boundingBox(),
          ]);
          for (const target of touchTargets) {
            assert.ok(target && target.height >= 44);
            assert.ok(target.x >= 0 && target.x + target.width <= width);
          }
          stacked.touchTargetHeights = touchTargets.map(({ height }) => height);
        }
        browserResult.stacked.push({ width, ...stacked });
        await page.screenshot({
          path: path.join(out, `${width}x900-stacked.png`),
          fullPage: true,
        });
      }
    }

    measurements.push(browserResult);
    await page.close();
  }
  await writeFile(
    path.join(out, "browser-checks.json"),
    JSON.stringify(measurements, null, 2),
  );
  console.log(JSON.stringify(measurements, null, 2));
} finally {
  await browser.close();
}
