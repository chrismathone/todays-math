/**
 * 영어 문항 API — `GET /api/english/items` · `GET|PATCH /api/english/items/{code}`(계약 `englishItem.contract.ts` 의 `englishItemPaths`).
 *
 * 교사만 부른다. 학생 세션은 `requireEnglishSession` 이 401 로 돌려보내고, 학생 API 는 이 모듈을 부르지 않는다(시험이 지킨다).
 * 듣기 문항은 영어듣기 메뉴, 지문 문항은 문제 보관함이나 문제 만들기 메뉴가 있어야 보인다.
 * 연습 세트의 문항은 모든 지점이 같이 쓰므로 서비스 관리자만 고친다.
 */
import "server-only";
import { z, ZodError } from "zod";
import type { WorkspaceMenu } from "@/contracts/accountAccess.contract";
import { dataResponseSchema } from "@/contracts/common.contract";
import {
  englishItemCodeSchema,
  englishItemPageSchema,
  englishItemPatchSchema,
  englishItemQuerySchema,
  englishItemRowSchema,
  type EnglishItemSkill,
} from "@/contracts/englishItem.contract";
import { englishQuestionTypeSchema } from "@/contracts/english.contract";
import { listeningQuestionTypeSchema } from "@/contracts/englishListeningMetadata.contract";
import {
  jsonError,
  jsonOk,
  notFoundError,
  validationError,
} from "@/lib/apiResponse";
import { listeningPracticeEnabled } from "@/lib/listeningPilot";
import type { SessionUser } from "@/lib/session";
import { listeningNationalImportEnabled } from "../listening/nationalImport";
import { practiceDatabase } from "../listening/practice/runtime.server";
import {
  PracticeError,
  PracticeUnavailableError,
} from "../listening/practice/store";
import { readJson, requireEnglishSession } from "../routeSupport";
import {
  loadEnglishItems,
  searchEnglishItems,
  type EnglishItemAccess,
} from "./search";
import { editEnglishItem } from "./store";

export function englishItemSkills(
  menus: readonly WorkspaceMenu[],
): EnglishItemSkill[] {
  return [
    ...(menus.includes("english-library") || menus.includes("english-maker")
      ? (["reading"] as const)
      : []),
    ...(menus.includes("english-listening") ? (["listening"] as const) : []),
  ];
}
const accessOf = (session: SessionUser): EnglishItemAccess => ({
  viewer: session,
  skills: englishItemSkills(session.menus ?? []),
  nationalOpen: listeningNationalImportEnabled(),
  practiceOpen: listeningPracticeEnabled(),
});
const noStore = (response: Response) => {
  response.headers.set("Cache-Control", "private, no-store");
  return response;
};
async function answer(run: () => Promise<Response>): Promise<Response> {
  try {
    return noStore(await run());
  } catch (error) {
    if (error instanceof PracticeUnavailableError)
      return jsonError(
        "INTERNAL_ERROR",
        "영어 문항 목록이 아직 준비되지 않았습니다. DB 적용 후 다시 이용해 주세요.",
        503,
      );
    if (error instanceof PracticeError && error.status === 400)
      return jsonError("VALIDATION_ERROR", error.message, 400);
    throw error;
  }
}
const FORBIDDEN = {
  reading: "지문 문항을 볼 권한이 없습니다.",
  listening: "듣기 문항을 볼 권한이 없습니다.",
} as const;

function readQuery(request: Request): unknown {
  const raw = new URL(request.url).searchParams.get("query");
  try {
    return JSON.parse(raw ?? "");
  } catch {
    return undefined;
  }
}

export async function listEnglishItems(request: Request): Promise<Response> {
  const gate = await requireEnglishSession(request);
  if (gate.response) return gate.response;
  const query = englishItemQuerySchema.safeParse(readQuery(request));
  if (!query.success) return validationError(query.error);
  const access = accessOf(gate.session);
  if (!access.skills.includes(query.data.skill))
    return jsonError("FORBIDDEN", FORBIDDEN[query.data.skill], 403);
  return answer(async () =>
    jsonOk(dataResponseSchema(englishItemPageSchema), {
      data: await searchEnglishItems(practiceDatabase, access, query.data),
    }),
  );
}

type Context = { params: Promise<{ code: string }> };
const itemResponse = dataResponseSchema(englishItemRowSchema);

export async function getEnglishItem(
  request: Request,
  { params }: Context,
): Promise<Response> {
  const gate = await requireEnglishSession(request);
  if (gate.response) return gate.response;
  const code = englishItemCodeSchema.safeParse((await params).code);
  if (!code.success) return validationError(code.error);
  return answer(async () => {
    const [item] = await loadEnglishItems(
      practiceDatabase,
      accessOf(gate.session),
      [code.data],
    );
    return item ? jsonOk(itemResponse, { data: item }) : notFoundError("문항");
  });
}

const typeOf = {
  reading: englishQuestionTypeSchema,
  listening: listeningQuestionTypeSchema,
} as const;

export async function patchEnglishItem(
  request: Request,
  { params }: Context,
): Promise<Response> {
  const gate = await requireEnglishSession(request, { mutation: true });
  if (gate.response) return gate.response;
  const code = englishItemCodeSchema.safeParse((await params).code);
  if (!code.success) return validationError(code.error);
  const patch = englishItemPatchSchema.safeParse(await readJson(request));
  if (!patch.success) return validationError(patch.error);
  const access = accessOf(gate.session);
  return answer(async () => {
    const [item] = await loadEnglishItems(practiceDatabase, access, [
      code.data,
    ]);
    if (!item) return notFoundError("문항");
    if (item.ref.store === "practice_set" && gate.session.isSuperAdmin !== true)
      return jsonError(
        "FORBIDDEN",
        "모든 지점이 같이 쓰는 문항은 서비스 관리자만 고칠 수 있습니다.",
        403,
      );
    if (patch.data.type !== undefined) {
      const type = z
        .object({ type: typeOf[item.skill] })
        .safeParse({ type: patch.data.type });
      if (!type.success) return validationError(type.error as ZodError);
    }
    if (!(await editEnglishItem(practiceDatabase, code.data, patch.data)))
      return notFoundError("문항");
    const [next] = await loadEnglishItems(practiceDatabase, access, [
      code.data,
    ]);
    return next ? jsonOk(itemResponse, { data: next }) : notFoundError("문항");
  });
}
