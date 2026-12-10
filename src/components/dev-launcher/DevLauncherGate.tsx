import { getAccountAccess } from "@/lib/accountAccess";
import { canUseDevLauncher } from "@/lib/devLauncher/access";
import {
  DEV_PAGES,
  DEV_PAGE_GROUPS,
  devPagesInBuild,
} from "@/lib/devLauncher/registry";
import DevLauncher from "./DevLauncher";

/**
 * «개발 화면 바로가기»의 문 — 승인된 최고관리자에게만 단추와 목록을 내린다(원장님 2026-12-11).
 *
 * 서버에서 가른다 — 다른 계정 · 로그인 안 한 요청의 응답에는 단추도 `/dev` 주소 목록도 없다.
 * 계정은 `AccountActivity` 와 같은 `getAccountAccess()`(요청마다 한 번 · `cache`)라 더 읽는 것이 없다.
 * 운영에서는 운영 빌드에 든 화면만 세우고 나머지는 수만 알린다(`registry.ts` 의 `prod`).
 */
export default async function DevLauncherGate() {
  const account = await getAccountAccess();
  if (!canUseDevLauncher(account)) return null;
  const pages = devPagesInBuild(process.env.NODE_ENV === "production");
  return (
    <DevLauncher
      pages={pages}
      groups={DEV_PAGE_GROUPS}
      hiddenCount={DEV_PAGES.length - pages.length}
    />
  );
}
