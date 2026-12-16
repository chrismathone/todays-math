/**
 * 문자열 안의 LaTeX 역슬래시가 **JS 에 먹히는** 것을 커밋 때 막는다 (2026-12-16).
 *
 *   "$\mathrm{OPR}$"  → JS 는 `\m` 을 `m` 으로 읽는다 → `$mathrm{OPR}$` 이 DB 에 실렸다(20문항).
 *   "$2\times3$"      → `\t` 는 TAB 이다 → `$2<TAB>imes3$`.
 *
 * 같은 파일의 다른 줄은 m`…`(String.raw) 이나 "\\mathrm" 으로 바르게 썼다 — 한 줄만 따옴표로 쓰면
 * 눈으로는 안 보인다. ESLint 의 `no-useless-escape` 는 저장소 전체에서 298건(대부분 AI 지시문의
 * `\-` · `\.`)이 울어 켤 수 없어, **글자 앞의 역슬래시**와 **수식 명령이 되는 제어문자**만 본다.
 * 정규식 · 꼬리표 붙은 템플릿(String.raw 등)은 보지 않는다 — 거기서는 역슬래시가 살아남는다.
 */

/** `\` + 글자인데 JS 이스케이프가 아니다 — 역슬래시가 사라진다. */
const EATEN = /\\(?![nrtbfvux0-9'"`\\\n\r$])[A-Za-z]/;
/** JS 이스케이프가 제어문자를 만들고, 뒤따르는 글자가 수식 명령 이름을 마저 채운다. */
const CONTROL =
  /\\(?:t(?:imes|heta|ext|riangle|frac|an|o)|f(?:rac|rown|orall)|v(?:ec|arphi)|b(?:eta|ar|egin|ecause|inom)|r(?:ightarrow|ight|ho)|n(?:eq|e|otin|ot|abla|eg))(?![A-Za-z])/;

function findIn(raw) {
  const text = raw.replace(/\\\\/g, "");
  const eaten = EATEN.exec(text);
  if (eaten) return { kind: "eaten", near: eaten[0] };
  const control = CONTROL.exec(text);
  if (control) return { kind: "control", near: control[0] };
  return null;
}

/** @type {import("eslint").ESLint.Plugin} */
const plugin = {
  meta: { name: "latex" },
  rules: {
    "no-eaten-backslash": {
      meta: {
        type: "problem",
        docs: {
          description:
            "문자열 안의 LaTeX 역슬래시가 JS 이스케이프로 먹히는 것을 막는다.",
        },
        schema: [],
        messages: {
          eaten:
            "역슬래시가 사라진다({{near}}) — \"\\\\{{rest}}\" 로 쓰거나 String.raw(m`…`) 로 쓴다.",
          control:
            "{{near}} 는 제어문자가 된다 — \"\\\\{{rest}}\" 로 쓰거나 String.raw(m`…`) 로 쓴다.",
        },
      },
      create(context) {
        const report = (node, raw) => {
          const hit = findIn(raw);
          if (!hit) return;
          context.report({
            node,
            messageId: hit.kind,
            data: { near: hit.near, rest: hit.near.slice(1) },
          });
        };
        return {
          Literal(node) {
            if (typeof node.value === "string") report(node, node.raw.slice(1, -1));
          },
          TemplateLiteral(node) {
            if (node.parent?.type === "TaggedTemplateExpression") return;
            for (const quasi of node.quasis) report(quasi, quasi.value.raw);
          },
        };
      },
    },
  },
};

export default plugin;
