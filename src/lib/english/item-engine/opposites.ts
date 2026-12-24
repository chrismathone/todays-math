/**
 * 어휘 문항의 재료 — 문장의 틀을 그대로 두고 뜻만 뒤집는 짝과, 앞뒤에서 «그 뜻»을 말해 주는 낱말의 밭.
 * 짝은 손으로 골랐다: 뒤에 오는 말의 꼴이 같아야 하고(allow ~ to 와 prevent ~ from 은 짝이 아니다),
 * 바꾸면 반대가 되어야 한다. 밭은 정답의 근거를 찾는 데 쓴다 — 같은 밭의 낱말이 다른 문장에 있어야 묻는다.
 */
import {
  adjectiveOf,
  formsOf,
  gradedOf,
  nounReading,
  pluralOf,
  verbReadings,
} from "./lexicon";
import type { Token } from "./tagger";

const parse = (text: string) =>
  text
    .trim()
    .split(/\s+/)
    .map((pair) => pair.split("/") as [string, string]);

const VERB_PAIRS = parse(`
increase/decrease expand/shrink gain/lose win/lose accept/reject include/exclude strengthen/weaken improve/worsen
appear/disappear agree/disagree like/dislike hide/reveal ignore/notice overlook/notice raise/lower rise/fall open/close
push/pull attract/repel save/waste support/oppose protect/harm praise/criticize connect/separate join/separate
simplify/complicate create/destroy build/destroy enjoy/hate buy/sell possess/lack confirm/deny admit/deny
clarify/confuse lengthen/shorten widen/narrow preserve/destroy maintain/abandon solve/cause comfort/upset
satisfy/disappoint remember/forget reduce/increase add/remove approve/reject trust/doubt
survive/fail grow/shrink speed/delay succeed/fail welcome/reject weaken/strengthen lose/gain ease/worsen
reveal/hide notice/ignore separate/connect
allow/forbid permit/forbid forbid/allow tighten/loosen loosen/tighten freeze/melt melt/freeze gather/scatter scatter/gather
attack/defend defend/attack obey/disobey unite/divide divide/unite soften/harden harden/soften brighten/darken lock/unlock unlock/lock
reward/punish punish/reward encourage/discourage discourage/encourage cool/warm warm/cool calm/alarm borrow/return respect/ignore
underestimate/overestimate overestimate/underestimate arrive/leave laugh/cry cry/laugh shout/whisper whisper/shout trap/free
relax/tense excite/bore bore/excite please/annoy annoy/please honor/insult rescue/abandon disappear/appear disagree/agree`);
const ADJECTIVE_PAIRS = parse(`
easy/difficult difficult/easy simple/complex complex/simple large/small small/large big/small long/short short/long high/low low/high
strong/weak weak/strong wide/narrow narrow/wide thick/thin thin/thick deep/shallow heavy/light fast/slow quick/slow slow/fast
hot/cold cold/hot wet/dry dry/wet hard/soft dark/bright bright/dark loud/quiet noisy/quiet quiet/noisy full/empty empty/full
safe/dangerous dangerous/safe certain/uncertain sure/unsure clear/unclear visible/invisible invisible/visible possible/impossible
impossible/possible likely/unlikely unlikely/likely able/unable unable/able common/rare rare/common familiar/unfamiliar
unfamiliar/familiar usual/unusual unusual/usual similar/different different/similar equal/unequal positive/negative negative/positive
active/passive public/private private/public natural/artificial internal/external temporary/permanent permanent/temporary
stable/unstable rapid/gradual sudden/gradual gradual/sudden direct/indirect necessary/unnecessary unnecessary/necessary useful/useless
useless/useful helpful/harmful harmful/helpful effective/ineffective efficient/inefficient important/unimportant valuable/worthless
rich/poor poor/rich cheap/expensive expensive/cheap generous/selfish honest/dishonest polite/rude rude/polite kind/cruel
patient/impatient careful/careless careless/careful confident/uncertain calm/nervous nervous/calm happy/unhappy proud/ashamed
comfortable/uncomfortable uncomfortable/comfortable satisfied/dissatisfied responsible/irresponsible fair/unfair unfair/fair
accurate/inaccurate correct/incorrect true/false false/true right/wrong wrong/right complete/incomplete sufficient/insufficient
scarce/plentiful major/minor minor/major general/specific specific/general ancient/modern modern/ancient alive/dead healthy/unhealthy
flexible/rigid tight/loose loose/tight smooth/rough rough/smooth predictable/unpredictable aware/unaware unaware/aware
willing/unwilling obvious/unclear practical/impractical reasonable/unreasonable powerful/powerless independent/dependent
optional/required required/optional present/absent absent/present reliable/unreliable local/global early/late constant/occasional
exact/rough precise/vague vague/precise better/worse worse/better forgotten/remembered unusual/ordinary
ordinary/unusual surprising/predictable admirable/shameful appropriate/inappropriate
available/unavailable unavailable/available fresh/stale clean/dirty dirty/clean busy/idle crowded/empty lazy/diligent brave/timid
wise/foolish foolish/wise boring/exciting exciting/boring sharp/dull dull/sharp sweet/bitter bitter/sweet friendly/hostile hostile/friendly
formal/informal informal/formal legal/illegal illegal/legal logical/illogical mature/immature perfect/imperfect regular/irregular
irregular/regular relevant/irrelevant irrelevant/relevant lasting/temporary cautious/reckless reckless/cautious humble/arrogant
arrogant/humble modest/boastful grateful/ungrateful lonely/sociable innocent/guilty guilty/innocent worried/relieved relieved/worried
anxious/calm eager/reluctant reluctant/eager tired/energetic awake/asleep asleep/awake optional/mandatory essential/unnecessary
separate/shared shared/separate foreign/native tiny/huge huge/tiny plain/fancy moist/dry frozen/melted stubborn/flexible serious/playful
truthful/dishonest painful/pleasant pleasant/painful uneasy/comfortable bare/covered`);
const ADVERB_PAIRS = parse(`
often/rarely rarely/often seldom/often usually/rarely frequently/rarely quickly/slowly slowly/quickly easily/barely gradually/suddenly
suddenly/gradually carefully/carelessly loudly/quietly quietly/loudly more/less less/more directly/indirectly together/separately
clearly/vaguely accurately/inaccurately heavily/lightly temporarily/permanently deliberately/accidentally accidentally/deliberately
publicly/privately better/worse willingly/unwillingly automatically/manually rapidly/gradually fully/partly
safely/dangerously politely/rudely happily/unhappily calmly/nervously nervously/calmly eagerly/reluctantly reluctantly/eagerly
regularly/irregularly correctly/incorrectly wrongly/correctly honestly/dishonestly immediately/eventually openly/secretly secretly/openly
warmly/coldly coldly/warmly gently/roughly roughly/gently easily/hardly brightly/dimly wisely/foolishly`);
const NOUN_PAIRS = parse(`
advantage/disadvantage disadvantage/advantage strength/weakness weakness/strength success/failure failure/success gain/loss loss/gain
profit/loss increase/decrease decrease/increase presence/absence absence/presence lack/abundance shortage/surplus majority/minority
minority/majority friend/enemy enemy/friend agreement/disagreement confidence/doubt certainty/uncertainty safety/danger danger/safety
similarity/difference difference/similarity ease/difficulty difficulty/ease comfort/discomfort discomfort/comfort patience/impatience
pleasure/pain wealth/poverty kindness/cruelty simplicity/complexity victory/defeat defeat/victory relief/worry worry/relief
excitement/boredom boredom/excitement honesty/dishonesty courage/fear fear/courage warmth/coldness
freedom/restriction restriction/freedom beginning/ending ending/beginning stranger/friend noise/silence cooperation/competition
competition/cooperation unity/division closeness/distance distance/closeness pride/shame shame/pride respect/contempt joy/sorrow
sorrow/joy laughter/tears reward/punishment punishment/reward
order/disorder benefit/harm harm/benefit silence/noise praise/criticism support/opposition trust/distrust`);

const table = (pairs: [string, string][]) =>
  pairs.reduce(
    (map, [from, to]) => map.set(from, [...(map.get(from) ?? []), to]),
    new Map<string, string[]>(),
  );
const VERB_TO = table(VERB_PAIRS);
const ADJECTIVE_TO = table(ADJECTIVE_PAIRS);
const ADVERB_TO = table(ADVERB_PAIRS);
const NOUN_TO = table(NOUN_PAIRS);

/** 비교급 — 짧은 말만. 긴 말(more difficult)은 낱말이 둘이 되어 쓰지 않는다 */
function graded(base: string, degree: "er" | "est"): string | null {
  const irregular: Record<string, [string, string]> = {
    good: ["better", "best"],
    bad: ["worse", "worst"],
  };
  if (irregular[base]) return irregular[base][degree === "er" ? 0 : 1];
  if ((base.match(/[aeiouy]+/g)?.length ?? 0) > 1 && !/[^aeiou]y$/.test(base))
    return null;
  const stem = /[^aeiou]y$/.test(base)
    ? `${base.slice(0, -1)}i`
    : /e$/.test(base)
      ? base.slice(0, -1)
      : /[^aeiou][aeiou][bdgmnpt]$/.test(base)
        ? `${base}${base.at(-1)}`
        : base;
  return `${stem}${degree}`;
}

const vowelSound = (word: string) =>
  /^(?:[aeio]|u(?!s[aeiu]|ni))/i.test(word) || /^h(?:onest|our)/i.test(word);

/** 그 자리의 낱말을 뒤집은 꼴. 문장의 틀이 깨지는 것은 null */
export function oppositeAt(
  tokens: readonly Token[],
  at: number,
): string | null {
  const token = tokens[at];
  const { low, tag } = token;
  // grow dull 의 grow 는 «커지다»가 아니고 before long 의 long 은 «길다»가 아니다
  if (token.base === "grow" && tokens[at + 1]?.tag === "adj") return null;
  if (low === "long" && tokens[at - 1]?.low === "before") return null;
  let out: string | null = null;
  if (tag === "verb" && token.form && token.base) {
    const to = VERB_TO.get(token.base)?.[0];
    out = to ? formsOf(to)[token.form] : null;
  } else if (tag === "noun") {
    const reading = nounReading(low);
    const to = reading && NOUN_TO.get(reading.base)?.[0];
    out = to ? (reading.number === "pl" ? pluralOf(to) : to) : null;
  } else if (tag === "adv" || (tag === "det" && /^(?:more|less)$/.test(low)))
    out = ADVERB_TO.get(low)?.[0] ?? null;
  else if (tag === "adj") {
    out = ADJECTIVE_TO.get(low)?.[0] ?? null;
    const reading = out ? null : gradedOf(low);
    const to = reading && ADJECTIVE_TO.get(reading.base)?.[0];
    if (reading && to) out = graded(to, reading.degree);
    // more careful → more careless 는 괜찮고, more easy 는 원문에 없다
  }
  if (!out || out === low) return null;
  const before = tokens[at - 1]?.low;
  if (before === "a" || before === "an")
    if (vowelSound(out) !== (before === "an")) return null;
  return /^[A-Z]/.test(token.text) ? out[0].toUpperCase() + out.slice(1) : out;
}

/** 뜻의 밭 — `||` 앞뒤가 두 극이다. 가까운 문장에 같은 극의 낱말이 있어야 «흐름으로 알 수 있는» 낱말이다 */
const FIELDS = `
more most many increase grow rise expand gain extra plenty plentiful abundant abundance large great double whole majority high surplus growth || few fewer less little decrease reduce shrink fall drop decline lose small scarce lack shortage limited minority half low loss narrow only
fast quick quickly rapid rapidly speed hurry soon immediate immediately sudden suddenly rush early || slow slowly gradual gradually delay wait late linger later long
easy easily simple simply ease smoothly simplify simplicity || difficult hard difficulty struggle complex trouble challenge tough complicate complexity effort
reveal show visible clear clearly obvious notice expose see || hide hidden invisible unclear conceal secret secretly ignore overlook vague cover miss
appear appearance emerge arrive arrival || disappear vanish fade gone
safe safety protect protection secure safely || danger dangerous risk risky threat threaten harm damage hurt accident destroy
succeed success win solve achieve victory || fail failure mistake error lose defeat wrong broken
same similar similarity equal alike match || different differ difference unlike opposite vary variety unequal contrast
often usually always frequent frequently common regular regularly ordinary constant constantly || rarely seldom rare never unusual uncommon sometimes occasional
last lasting remain stay keep permanent permanently stable constant preserve maintain survive steady continue || change end stop disappear temporary temporarily fade vanish leave unstable abandon die replace
true correct correctly accurate accurately right exact exactly honest truth precise fact perfect || false wrong incorrect error lie mistake inaccurate guess rough vague
familiar know known usual recognize || unfamiliar strange new unknown stranger foreign
useful helpful help benefit valuable value advantage important necessary need effective improve worth profit || useless harmful waste disadvantage unimportant unnecessary worthless worsen problem cost
happy happily glad pleased proud pride confident confidence calm calmly comfortable comfort relax relaxed relief relieved enjoy joy smile laugh laughter pleasure pleasant please satisfied satisfy delight cheer hope excited || sad upset nervous nervously anxious anxiety worry worried afraid uncomfortable uneasy ashamed shame disappointed disappoint fear cry tears pain painful angry anger discomfort annoy annoyed frustrated frustration despair sorrow alarm embarrassed embarrassing awkward
strong strength strengthen power powerful firm || weak weaken weakness fragile soft
open begin start || close end finish stop closed
hot warm heat sunny || cold cool ice frozen freeze
connect join together unite share common friend cooperation || separate separately divide apart alone enemy
certain sure confident certainty know prove confirm || uncertain doubt unsure guess maybe unclear perhaps uncertainty
public everyone share open || private secret alone personal
modern recent young today || old ancient traditional past century
accept agree approve support welcome agreement || reject refuse oppose avoid disagree criticize disagreement complain blame
remember recall memory remind || forget forgotten
cheap save free || expensive cost waste price spend
patient patience careful carefully || impatient careless hurry rush
loud loudly noisy noise shout scream || quiet silent silence quietly silently whisper
brave courage boldly bold || timid coward hesitate hesitation reluctant reluctantly fear
friendly polite politely kind kindness gentle gently warm warmth generous welcome thank || hostile rude rudely cruel cruelty selfish insult cold unfriendly
encourage praise reward support cheer || discourage criticize criticism punish punishment blame scold
allow permit let free freedom || forbid ban prevent prohibit stop block restrict restriction trap
clean wash fresh tidy || dirty mud dust mess messy stain stale
interesting exciting excite excitement attractive curious curiosity fun || boring bore bored boredom dull tedious
humble modest modesty || arrogant boast boastful proud
gather collect crowd crowded together || scatter spread apart alone lonely
wise wisdom clever smart || foolish foolishly stupid silly
melt thaw warm heat || freeze frozen ice
awake wake alert || asleep sleep sleepy tired
busy hurry work || idle rest lazy
regular regularly routine habit || irregular irregularly random
innocent || guilty guilt crime
full crowded fill || empty nothing
deep heavy thick || shallow light thin
direct directly || indirect
healthy health strong || sick ill unhealthy disease
flexible free choice optional independent || rigid strict fixed required must dependent rule`
  .trim()
  .split("\n")
  .map((line) =>
    line.split("||").map((side) => new Set(side.trim().split(/\s+/))),
  );
/** 뜻이 여럿이라 근거로 삼지 않는 말 */
const VAGUE = new Set(
  "still last long hard great little like right close end free light show see know clear just most more less fewer only never always change stay leave cover lead even miss whole share match open old new today high low fall drop rise small large well good keep kind necessary important need use perhaps maybe sometimes usually often regular start begin stop time effort help different same past young sound guess simply far second minute fine sure wait expose reach live common cost spend waste problem back work value name part lie blame remain delay early earlier grow gain lose few many wide sudden suddenly exact exactly let free cold cool warm fun thank spread sleep wake rest cheer alone together heat worth shame support gone big huge tiny short soon immediately increase decrease growth expand shrink reduce decline specific particular certain".split(
    " ",
  ),
);

/** 낱말의 원형들 — 품사가 여럿이면 여럿 */
export const basesOf = ({ low, base }: Token): string[] => [
  ...new Set(
    [
      low,
      base,
      nounReading(low)?.base,
      gradedOf(low)?.base,
      adjectiveOf(low),
      ...verbReadings(low).map((one) => one.base),
    ].filter((one): one is string => !!one),
  ),
];
const OPENED: readonly Token["tag"][] = ["verb", "noun", "adj", "adv", "det"];
export const isOpen = (token: Token) => OPENED.includes(token.tag);
export const isVague = (token: Token) =>
  basesOf(token).some((one) => VAGUE.has(one));
/** 낱말이 드는 밭과 그 극. 두 극에 다 드는 밭은 뺀다 */
export function polesOf(token: Token): Map<number, 0 | 1> {
  const own = basesOf(token);
  const out = new Map<number, 0 | 1>();
  if (isOpen(token))
    FIELDS.forEach(([a, b], i) => {
      const left = own.some((one) => a.has(one));
      const right = own.some((one) => b.has(one));
      if (left !== right) out.set(i, left ? 0 : 1);
    });
  return out;
}
