import "server-only";
/**
 * 저장한 뒤 분류에 쓰는 전송(2026-12-22) — 운영은 지문을 만들 때와 같은 API 길이다(따로 스위치를 두지 않는다).
 *
 * 개발 서버는 `ENGLISH_DEV_AI` 를 켠 때만 부른다(`devAi.ts`). 켜지 않은 개발 서버는 이 컴퓨터에서 연 화면만 구독을 쓰게 되어 있는데,
 * 응답 뒤의 일은 어디서 온 저장인지 모른다. 가르지 않은 문항은 채우기 도구(`--classify`)가 메운다.
 */
import { englishSubscriptionOnly } from "../devAi";
import {
  englishGenerationTransport,
  type EnglishGenerationTransport,
} from "../generate";
import { createEnglishSubscriptionTransport } from "../subscriptionTransport";

const CLI_TIMEOUT_MS = 240_000;

export async function englishItemClassifyTransport(): Promise<EnglishGenerationTransport | null> {
  if (!englishSubscriptionOnly()) return englishGenerationTransport();
  if (process.env.ENGLISH_DEV_AI !== "cli") return null;
  return (
    await createEnglishSubscriptionTransport(
      AbortSignal.timeout(CLI_TIMEOUT_MS),
    )
  ).call;
}
