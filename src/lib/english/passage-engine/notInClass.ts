/** 익힐 낱말로 주지 않는 말 — 목록에는 있으나 일부러 심을 까닭이 없는 기능어와 교재에 어울리지 않는 말. 모든 학년이 같이 쓴다. */
export const NOT_IN_CLASS: ReadonlySet<string> = new Set(
  (
    "among apart aside each else even ever few forth just lay let list main maybe mean nor none odd off once other ought own pair per " +
    "since shall should such than then thus till toe until upon via which while whole will within without would yet zero " +
    "ant bar bay beg bet bin bow bug cop fur jaw log oak pan pot pub rat rob tie tin van beer bomb gun hell kill naked nude sex sew suicide"
  ).split(" "),
);
/**
 * 고2 · 고3 에서 더 빼는 말 — 교실에 어울리지 않는 말, 영국식 철자, 낱말 목록을 만들 때 잘못 잘린 꼴(aggressive → aggress).
 * 고1 에는 걸지 않는다 — favour · labour 는 고1 목록에도 있어, 걸면 이미 지은 고1 묶음의 배정이 바뀐다.
 */
export const NOT_IN_HIGH: ReadonlySet<string> = new Set(
  (
    "abort abortion abuse assault brute communist curse demon devil murder rape sin terror terrorist torture vice violate virgin whip wicked " +
    "analyse artefact behaviour enquire favour fibre flavour fulfil harbour honour labour neighbour organise practise realise rumour " +
    "theatre utilise " +
    "aggress datum declension destruct environ evitable illude opportune oversea posit programmatic sophisticate upwards"
  ).split(" "),
);
/** 둘째 바퀴(7묶음부터)에서 더 빼는 말 — 첫 바퀴의 목록에 남아 있던 영국식 철자 · 잘못 잘린 꼴 · 교실에 심을 까닭이 없는 말 */
export const NOT_IN_SECOND: ReadonlySet<string> = new Set(
  (
    "advertize catalogue defence enrol favour flavour harbour honour humour labour licence neighbour practise realise theatre livingroom " +
    "technic artifice petrol villa towards blonde darling cigarette breast suck pregnant handicap god self due plus gross respective " +
    "furthermore hence versus"
  ).split(" "),
);
/**
 * 중학교에서 더 빼는 말 — 영국식 철자(목록이 두 철자를 다 싣는다), 접속사 · 부사 같은 기능어, 중학생 교재에 어울리지 않는 말, 목록의
 * 등급보다 어려운 말. 고등학교에 같이 쓰면 이미 지은 고1 묶음의 배정이 바뀌므로 따로 둔다.
 */
export const NOT_IN_MIDDLE: ReadonlySet<string> = new Set(
  (
    "favour labour neighbour honour licence practise realise theatre cheque dialog towards " +
    "still lot such through though although during however quite rather against past toward beyond except therefore perhaps plus instead " +
    "yeah hey alright cigarette slave wine drug strike attack military capital male female affair racial blonde fool dead death damn " +
    "literal notion compute clarify displace enclose royal chairman"
  ).split(" "),
);
