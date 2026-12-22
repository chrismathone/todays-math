import { getAccountAccess } from "@/lib/accountAccess";
import { canUseDevLauncher } from "@/lib/devLauncher/access";
import {
  DEV_PAGES,
  DEV_PAGE_GROUPS,
  devPagesInBuild,
} from "@/lib/devLauncher/registry";
import { isListeningDemoViewer } from "@/lib/listeningDemoViewer";
import DevLauncher from "./DevLauncher";

/**
 * 듣기평가 연습 시연 계정(`LISTENING_DEMO_VIEWER_IDS`)의 목록 — 그 계정이 들어갈 수 있는 두 화면뿐이다
 * (원장님 2026-12-22 «개발화면의 이것도 domdom 에 연결해»). 화면의 문(`devPageVisible` 의 `listeningDemo`)과
 * 같은 사람 · 같은 화면이라 단추가 보이는데 눌러서 못 들어가는 일이 없다.
 */
const LISTENING_DEMO_PAGES = new Set([
  "/dev/listening-practice",
  "/dev/listening-practice-teacher",
]);

/**
 * «개발 화면 바로가기»의 문 — 승인된 최고관리자에게만 단추와 목록을 내린다(원장님 2026-12-11).
 * 듣기평가 연습 시연 계정에는 그 두 화면만 든 목록을 내린다(원장님 2026-12-22).
 *
 * 서버에서 가른다 — 다른 계정 · 로그인 안 한 요청의 응답에는 단추도 `/dev` 주소 목록도 없다.
 * 계정은 `AccountActivity` 와 같은 `getAccountAccess()`(요청마다 한 번 · `cache`)라 더 읽는 것이 없다.
 * 운영에서는 운영 빌드에 든 화면만 세우고 나머지는 수만 알린다(`registry.ts` 의 `prod`).
 */
export default async function DevLauncherGate() {
  const account = await getAccountAccess();
  const production = process.env.NODE_ENV === "production";
  if (canUseDevLauncher(account)) {
    const pages = devPagesInBuild(production);
    return (
      <DevLauncher
        pages={pages}
        groups={DEV_PAGE_GROUPS}
        hiddenCount={DEV_PAGES.length - pages.length}
      />
    );
  }
  if (
    account &&
    account.role !== "reviewer" &&
    isListeningDemoViewer(account.id)
  ) {
    const pages = devPagesInBuild(production).filter((page) =>
      LISTENING_DEMO_PAGES.has(page.path),
    );
    return (
      <DevLauncher pages={pages} groups={DEV_PAGE_GROUPS} hiddenCount={0} />
    );
  }
  return null;
}
