import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import learn from "@/components/learn/learn.module.css";
import StudentMathExplorers from "@/components/math-explorers/StudentMathExplorers";
import { devPageVisible } from "@/lib/devPageAccess";
import { kstDateOf } from "@/lib/kstDate";
import { createExplorerState, explorerView } from "@/lib/math-explorers/engine";

/**
 * 수학 탐험 · 도감 — 학생 화면에서 걷은 탐험을 여기서 본다(원장님 2026-12-23 «지금 탐험/도감은 개발 화면으로 이동하고
 * 연결시키지마»). 학생 화면에서는 여기로 오는 길이 없다. 학생 계정 없이 시연 상태(`preview` · 지어낸 탐험 상태 — «수학 탐험 안
 * 개념 복습» 개발 화면과 같은 꼴)로 선다 — 학생 기록을 읽지도 쓰지도 않는다.
 * 탐험 코드 · 학생 기록은 그대로 남아 있다(지우지 않았다).
 *
 * 운영 빌드에 든다 — 운영에서는 로그인한 원장에게만 열린다(`/dev` 관문 + 아래 화면 가드).
 */
export default async function MathExplorersDevPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  await connection();
  if (!(await devPageVisible({ directorOnly: true }))) notFound();
  const { view } = await searchParams;
  const collection = view === "collection";
  const today = kstDateOf(new Date());
  const state = {
    ...explorerView(createExplorerState("explorer-preview", 3), today),
    student: {
      id: "explorer-preview",
      name: "미리 보기 학생",
      className: "미리 보기",
    },
    revision: 0,
    feedback: null,
    today,
  };
  return (
    <div className={learn.page}>
      <nav
        aria-label="탐험 · 도감 바꾸기"
        style={{ display: "flex", gap: 12, padding: "12px 16px" }}
      >
        <Link
          href="/dev/math-explorers"
          aria-current={collection ? undefined : "page"}
        >
          탐험
        </Link>
        <Link
          href="/dev/math-explorers?view=collection"
          aria-current={collection ? "page" : undefined}
        >
          도감
        </Link>
        <span>시연 화면 · 학생 기록을 읽거나 쓰지 않습니다</span>
      </nav>
      <StudentMathExplorers
        key={collection ? "collection" : "home"}
        initialView={collection ? "collection" : undefined}
        initialState={state}
        journeyTheme="classic"
        preview
      />
    </div>
  );
}
