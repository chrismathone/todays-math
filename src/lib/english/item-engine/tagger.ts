/**
 * 문장 → 낱말과 품사. 큰 언어 모델이 아니라 사전 + 이웃을 보는 규칙이라 모르는 자리는 `?` 로 남긴다. 규칙 쪽은 `?` 를 쓰지 않으니,
 * 못 가른 자리는 문항이 되지 않을 뿐 틀린 문항이 되지는 않는다.
 */
import {
  ADJECTIVES,
  gradedOf,
  isAdverb,
  nounReading,
  verbReadings,
  type VerbForm,
} from "./lexicon";

export type Tag =
  | "det" // a the this every
  | "poss" // my their Olive's
  | "subj" // I he they
  | "obj" // me him them
  | "self" // themselves
  | "it" // it · you — 주격과 목적격이 같다
  | "num"
  | "prep"
  | "conj" // and but or
  | "sub" // because although if when
  | "wh" // who which what where how
  | "that"
  | "to"
  | "modal"
  | "be"
  | "have"
  | "do"
  | "not"
  | "verb"
  | "noun"
  | "name"
  | "adj"
  | "adv"
  | "p" // 구두점
  | "?";
export interface Token {
  text: string;
  low: string;
  start: number;
  end: number;
  tag: Tag;
  /** 동사일 때 그 자리에서 쓰인 꼴과 원형 */
  form?: VerbForm;
  base?: string;
  /** 명사일 때 */
  number?: "sg" | "pl" | "same";
}

const table = (tag: Tag, words: string) =>
  words.split(" ").map((word) => [word, tag] as const);
const CLOSED = new Map<string, Tag>([
  ...table(
    "det",
    "a an the this these those every each any some no another either neither all both many much few several enough such most more less fewer other",
  ),
  ...table("poss", "my your his its our their whose"),
  ...table("subj", "i he she we they"),
  ...table("obj", "me him us them"),
  ...table(
    "self",
    "myself yourself himself herself itself ourselves themselves",
  ),
  ...table(
    "it",
    "it you someone somebody something anyone anybody anything everyone everybody everything nobody nothing none one",
  ),
  ...table(
    "num",
    "two three four five six seven eight nine ten twelve twenty thirty forty fifty hundred thousand million",
  ),
  ...table(
    "prep",
    "of in on at from by with about into onto under between through during without within across along among against toward towards behind beside beneath beyond above below despite upon throughout outside inside near over around off up down out per via like for than",
  ),
  ...table("prep", "except"),
  ...table(
    "num",
    "first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth",
  ),
  ...table("noun", "others ones hundreds thousands millions dozens"),
  ...table("conj", "and but or nor yet"),
  ...table(
    "sub",
    "because although though unless while whereas if whether until till once since as before after when",
  ),
  ...table(
    "wh",
    "who whom which what where why how whoever whatever whichever whenever wherever however",
  ),
  ...table("that", "that"),
  ...table("to", "to"),
  ...table("modal", "can could will would may might must shall should cannot"),
  ...table("be", "am is are was were be been being"),
  ...table("have", "have has had having"),
  ...table("do", "do does did"),
  ...table("not", "not never"),
  ...table(
    "adv",
    "very too quite rather almost also only even just still already always often sometimes usually rarely seldom hardly barely scarcely soon then there here now again perhaps maybe together instead therefore thus moreover furthermore nevertheless otherwise meanwhile afterwards later ever so away back far nearly mostly mainly simply yesterday today tomorrow tonight indeed",
  ),
]);
/** 이음말로 쓰는 However 는 부사다 */
const isJoiner = (word: string, next: string | undefined) =>
  word === "however" && (next === "," || next === undefined);

const WORD =
  /[A-Za-z]+(?:-[A-Za-z]+)*(?:['’](?:s|t|re|ve|ll|d|m)\b)?|\d[\d,.]*\d|\d|[^\sA-Za-z\d]/g;

export function tokenize(sentence: string): Token[] {
  return [...sentence.matchAll(WORD)].map((match) => ({
    text: match[0],
    low: match[0].toLowerCase().replace(/’/g, "'"),
    start: match.index,
    end: match.index + match[0].length,
    tag: "?" as Tag,
  }));
}

const NOMINAL: readonly Tag[] = ["noun", "name", "obj", "it", "self", "num"];
const clauseStart = (tag: Tag | undefined) =>
  tag === undefined || tag === "p" || tag === "conj" || tag === "sub";

/** 깡통 can — a can · as a new can. · Where does your aluminum can go …. 앞의 낱말에는 품사가 달려 있다 */
function isTin(tokens: readonly Token[], i: number): boolean {
  const prev = tokens[i - 1];
  if (!prev) return false;
  if (/^(?:an?|the|my|your|our|his|its|their|every|another)$/.test(prev.low))
    return true;
  const next = tokens[i + 1];
  const closes =
    !next ||
    !/[a-z]/i.test(next.text) ||
    /^(?:is|are|was|were|has|had)$/.test(next.low) ||
    CLOSED.get(next.low) === "prep";
  if (
    closes &&
    (prev.tag === "adj" ||
      /^(?:aluminum|tin|soda|trash|garbage|paint|watering|spray)$/.test(
        prev.low,
      ))
  )
    return true;
  // 앞에 이미 do · 조동사가 있으면 그 주어의 일부다
  let at = i - 1;
  while (["det", "poss", "num", "adj", "noun"].includes(tokens[at]?.tag ?? ""))
    at--;
  return (
    at < i - 1 &&
    ["do", "modal"].includes(tokens[at]?.tag ?? "") &&
    ["det", "poss"].includes(tokens[at + 1].tag)
  );
}

/** 한 문장의 낱말에 품사를 단다. */
export function tag(sentence: string): Token[] {
  const tokens = tokenize(sentence);
  const word = (i: number) => tokens[i]?.low;
  // ① 닫힌 갈래 · 이름 · 소유격
  tokens.forEach((token, i) => {
    const { low, text } = token;
    if (!/[a-z\d]/i.test(text)) token.tag = "p";
    else if (/^\d/.test(text)) token.tag = "num";
    else if (isJoiner(low, word(i + 1))) token.tag = "adv";
    else if (/n't$/.test(low))
      token.tag = /^(?:do|does|did)n't$/.test(low)
        ? "do"
        : /^(?:is|are|was|were)n't$/.test(low)
          ? "be"
          : /^(?:has|have|had)n't$/.test(low)
            ? "have"
            : "modal";
    else if (/'(?:re|ve|ll|d|m)$/.test(low)) token.tag = "?";
    else if (/'s$/.test(low))
      token.tag = /^(?:it|that|there|he|she|what|let|who|here)'s$/.test(low)
        ? "?"
        : "poss";
    else if (CLOSED.has(low)) {
      token.tag = CLOSED.get(low)!;
      if (token.tag === "noun") token.number = "pl";
    } else if (
      low !== "her" &&
      /^[A-Z]/.test(text) &&
      (i > 0 ? word(i - 1) !== "." && word(i - 1) !== "“" : !known(low))
    )
      token.tag = "name";
  });
  // ② 열린 갈래 — 왼쪽부터, 앞에서 정한 것과 뒤 낱말을 본다
  tokens.forEach((token, i) => {
    if (token.low === "can" && isTin(tokens, i)) {
      token.tag = "noun";
      token.number = "sg";
      return;
    }
    if (token.tag !== "?" || /'/.test(token.low)) return;
    const { low } = token;
    let at = i - 1;
    while (tokens[at]?.tag === "adv" || tokens[at]?.tag === "not") at--;
    const before = tokens[at]?.tag;
    const prev = tokens[i - 1]?.tag;
    const next =
      CLOSED.get(word(i + 1) ?? "") ??
      (/^\W/.test(word(i + 1) ?? ".") ? "p" : undefined);
    const verbs = verbReadings(low);
    const noun = nounReading(low);
    if (low === "her") {
      const after = word(i + 1) ?? ".";
      token.tag =
        /^[a-z]/.test(after) &&
        (!CLOSED.has(after) || CLOSED.get(after) === "num") &&
        (!isAdverb(after) || ADJECTIVES.has(after))
          ? "poss"
          : "obj";
      return;
    }
    const adjective =
      ADJECTIVES.has(low) ||
      /^(?:better|worse|best|worst)$/.test(low) ||
      (!noun && !!gradedOf(low));
    const adverb = isAdverb(low);
    const asVerb = (form: VerbForm) => {
      const found = verbs.find(({ forms }) => forms.has(form));
      if (!found) return false;
      token.tag = "verb";
      token.form = form;
      token.base = found.base;
      return true;
    };
    const asNoun = () => {
      if (!noun) return false;
      token.tag = "noun";
      token.number = noun.number;
      return true;
    };
    const asAdjective = () => {
      if (!adjective) return false;
      token.tag = "adj";
      return true;
    };
    const asAdverb = () => {
      if (!adverb) return false;
      token.tag = "adv";
      return true;
    };
    const finite = () => asVerb("s") || asVerb("past") || asVerb("base");
    const nextIsNominal = () => {
      const after = word(i + 1);
      return (
        !!after &&
        !CLOSED.has(after) &&
        (!!nounReading(after) || ADJECTIVES.has(after))
      );
    };
    /** 바로 뒤에 진짜 동사가 온다 — «safety rules are» · «repair bills would» · «interview questions scared» */
    // threads that water treatment does not remove — 이어지는 명사들 뒤에 동사가 서면 이 말은 주어의 앞머리다
    const leadsVerb = () => {
      let end = i + 1;
      while (
        /^[a-z]/.test(word(end) ?? "") &&
        !CLOSED.has(word(end)!) &&
        (nounReading(word(end)!) || ADJECTIVES.has(word(end)!))
      )
        end++;
      return (
        end > i + 1 &&
        (["modal", "be", "do", "have"].includes(
          CLOSED.get(word(end) ?? "") ?? "",
        ) ||
          /n't$/.test(word(end) ?? "") ||
          verbReadings(word(end) ?? "").some(
            ({ forms }) => forms.has("s") || forms.has("past"),
          ))
      );
    };
    const verbFollows = () => {
      const after = word(i + 1) ?? "";
      const closed = CLOSED.get(after);
      if (closed) return ["be", "have", "do", "modal"].includes(closed);
      return (
        verbReadings(after).some(({ forms }) => forms.has("past")) &&
        !nounReading(after) &&
        // scared 처럼 형용사이기도 하면 뒤에 목적어가 있을 때만
        (!ADJECTIVES.has(after) ||
          ["obj", "it", "det", "poss"].includes(
            CLOSED.get(word(i + 2) ?? "") ?? "",
          ))
      );
    };
    // «Last week my sister drew …» — 때 앞의 last 는 «지속하다»가 아니다
    if (
      low === "last" &&
      /^(?:night|week|weekend|month|year|spring|summer|fall|winter)$/.test(
        word(i + 1) ?? "",
      )
    )
      return void (token.tag = "adj");
    // When did you last rest · a dozen similar products
    if (
      low === "last" &&
      (before === "subj" || before === "it") &&
      verbReadings(word(i + 1) ?? "").some(({ forms }) => forms.has("base"))
    )
      return void (token.tag = "adv");
    if (low === "dozen" && word(i + 1) !== "of" && nextIsNominal())
      return void (token.tag = "num");
    // lies awake in pain — 동사 awake 는 이 글들에 나오지 않는다
    if (low === "awake") return void (token.tag = "adj");
    // one speaker after another describe … — another 가 거느리는 명사가 아니다
    if (
      word(i - 1) === "another" &&
      word(i - 2) === "after" &&
      !noun &&
      asVerb("base")
    )
      return;
    // reaches past the walls · past thirty animals — 관사 · 소유격 · 수 앞의 past 는 전치사다
    if (
      low === "past" &&
      prev !== "det" &&
      ["det", "poss", "obj", "it", "num"].includes(next ?? "")
    )
      return void (token.tag = "prep");
    // answering right away
    if (
      low === "right" &&
      /^(?:away|now|here|there|after|before|behind)$/.test(word(i + 1) ?? "")
    )
      return void (token.tag = "adv");
    // Their presence favors males whose … — 소유격이 거느린 단수 명사 뒤의 -s 는, 문장에 아직 동사가 없고 뒤에 복수 명사가 오면 동사다
    if (
      prev === "noun" &&
      tokens[i - 1].number === "sg" &&
      noun?.number === "pl" &&
      nounReading(word(i + 1) ?? "")?.number === "pl" &&
      (word(i + 2) === "whose" ||
        [undefined, "wh", "p", "prep"].includes(
          CLOSED.get(word(i + 2) ?? "") ??
            (/^\W/.test(word(i + 2) ?? ".") ? "p" : "?"),
        )) &&
      tokens
        .slice(0, i - 1)
        .every(({ tag: k }) => ["det", "poss", "adj"].includes(k)) &&
      asVerb("s")
    )
      return;
    // the example set by classmates — 명사 뒤의 set by 는 두 낱말 이름이 아니라 «~가 정한»이다
    if (
      prev === "noun" &&
      word(i + 1) === "by" &&
      /^(?:set|cut|hit|put|cast|led|held|lit|shed)$/.test(low) &&
      asVerb("pp")
    )
      return;
    // machines that travel actual streets — 복수 명사를 받는 that 뒤의 원형은 동사다. that art raises 는 아니다
    if (
      before === "that" &&
      noun?.number === "sg" &&
      tokens[i - 2]?.tag === "noun" &&
      tokens[i - 2].number === "pl" &&
      !verbFollows() &&
      !leadsVerb() &&
      !(
        verbReadings(word(i + 1) ?? "").length &&
        CLOSED.get(word(i + 1) ?? "") === undefined
      ) &&
      asVerb("base")
    )
      return;
    // due to the silence — due to arrive 는 아니다
    const cause = word(i + 2) ?? "";
    if (
      low === "due" &&
      word(i + 1) === "to" &&
      (["det", "poss", "obj", "it", "num"].includes(CLOSED.get(cause) ?? "") ||
        ((!!nounReading(cause) || ADJECTIVES.has(cause)) &&
          !verbReadings(cause).some(({ forms }) => forms.has("base"))))
    )
      return void (token.tag = "prep");
    // Hooked fruits can bother … — 첫머리의 -ed 뒤에 주어와 동사가 오면 명사를 꾸민다
    if (
      before === undefined &&
      /ed$/.test(low) &&
      nounReading(word(i + 1) ?? "") &&
      ["be", "have", "do", "modal"].includes(
        CLOSED.get(word(i + 2) ?? "") ?? "",
      )
    )
      return void (token.tag = "adj");
    // species with no hunters to fear gradually lost the ability — 뒤에 목적어가 오는 lost 는 형용사가 아니다
    if (
      prev === "adv" &&
      adjective &&
      ["det", "poss", "obj"].includes(next ?? "") &&
      !["be", "have", "modal", "do"].includes(before ?? "") &&
      !/^(?:feel|look|seem|become|get|remain|stay|appear|sound|grow)$/.test(
        tokens[at]?.base ?? "",
      ) &&
      asVerb("past")
    )
      return;
    if (/ly$/.test(low) && asAdverb()) return;
    if (before === "modal" || before === "do") {
      if (asVerb("base")) return;
    }
    if (before === "to") {
      if (!(noun && noun.number === "pl") && asVerb("base")) return;
      if (asVerb("ing") || asAdjective() || asNoun()) return;
    }
    if (before === "be") {
      if (asVerb("ing")) return;
      if (adjective && !verbs.some(({ forms }) => forms.has("pp")))
        return void asAdjective();
      if (asVerb("pp") || asAdjective() || asNoun()) return;
    }
    if (before === "have" && asVerb("pp")) return;
    // «A reader who explains why it is coherent hopes to …» — is 의 보어 뒤에 관사 없이 온 -s 꼴은 문장의 동사다
    if (
      prev === "adj" &&
      noun?.number === "pl" &&
      /^(?:is|was)$/.test(word(i - 2) ?? "") &&
      ["to", "not", "that", "det", "poss"].includes(next ?? "") &&
      asVerb("s")
    )
      return;
    // «This means that …» — means 는 명사로도 쓰지만 여기서는 동사다
    if (
      low === "means" &&
      /^(?:this|that|which)$/.test(word(i - 1) ?? "") &&
      ["that", "det", "poss", "it", "wh"].includes(next ?? "")
    )
      return void asVerb("s");
    // What does each number mean? — 물음에서 do · can 뒤의 주어 다음은 동사원형이다
    if (prev === "noun" && tokens.some(({ text }) => text === "?")) {
      let aux = i - 1;
      while (
        ["det", "poss", "num", "adj", "noun"].includes(tokens[aux]?.tag ?? "")
      )
        aux--;
      if (
        ["do", "modal"].includes(tokens[aux]?.tag ?? "") &&
        [undefined, "wh", "p", "conj"].includes(tokens[aux - 1]?.tag) &&
        asVerb("base")
      )
        return;
    }
    // will all end up — 조동사 뒤에 낀 all · both 다음은 동사원형이다
    if (
      /^(?:all|both|each)$/.test(word(i - 1) ?? "") &&
      ["modal", "do"].includes(tokens[i - 2]?.tag ?? "") &&
      asVerb("base")
    )
      return;
    // Bus 12 stops · 492-715-836 feels — 번호가 붙은 이름은 단수 주어다
    if (
      /^\d/.test(word(i - 1) ?? "") &&
      (tokens[i - 2]?.text === "-" ||
        tokens[i - 2]?.tag === "name" ||
        (tokens[i - 2]?.tag === "noun" && tokens[i - 2].number !== "pl")) &&
      (asVerb("s") || asVerb("past"))
    )
      return;
    // made one attempt after another — one 뒤의 원형은 명사다. It lets one rest 는 아니다
    if (
      word(i - 1) === "one" &&
      verbs.some(({ forms }) => forms.has("base")) &&
      (word(i + 1) === "after" ||
        !/^(?:make|let|help|have)$/.test(tokens[i - 2]?.base ?? "")) &&
      asNoun()
    )
      return;
    if (prev === "det" || prev === "poss" || prev === "num" || prev === "adj") {
      if (adjective && nextIsNominal()) return void asAdjective();
      if (verbs.some(({ forms }) => forms.has("ing")) && nextIsNominal())
        return void asVerb("ing");
      if (
        verbs.some(({ forms }) => forms.has("pp") && !forms.has("base")) &&
        nextIsNominal() &&
        !noun
      )
        return void asVerb("pp");
      // the sketch · beside the quick sketch — 명사 사전에 없어도 관사 뒤의 원형은 명사다. The poor suffer 는 아니다
      const opener = prev === "adj" ? i - 2 : i - 1;
      if (
        !noun &&
        !adjective &&
        verbs.some(({ forms }) => forms.has("base")) &&
        (tokens[opener]?.tag === "poss" ||
          /^(?:an?|the|every|another|no)$/.test(word(opener) ?? "")) &&
        (prev !== "adj" ||
          ["prep", "verb"].includes(tokens[opener - 1]?.tag ?? ""))
      ) {
        token.tag = "noun";
        token.number = "sg";
        return;
      }
      if (prev === "adj" && !noun && finite()) return;
      if (asNoun() || asAdjective() || asVerb("ing") || asVerb("pp")) return;
    }
    if (before === "subj") {
      if (finite()) return;
    }
    if (prev === "prep") {
      if (asVerb("ing")) return;
      if (adjective && nextIsNominal()) return void asAdjective();
      if (asNoun() || asAdjective()) return;
    }
    if (before && NOMINAL.includes(before)) {
      if (low.endsWith("ing") && asVerb("ing")) return;
      const plural = tokens[at].number === "pl";
      if (
        noun?.number === "pl" &&
        prev === "noun" &&
        // the salary records of public workers — of 를 바로 거느리는 동사는 몇뿐이다
        (verbFollows() ||
          (word(i + 1) === "of" &&
            !/^(?:tastes|smells|dreams|boasts)$/.test(low)))
      )
        return void asNoun();
      // «left them bare» · «keeps them warm» — 목적어 뒤의 형용사
      if (["obj", "self"].includes(before) && adjective && asVerb("base")) {
        const lead = tokens
          .slice(0, i)
          .reverse()
          .find(({ tag: kind }) => kind === "verb")?.base;
        if (!/^(?:make|let|help|have|see|watch|hear|feel)$/.test(lead ?? "")) {
          token.form = undefined;
          token.base = undefined;
          return void asAdjective();
        }
      }
      // «two metal rings» · «many bus stops» — 여럿을 세는 말 뒤의 단수 명사는 뒷말을 꾸민다
      if (
        noun?.number === "pl" &&
        prev === "noun" &&
        !plural &&
        /^(?:two|three|four|five|six|seven|eight|nine|ten|many|several|few|both|these|those)$/.test(
          word(tokens[i - 2]?.tag === "adj" ? i - 3 : i - 2) ?? "",
        ) &&
        asNoun()
      )
        return;
      // «this need remains» · «the word means» — 명사로도 쓰는 -s 꼴은 단수 뒤에서 동사다
      if (
        noun?.number === "sg" &&
        prev === "noun" &&
        !plural &&
        !verbs.some(({ forms }) => forms.has("s")) &&
        asNoun()
      )
        return;
      if (tokens[at].number === "sg" && asVerb("s")) return;
      // people saw · the boys lay on — 다른 동사의 과거형이기도 하면 과거로 읽는다. 뒤에 목적어가 오는 lay 는 아니다
      const pastOfOther =
        verbs.some(({ base, forms }) => forms.has("past") && base !== low) &&
        (low !== "lay" || next === "prep" || next === "p");
      if (plural && !pastOfOther && asVerb("base")) return;
      if (asVerb("past")) return;
      if (asVerb("pp")) return;
      if (asVerb("s")) return;
      if (before !== "noun" && asVerb("base")) return;
      if (asNoun() || asAdjective()) return;
    }
    if (before === "wh" || before === "that") {
      if (noun?.number === "pl" && !asVerb("s")) return void asNoun();
      if ((token.tag as Token["tag"]) === "verb") {
        // «that plants grow» — 뒤에 동사가 또 오면 명사다
        const after = word(i + 1) ?? "";
        if (
          noun &&
          verbReadings(after).length &&
          !nounReading(after) &&
          !ADJECTIVES.has(after)
        ) {
          token.form = undefined;
          token.base = undefined;
          return void asNoun();
        }
        return;
      }
      if (adjective && nextIsNominal()) return void asAdjective();
      if (asVerb("past") || asNoun() || asAdjective()) return;
      if (asVerb("base")) return;
    }
    // «dopamine rewards the process» — 낱말표에 없는 말 뒤라도 바로 뒤에 관사가 오면 동사다
    if (
      prev === "?" &&
      ["det", "poss", "obj", "it"].includes(next ?? "") &&
      asVerb("s")
    )
      return;
    if (clauseStart(before)) {
      if (low.endsWith("ing") && asVerb("ing")) return;
      if (adjective && nextIsNominal()) return void asAdjective();
      if (noun?.number === "pl" && asNoun()) return;
      if (before === "conj") {
        // «cut … and push» — 앞 동사와 같은 꼴이면 동사다
        const last = tokens
          .slice(0, i)
          .reverse()
          .find(({ tag: t, form }) => t === "verb" && form);
        if (
          last?.form &&
          verbs.some(({ forms }) => forms.has(last.form!)) &&
          (!noun ||
            next === "det" ||
            next === "poss" ||
            next === "obj" ||
            next === "it")
        )
          return void asVerb(last.form);
      }
      if (asNoun() || asAdjective() || finite()) return;
    }
    if (before === "verb") {
      if (asVerb("ing") && !noun) return;
      token.tag = "?";
      token.form = undefined;
      token.base = undefined;
      if (adjective && nextIsNominal()) return void asAdjective();
      if (low.endsWith("ing") && asVerb("ing")) return;
      if (asNoun() || asAdjective() || asVerb("pp")) return;
    }
    if (asAdverb() || asNoun() || asAdjective() || finite()) return;
  });
  return tokens;
}
const known = (low: string) =>
  CLOSED.has(low) ||
  !!nounReading(low) ||
  verbReadings(low).length > 0 ||
  ADJECTIVES.has(low) ||
  isAdverb(low);
