import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";

async function inspect() {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const root = ".qa-artifacts/reasoning/review";
  mkdirSync(root, { recursive: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 1240, height: 930 },
    });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (entry) => {
      if (entry.type() === "error") errors.push(entry.text());
    });
    await page.goto(process.argv[2]);
    await page.waitForSelector("#items article", { timeout: 8000 });
    await page.evaluate(() => document.fonts.ready);
    await page.locator("#items article .solution summary").first().click();
    await page.screenshot({ path: root + "/desktop.png" });
    await page.setViewportSize({ width: 360, height: 850 });
    let total = 0;
    for (const grade of ["초3", "초4", "초5", "초6", "중1", "중2", "중3"]) {
      await page.getByRole("button", { name: grade, exact: true }).click();
      await page.locator("#toggle").click();
      const tests = await page.evaluate(() => {
        const articles = [...document.querySelectorAll<HTMLElement>("article")];
        const families = articles.map((a) => a.dataset.family);
        if (families.length === 0 || new Set(families).size !== families.length)
          throw Error("유형 중복");
        for (const d of document.querySelectorAll("details.teacher"))
          (d as HTMLDetailsElement).open = true;
        const failures: string[] = [];
        for (const article of articles) {
          if (
            article.querySelector(".proof li,.proof ol") ||
            /[?？]/.test(article.querySelector(".proof")!.textContent!)
          )
            failures.push("문체");
          if (!article.querySelector(".solution[open]"))
            failures.push("해설 열기");
          for (const el of article.querySelectorAll<HTMLElement>(
            ".task,.proof p,.answer,.criterion,.note,figure",
          )) {
            if (el.scrollWidth > el.clientWidth + 3)
              failures.push(
                article.dataset.family +
                  " " +
                  el.className +
                  " " +
                  el.clientWidth +
                  "/" +
                  el.scrollWidth,
              );
          }
        }
        if (document.documentElement.scrollWidth > window.innerWidth + 3)
          failures.push("가로 넘침");
        if (document.querySelector(".katex-error")) failures.push("수식");
        return { failures, families };
      });
      errors.push(...tests.failures);
      total += tests.families.length;
      await page.screenshot({ path: root + "/" + grade + ".png" });
      const start = await page.locator(".task").first().textContent();
      await page.locator(".next").first().click();
      assert.notEqual(await page.locator(".task").first().textContent(), start);
      await page.locator(".prev").first().click();
      assert.equal(await page.locator(".task").first().textContent(), start);
      await page.locator("#reset").click();
      assert.notEqual(await page.locator(".task").first().textContent(), start);
      await page.locator("#lesson").selectOption({ index: 2 });
      const firstScope = await page.locator("#lesson").inputValue();
      assert.ok(firstScope.startsWith("lesson:"));
      const firstUnit = firstScope.split("::")[1];
      const tags = await page.locator(".tag").allTextContents();
      assert.ok(tags.length && tags.every((t) => t.includes(firstUnit)));
      await page.locator("#concept").selectOption({ index: 1 });
      assert.ok((await page.locator("article").count()) > 0);
      await page.locator("#lesson").selectOption("");
      assert.equal(await page.locator("#concept").inputValue(), "");
      for (const tier of ["심화중", "심화상"]) {
        await page.getByRole("button", { name: tier, exact: true }).click();
        const headers = await page
          .locator("article .heading small")
          .allTextContents();
        assert.ok(headers.length > 0 && headers.every((t) => t.includes(tier)));
        const families = () =>
          page
            .locator("article")
            .evaluateAll((els) =>
              els.map((el) => el.getAttribute("data-family")),
            );
        const units = () =>
          page
            .locator("article .tag")
            .evaluateAll(
              (els) => new Set(els.map((el) => el.textContent?.slice(2))).size,
            );
        const available = await families(),
          distinct = await units();
        for (const count of [5, 10]) {
          await page
            .getByRole("button", { name: count + "문항", exact: true })
            .click();
          const first = await families();
          assert.equal(first.length, Math.min(count, available.length));
          assert.equal(new Set(first).size, first.length);
          assert.equal(await units(), Math.min(count, distinct));
          assert.ok(first.every((id) => available.includes(id)));
          if (available.length < count)
            assert.match(
              await page.locator("#info").innerText(),
              /비워 두었습니다/,
            );
          const seen = new Set(first);
          while (seen.size < available.length) {
            const remaining = available.length - seen.size;
            await page.locator("#reroll").click();
            const next = await families();
            assert.equal(next.length, Math.min(count, remaining));
            for (const id of next) {
              assert.ok(id && available.includes(id) && !seen.has(id));
              seen.add(id);
            }
          }
          if (available.length > count) {
            assert.equal(
              await page.locator("#reroll").innerText(),
              "첫 묶음 다시 보기",
            );
            await page.locator("#reroll").click();
            assert.deepEqual(await families(), first);
          }
        }
        await page
          .getByRole("button", { name: "모든 유형", exact: true })
          .click();
      }
      await page.getByRole("button", { name: "전체", exact: true }).click();
      await page.locator("#coverage summary").click();
      await page.locator("#matrix tbody tr").first().waitFor({ timeout: 3000 });
      assert.ok((await page.locator("#matrix tbody tr").count()) > 80);
      await page.locator("#matrix .link").first().click();
      assert.ok((await page.locator("article").count()) > 0);
      await page.locator("#concept").selectOption("");
    }
    await page.locator("#toggle").click();
    await page.emulateMedia({ media: "print" });
    assert.equal(
      await page
        .locator(".proof:visible,.criterion:visible,.answer:visible")
        .count(),
      0,
    );
    await page.pdf({ path: root + "/practice.pdf", preferCSSPageSize: true });
    await page.emulateMedia({ media: "screen" });
    await page.goto(
      process.argv[2].split("#")[0] + "#grade=초5&level=심화상&count=10",
    );
    await page.reload();
    await page.locator("#items article").first().waitFor({ timeout: 8000 });
    assert.equal(await page.locator("#items article").count(), 10);
    assert.equal(
      await page.locator("#limits [aria-pressed=true]").innerText(),
      "10문항",
    );
    const base = process.argv[2].split("#")[0];
    const chapter = "1. 실수와 그 계산";
    await page.goto(
      base + "#" + new URLSearchParams({ grade: "중3", chapter, count: "10" }),
    );
    await page.waitForFunction(
      () =>
        document.querySelector<HTMLSelectElement>("#lesson")?.value ===
        "chapter:1. 실수와 그 계산",
    );
    const units = [
      "제곱근의 뜻과 성질",
      "무리수와 실수",
      "근호를 포함한 식의 계산",
    ];
    const headings = await page.locator(".tag").allTextContents();
    assert.equal(headings.length, 10);
    assert.ok(units.every((u) => headings.some((h) => h.endsWith(u))));
    assert.ok(headings.every((h) => units.some((u) => h.endsWith(u))));
    const lesson = chapter + "::" + units[1];
    await page.goto(
      base +
        "#" +
        new URLSearchParams({ grade: "중3", lesson, concept: "e5-1-2-5-c2" }),
    );
    await page.waitForFunction(
      (s) => document.querySelector<HTMLSelectElement>("#lesson")?.value === s,
      "lesson:" + lesson,
    );
    assert.equal(await page.locator("#concept").inputValue(), "");
    const filtered = await page.locator(".tag").allTextContents();
    assert.ok(filtered.length && filtered.every((h) => h.endsWith(units[1])));
    console.log({ total, errors });
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
void inspect();
