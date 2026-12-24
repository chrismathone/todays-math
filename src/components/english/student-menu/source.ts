/** 영어 과제 내기 화면이 아는 «학생의 영어 메뉴» — 운영은 `/api/english/student-menus`, 서버 없는 시연은 메모리 */
import {
  ENGLISH_STUDENT_MENUS_PATH,
  englishMenuOpenResultSchema,
  englishStudentMenusSchema,
  type EnglishStudentMenus,
} from "@/contracts/englishStudentMenus.contract";

export interface StudentMenuSource {
  read(signal?: AbortSignal): Promise<EnglishStudentMenus>;
  /** 닫힌 학생의 영어 메뉴를 연다(한 번에 `ENGLISH_MENU_OPEN_MAX` 명까지) — 이제 열려 있는 학생만 돌아온다 */
  open(studentIds: readonly string[]): Promise<string[]>;
}

async function call(init?: RequestInit): Promise<unknown> {
  const response = await fetch(ENGLISH_STUDENT_MENUS_PATH, {
    cache: "no-store",
    ...init,
  });
  if (!response.ok) throw new Error(`학생 메뉴 ${response.status}`);
  return ((await response.json()) as { data: unknown }).data;
}

export const httpStudentMenus: StudentMenuSource = {
  read: async (signal) =>
    englishStudentMenusSchema.parse(await call({ signal })),
  open: async (studentIds) =>
    englishMenuOpenResultSchema.parse(
      await call({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentIds }),
      }),
    ).opened,
};

/** 시연 — `closed` 의 학생만 닫혀 있다 */
export function localStudentMenus(
  all: readonly string[],
  closed: readonly string[],
  canOpen = true,
): StudentMenuSource {
  const open = new Set(all.filter((id) => !closed.includes(id)));
  return {
    read: async () => ({ open: [...open], canOpen }),
    open: async (studentIds) => {
      for (const id of studentIds) open.add(id);
      return [...studentIds];
    },
  };
}
