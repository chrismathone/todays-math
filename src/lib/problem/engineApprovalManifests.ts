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
    sha256: "4594f7fd97353cb841ef487897e51b6d774f82caaadc10b3737aff8b79dcce39",
    note: "공통수학1 원작 HC10229 · HC10230 · HC10231 까지 7,200행",
  },
  {
    sha256: "4b3f061cc21a61910627cb39d3cf1373b9b219ada7a70a490e8bb1a8b5dc109f",
    note: "공통수학1 원작 7,200행 — 공개 문항 143개를 고쳐 새 ID 로 바꾼 판(4594f7fd… 위 · 옛 행은 swap-cutover 로 거둔다)",
  },
  {
    sha256: "2459a9a08c3877282e816ccd19d515ad664e7ca7ef17da4c249941bfd4bb1902",
    note: "공통수학1 원작 HC10216 · HC10222 까지 7,476행(4b3f061… 의 144묶음 그대로 · 첫 공개 두 차시 276행을 뒤에 — 별책 풀이가 한 쪽을 넘는 24행은 뺐다, withheld.json)",
  },
  {
    sha256: "f2ca0977ccf7cd050ada357342b0d39e9c553b7587e8842c9166f561abccf583",
    note: "공통수학1 늘린 판(x1) 25차시 4,392행 — 통과 표(2026-12-24 밤) 4,451 에서 별책 풀이가 한 쪽을 넘는 59행을 뺐다(withheld.json) · 차시마다 묶음을 나누어 얼렸다",
  },
  {
    // 되돌리기용 정확 목록에는 없다. ENGINE_APPROVAL_TABLE 을 끄면 이 행들은 엔진 문항에서 빠진다.
    sha256: "cd4c44156bc6a1c04c1dcc24d2150638edac2aa32f8aa0677d60dd0eb05318d1",
    note: "공통수학2 411 · 대수 351 · 미적분1 382 · 확률과 통계 459 · 기하 4 — 보강 문항 1,607행",
  },
];
