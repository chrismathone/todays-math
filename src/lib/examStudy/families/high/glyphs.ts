/**
 * 그림의 이름표에 실제로 찍히는 글자를 확인한다.
 *
 * 조판된 이름표는 `data-label`에 원문이 있고 글자는 `<path>`로 그려진다. 원문만 보면 글자 모양이
 * 지워지거나 바뀌어도 알 수 없다. 길이가 그림에만 있는 문항에서는 풀 수 없는 문항이 된다.
 * 그래서 글자의 차례, 모양, 놓인 자리를 원문과 견준다. 표에 없는 글자는 거절한다.
 */

/** MathJax가 그리는 글자 모양의 지문. 부호점마다 모양은 하나이다. */
const SHAPE: Record<string, string> = {
  "28": "633f553c", // (
  "29": "e09c42fb", // )
  "2C": "2d0c237d", // 좌표의 쉼표
  "30": "1c8713f5", // 0
  "31": "bb7e2260", // 1
  "32": "955ca567", // 2
  "33": "3becb77e", // 3
  "34": "634a07d7", // 4
  "35": "552d6089", // 5
  "36": "d42098ab", // 6
  "37": "c746fbab", // 7
  "38": "501c2509", // 8
  "39": "d39f91ce", // 9
  "3D": "fc360eea", // =
  "41": "28602ba7", // A
  "42": "835f2179", // B
  "43": "f81e74bc", // C
  "44": "afaa126f", // D
  "45": "a8de491b", // E
  "46": "4f306c7d", // F
  "47": "4219c779", // G
  // 공통수학2 의 점 이름(수선의 발 H, 중점 M, …). 2026-12-24 엔진으로 그려 지문을 떴다.
  "48": "022f214e", // H
  "49": "3ee58d18", // I
  "4A": "d0b982f5", // J
  "4B": "af551f1e", // K
  "4C": "cdffd509", // L
  "4D": "289d3f9b", // M
  "4E": "9c8c27b4", // N
  "4F": "8cfce929", // O
  "50": "db2fb34c", // P
  "51": "13d9f417", // Q
  "52": "a6df6f59", // R
  "53": "89128e59", // S
  "54": "7b73bda1", // T
  "55": "a2d27b66", // U
  "56": "69c6d582", // V
  "57": "bcb25e77", // W
  "58": "2aca98f9", // X
  "59": "5d90ba16", // Y
  "5A": "e9e9f108", // Z
  "2212": "8b47fd8b", // 빼기 부호
  // 집합의 이름(대응 그림 · 집합과 명제). 기울인 대문자
  "1D434": "15adc092", // 기울인 A
  "1D435": "1dbe50a7", // 기울인 B
  "1D436": "2ad20579", // 기울인 C
  "1D437": "e4fa4776", // 기울인 D
  "1D438": "3309770b", // 기울인 E
  "1D439": "4b3859ba", // 기울인 F
  "1D43A": "f3ae9c5c", // 기울인 G
  "1D43B": "ee4badfd", // 기울인 H
  "1D443": "848493ef", // 기울인 P
  "1D444": "2c5c7b37", // 기울인 Q
  "1D445": "9a0e4397", // 기울인 R
  "1D446": "4d9de289", // 기울인 S
  "1D447": "78193a07", // 기울인 T
  "1D448": "35ee613c", // 기울인 U
  "1D449": "47fb444f", // 기울인 V
  "1D44A": "b2b424b3", // 기울인 W
  "1D44B": "ac41e334", // 기울인 X
  "1D44C": "e58e10ff", // 기울인 Y
  "1D44D": "0eeaa3b1", // 기울인 Z
  "1D44E": "43bbb9f9", // 기울인 a
  "1D44F": "bd39f6b8", // 기울인 b
  "1D450": "67d78adc", // 기울인 c
  "1D451": "251a3b6d", // 기울인 d
  "1D452": "e5b78c2b", // 기울인 e
  "1D458": "1125a4a0", // 기울인 k
  "1D45A": "d4fe13a8", // 기울인 m
  "1D45B": "2164087d", // 기울인 n
  "1D45D": "f462de34", // 기울인 p
  "1D45E": "f2819fb8", // 기울인 q
  "1D45F": "d29e45bb", // 기울인 r
  "1D460": "47163f36", // 기울인 s
  "1D461": "a4a94e6c", // 기울인 t
  "1D462": "dc049824", // 기울인 u
  "1D463": "5b45048a", // 기울인 v
  "1D464": "6ad36ea6", // 기울인 w
  "1D453": "e691aa43", // 기울인 f
  "1D454": "72ff56f1", // 기울인 g
  "1D465": "7fcaed82", // 기울인 x
  "1D466": "1a3855f7", // 기울인 y
  "1D467": "45c5ddbd", // 기울인 z
};

/** FNV-1a. 뜻하지 않은 바뀜을 찾는 지문이다. */
function print(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++)
    h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, "0");
}
/** 부호점이 나타내는 글자. 기울인 글자는 보통 글자로 읽는다. */
function letter(code: string): string {
  const v = parseInt(code, 16);
  if (v === 0x2212) return "-";
  if (v >= 0x1d44e && v <= 0x1d467)
    return String.fromCharCode(97 + v - 0x1d44e);
  // 기울인 대문자(집합의 이름 X, Y, Z — 대응 그림)
  if (v >= 0x1d434 && v <= 0x1d44d)
    return String.fromCharCode(65 + v - 0x1d434);
  return String.fromCodePoint(v);
}
const attr = (tag: string, name: string) =>
  new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? "";
const near = (a: number, b: number, e = 0.01) => Math.abs(a - b) <= e;

/** 이름표마다 찍힌 글자가 원문과 같은지 본다. 조판되지 않은 `<text>`는 보지 않는다. */
export function glyphFaults(svg: string): string[] {
  const out: string[] = [];
  for (const part of svg.split("<g data-label=").slice(1)) {
    const text = /^"([^"]*)"/.exec(part)?.[1] ?? "";
    const tag = part.slice(0, part.indexOf(">"));
    const [x, base, size, width] = [
      "data-x",
      "data-base",
      "data-fs",
      "data-w",
    ].map((k) => Number(attr(tag, k)));
    const anchor = attr(tag, "data-anchor");
    const left =
      anchor === "start" ? x : anchor === "end" ? x - width : x - width / 2;
    const move = /^translate\(([\d.-]+) ([\d.-]+)\) scale\(([\d.]+)\)$/.exec(
      attr(tag, "transform"),
    );
    if (
      !move ||
      !near(Number(move[1]), left) ||
      !near(Number(move[2]), base) ||
      !near(Number(move[3]) * 1000, size)
    )
      out.push(`이름표가 적힌 자리에 있지 않습니다. ${text}`);
    const all = [
      ...part.matchAll(/<path data-c="([0-9A-F]+)" d="([^"]*)"([^>]*)>/g),
    ];
    // 치수선의 수는 흰 테두리와 글자를 차례로 한 번씩 그린다. 둘이 같아야 하고 뒤의 것이 글자이다.
    const halo = attr(tag, "data-halo") !== "";
    const glyphs = halo ? all.slice(all.length / 2) : all;
    if (
      halo &&
      (all.length % 2 ||
        glyphs.some((g, i) => g[0] !== all[i][0]) ||
        !/<g fill="#111111" stroke="none"/.test(part))
    )
      out.push(`이름표의 테두리와 글자가 다릅니다. ${text}`);
    if (
      glyphs.map((g) => letter(g[1])).join("") !==
      text.replace(/\\mathrm|[${}\s]/g, "")
    )
      out.push(`이름표의 글자가 빠졌거나 다릅니다. ${text}`);
    if (glyphs.some((g) => SHAPE[g[1]] !== print(g[2])))
      out.push(`이름표의 글자 모양이 다릅니다. ${text}`);
    // 숫자만 있는 이름표는 글자가 한 줄에 같은 간격으로 놓인다.
    if (/^\$\d+\$$/.test(text)) {
      const step = ((width / size) * 1000) / glyphs.length;
      if (
        glyphs.some((g, i) => {
          const at = /^translate\(([\d.-]+),0\)$/.exec(attr(g[3], "transform"));
          return !near(at ? Number(at[1]) : 0, i * step, 1) || (i > 0 && !at);
        })
      )
        out.push(`이름표의 글자 간격이 다릅니다. ${text}`);
    }
  }
  return out;
}
