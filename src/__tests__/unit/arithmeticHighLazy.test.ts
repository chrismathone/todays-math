// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

/**
 * 고등 유형 887개는 조합을 거르는 도메인이 커서, 켤 때 전부 세면 8초 · 2.4GB 가 든다.
 * 2026-12-23 부터 사흘 동안 그 코드를 읽는 모든 API(내 시험지 목록 · 학생 첫 화면 …)가
 * 배포 뒤 첫 요청에서 38초씩 섰다. 여기서는 «시간»이 아니라 «센 조합의 수»를 잰다.
 */
const counted = vi.hoisted(() => ({ rows: 0 }));
vi.mock("@/lib/arithmetic-v2/families/middle/exact", async (load) => {
  const real =
    await load<typeof import("@/lib/arithmetic-v2/families/middle/exact")>();
  return {
    ...real,
    cartesian: (...axes: Parameters<typeof real.cartesian>) => {
      const domain = real.cartesian(...axes);
      return {
        ...domain,
        at: (index: number) => {
          counted.rows++;
          return domain.at(index);
        },
      };
    },
  };
});

describe("고등 연산 유형은 처음 쓸 때만 조합을 센다", () => {
  it("유형을 다 불러오고 목록을 만들어도 조합을 거의 세지 않는다", async () => {
    const { listArithmeticV2Types } =
      await import("@/lib/arithmetic-v2/catalog");
    expect(listArithmeticV2Types().length).toBeGreaterThan(1_600);
    // 고치기 전 48,992,047 → 뒤 187,147(대부분 중등 유형).
    expect(counted.rows).toBeLessThan(300_000);
  }, 120_000);

  it("적어 둔 개수 · 예가 실제 도메인과 같다", async () => {
    const { HIGH_DEFINITIONS } =
      await import("@/lib/arithmetic-v2/families/high");
    const { HIGH_DOMAIN_OF } =
      await import("@/lib/arithmetic-v2/families/high/core");
    const { arithmeticExampleIndex } =
      await import("@/lib/arithmetic-v2/exampleIndex");
    const { default: table } =
      await import("@/lib/arithmetic-v2/families/high/domains.json");
    const real = Object.fromEntries(
      HIGH_DEFINITIONS.map(({ id }) => {
        const domain = HIGH_DOMAIN_OF.get(id)!();
        return [
          id,
          [domain.size, domain.at(arithmeticExampleIndex(id, domain.size))],
        ];
      }),
    );
    // 다르면: npx tsx scripts/arithmetic/high-domains.ts (까닭을 본 뒤 --write)
    expect(table).toEqual(real);
  }, 240_000);

  it("예의 자리에서도 다른 자리에서도 문항이 검산을 지난다", async () => {
    const { HIGH_DEFINITIONS } =
      await import("@/lib/arithmetic-v2/families/high");
    const { arithmeticExampleIndex } =
      await import("@/lib/arithmetic-v2/exampleIndex");
    for (const definition of HIGH_DEFINITIONS.slice(0, 40)) {
      const at = arithmeticExampleIndex(definition.id, definition.domainSize);
      const example = definition.problemAt(at);
      expect(definition.verify(example), definition.id).toBe(true);
      expect(
        definition.verify(
          definition.problemAt((at + 1) % definition.domainSize),
        ),
      ).toBe(true);
      // 표의 예를 고쳐도 다음에 낼 문항이 바뀌지 않는다.
      example.parameters[0]++;
      expect(definition.problemAt(at).parameters).not.toEqual(
        example.parameters,
      );
    }
  }, 120_000);
});
