/**
 * 브라우저 탭 제목 — 제품(오늘 수학 · 오늘 영어)마다.
 *
 * 제품은 주소의 해시(`#english-studio` 등)로 화면 안에서 정해져 서버는 모른다. 그래서 서버 metadata 는 늘 수학 제목이고
 * (`src/app/(main)/page.tsx`), 영어일 때는 브라우저가 바꾼다. 그런데 Next 16 은 metadata 를 화면보다 늦게 흘려보낼 수 있어,
 * 한 번 바꾼 영어 제목을 뒤늦게 온 수학 제목이 덮었다(원장님 2026-12-08 «탭 제목도 오늘 수학으로 바꼈네» — 새로고침 뒤).
 * 영어인 동안은 머리(`<head>`)의 제목이 바뀔 때마다 다시 단다.
 */
export const MATH_WORKSPACE_TITLE = "오늘 수학 · 선생님의 수학 작업실";
export const ENGLISH_WORKSPACE_TITLE = "오늘 영어 · 선생님의 영어 작업실";

/** `title` 을 탭 제목으로 지킨다. 돌려준 함수를 부르면 지키기를 멈추고 수학 제목(서버 metadata 와 같다)으로 돌린다. */
export function holdDocumentTitle(title: string): () => void {
  const apply = () => {
    if (document.title !== title) document.title = title;
  };
  apply();
  const observer = new MutationObserver(apply);
  observer.observe(document.head, {
    subtree: true,
    childList: true,
    characterData: true,
  });
  return () => {
    observer.disconnect();
    document.title = MATH_WORKSPACE_TITLE;
  };
}
