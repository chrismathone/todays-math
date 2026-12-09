/**
 * 제품 탭 제목(원장님 2026-12-08 «탭 제목도 오늘 수학으로 바꼈네») — 영어로 바꾼 뒤에 Next 가 페이지 metadata(수학 제목)를
 * 늦게 흘려보내도 영어 제목이 남는다.
 */
import { afterEach, describe, expect, it } from "vitest";
import {
  ENGLISH_WORKSPACE_TITLE,
  MATH_WORKSPACE_TITLE,
  holdDocumentTitle,
} from "@/components/unified/workspaceTitle";

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

afterEach(() => {
  document.head.innerHTML = "";
});

describe("holdDocumentTitle", () => {
  it("뒤늦게 들어온 수학 제목을 영어 제목으로 되돌리고, 놓으면 수학 제목으로 돌아간다", async () => {
    document.title = MATH_WORKSPACE_TITLE;
    const release = holdDocumentTitle(ENGLISH_WORKSPACE_TITLE);
    expect(document.title).toBe(ENGLISH_WORKSPACE_TITLE);

    // 흘려보낸 metadata — 제목 글자가 다시 쓰인다
    document.querySelector("title")!.textContent = MATH_WORKSPACE_TITLE;
    await flush();
    expect(document.title).toBe(ENGLISH_WORKSPACE_TITLE);

    // 새 <title> 이 머리 맨 앞에 들어온다
    const late = document.createElement("title");
    late.textContent = MATH_WORKSPACE_TITLE;
    document.head.prepend(late);
    await flush();
    expect(document.title).toBe(ENGLISH_WORKSPACE_TITLE);

    release();
    expect(document.title).toBe(MATH_WORKSPACE_TITLE);
    // 놓은 뒤에는 지키지 않는다
    document.title = "다른 제목";
    await flush();
    expect(document.title).toBe("다른 제목");
  });
});
