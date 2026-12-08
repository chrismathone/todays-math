/**
 * «문제 추출» 쪽 고르기의 선택지 — 원장님 2026-12-08 «우측 쪽수 이동에서 그냥 3/8 이렇게 표현해도 될거같은데?
 * 어차피 파일 이름이 있어».
 *
 * 닫힌 칸(고른 줄)에 보이는 글은 늘 **새 쪽 번호 하나**(«3» — 옆 «/ 8» 과 함께 «3 / 8» 로 읽힌다)다.
 * 전에는 «새 3쪽 · 경명여고1-1기말.pdf 원본 3쪽» 이 닫힌 칸에도 그대로 떠서 칸이 길었다.
 *
 * - 원본 파일이 **하나**면 선택지는 번호뿐이다. 어느 원본 쪽인지는 마우스를 올리면 보이는 `title` 에 둔다
 *   (쪽을 빼거나 순서를 바꾸면 새 번호와 원본 쪽이 어긋난다).
 * - 원본 파일이 **둘 이상**이면 펼친 목록에서만 구별한다 — 연달아 같은 파일인 쪽을 한 묶음(optgroup)으로 묶고
 *   묶음 머리에 «파일 이름 · 원본 1~3쪽» 을 적는다. 선택지 글은 그대로 번호라 닫힌 칸은 짧게 남는다
 *   (`<option>` 의 글은 닫힌 칸과 목록에 똑같이 쓰여, 글로는 둘을 가를 수 없다).
 */

export interface StudioPageChoice {
  /** `livePages` 안의 차례 — 고르기의 값이다. */
  index: number;
  /** 보이는 글 — 새 쪽 번호(1 부터). */
  text: string;
  /** 마우스를 올리면 보이는 «파일 이름 원본 N쪽». */
  title: string;
}

export interface StudioPageChoiceRun {
  /** 묶음 머리. 파일이 하나면 `null`(묶지 않는다). */
  label: string | null;
  items: StudioPageChoice[];
}

/** 원본 쪽 번호들을 «1~3» · «1 · 5~6» 처럼 적는다 — 오름차순으로 이어진 만큼만 «~» 로 줄인다. */
function pageRanges(pages: number[]): string {
  const ranges: string[] = [];
  for (let start = 0; start < pages.length;) {
    let end = start;
    while (end + 1 < pages.length && pages[end + 1] === pages[end] + 1)
      end += 1;
    ranges.push(
      end > start ? `${pages[start]}~${pages[end]}` : String(pages[start]),
    );
    start = end + 1;
  }
  return ranges.join(" · ");
}

export function studioPageChoices(
  pages: readonly { sourceId: string; page: number }[],
  sourceNames: Readonly<Record<string, string>>,
): StudioPageChoiceRun[] {
  if (!pages.length) return [];
  const choice = (
    page: { sourceId: string; page: number },
    index: number,
  ): StudioPageChoice => ({
    index,
    text: String(index + 1),
    title: `${sourceNames[page.sourceId] ?? ""} 원본 ${page.page}쪽`.trim(),
  });
  if (new Set(pages.map((page) => page.sourceId)).size < 2)
    return [{ label: null, items: pages.map(choice) }];

  const runs: StudioPageChoiceRun[] = [];
  /** 지금 묶고 있는 묶음 — 파일이 바뀌는 쪽에서 닫고 새로 연다. */
  let open: {
    sourceId: string;
    originals: number[];
    run: StudioPageChoiceRun;
  } | null = null;
  const close = () => {
    if (!open) return;
    const name = sourceNames[open.sourceId];
    open.run.label = `${name ? `${name} · ` : ""}원본 ${pageRanges(open.originals)}쪽`;
  };
  for (const [index, page] of pages.entries()) {
    if (!open || open.sourceId !== page.sourceId) {
      close();
      open = {
        sourceId: page.sourceId,
        originals: [],
        run: { label: null, items: [] },
      };
      runs.push(open.run);
    }
    open.originals.push(page.page);
    open.run.items.push(choice(page, index));
  }
  close();
  return runs;
}
