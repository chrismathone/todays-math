/**
 * 공개한 채택 명부의 지문. 승인 표(`problem_engine_approval`)의 행은 여기 적힌 지문으로 승인된 것만 출제된다.
 *
 * 표에 행을 넣는 일과 공개하는 일을 나눈다: 저장(검수 대기) → 승인 표에 넣기 → 이 목록에 지문을 더해 배포 → 승인.
 *
 * 🔴 더하기만 한다. 원작 명부는 차시를 더할 때마다 지문이 바뀌지만, 먼저 승인된 행에는 그때의 지문이 남는다.
 *    옛 지문을 지우면 그 행이 모두 출제에서 빠진다. 거둘 때는 `run.ts withdraw` 로 검수 대기에 돌린다.
 */
export const OPEN_MANIFESTS: readonly { sha256: string; note: string }[] = [
  {
    sha256: "a63421af46a90dbc2dac3ce08fe3e2fb5fbd43d45aaa35a9a4c2634d216eb9d3",
    note: "공통수학1 회복 849행",
  },
  {
    sha256: "761acef9b88c8d1fdc0d5eefd8696daec36ab44c8a22a04556462cd0560a0dca",
    note: "공통수학1 원작 HC10101~HC10206 2,850행",
  },
  {
    sha256: "b24267554061c2b7872c704ecd0fae4aa1d03b027c71444aaafaa3585c821046",
    note: "공통수학1 원작 HC10101~HC10213 3,900행",
  },
  {
    sha256: "3f0406ce26cb9e651e1cc8572a75b2cf1e4fcdc20fa3ab7b4baa5aae0c26eab4",
    note: "공통수학1 원작 HC10214 · HC10215 · HC10218 까지 4,350행",
  },
  {
    sha256: "a75dd82cfa304ec11afdffa3d0beab26301766edfd1b9c21867948fb4bcb4709",
    note: "공통수학1 원작 HC10219~10221 · 10223~10226 · 10228 · 10301~10304 · 10401~10404 까지 6,750행",
  },
  {
    sha256: "3f473c53690860bf43f0829deffcce0ebc9d556a507698f1c6d5532d1b27e3f9",
    note: "공통수학1 원작 6,750행 — 공개 문항 143개를 고쳐 새 ID 로 바꾼 판(옛 행은 swap-cutover 로 거둔다 · 둘째 검토 반영 — 7cb2cc… 는 공개하지 않아 걷음)",
  },
];
