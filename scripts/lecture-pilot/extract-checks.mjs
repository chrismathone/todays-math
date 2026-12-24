#!/usr/bin/env node
// 추출 초안은 표준 출력으로 보낸다. 이미 검수 중인 원천 파일은 덮어쓰지 않는다.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";
import { require as tsRequire } from "tsx/cjs/api";
import { applyTextbookSupplements } from "./check-textbook-supplements.mjs";
import player from "./player/player.js";

const { CURRICULUM_UNITS } = tsRequire("../../prisma/seed-data/units.ts", import.meta.url);
const { buildUnitCodePrefixes } = tsRequire("../../src/lib/problemCode.ts", import.meta.url);
const units = buildUnitCodePrefixes(CURRICULUM_UNITS);
const pilotRoot = new URL("./", import.meta.url);
const checkRoot = new URL("checks/", pilotRoot);
const figureTool = fileURLToPath(new URL("../figure/render_spec.py", pilotRoot));
const boardFigureTool = fileURLToPath(new URL("render-check-figure.py", pilotRoot));
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const numberPattern = /^(\d+)([.)])(?:\s+|(?=[가-힣$]))/u;
const drawingTypes = new Set(["axes", "axis", "line", "path", "dash", "dot", "label",
  "arc", "poly", "polygon", "rect", "circleShape", "plot", "ellipse", "grid", "svg",
  "pt", "rightangle", "hatch", "table", "cell"]);
const boardCommands = { f: "frac", o: "overline", r: "sqrt", d: "dot",
  a: "overrightarrow", l: "overleftrightarrow", h: "overgroup" };

export const normalize = (text) => text.replace(/\s+/gu, " ").trim();

export function boardLatex(text) {
  return text.replace(/\\([fordalh])(?=\{)/gu, (_, command) => "\\" + boardCommands[command]);
}

function plain(node) {
  if (node.nodeType === 3) return node.nodeValue;
  const tag = node.localName;
  if (tag === "br") return " ";
  if (tag && !["p", "div", "span", "sup", "sub", "b", "i", "strong", "em", "u", "td", "th"].includes(tag)) {
    throw new Error(`확인 면에서 따로 옮겨야 할 표시 <${tag}>`);
  }
  const content = [...node.childNodes].map(plain).join("");
  if (tag === "sup" || tag === "sub") return `<${tag}>${content}</${tag}>`;
  if (tag === "p" || tag === "div") return ` ${content} `;
  return content;
}

function digest(value) {
  return createHash("sha256").update(value).digest("hex");
}

function canonical(value) {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object") {
    return "{" + Object.keys(value).sort().map((key) =>
      JSON.stringify(key) + ":" + canonical(value[key])).join(",") + "}";
  }
  return JSON.stringify(value);
}

const hashObject = (value) => digest(canonical(value));
const normalizedText = (node) => normalize(boardLatex(plain(node)));

function tableRows(table) {
  return [...table.rows].map((row) => [...row.cells].map((cell) => ({
    markdown: normalizedText(cell),
    ...(cell.rowSpan !== 1 ? { rowSpan: cell.rowSpan } : {}),
    ...(cell.colSpan !== 1 ? { colSpan: cell.colSpan } : {}),
    ...(cell.localName === "th" ? { heading: true } : {}),
  })));
}

function blockParts(html) {
  const fragment = JSDOM.fragment(html);
  const tables = [...fragment.querySelectorAll("table")];
  if (tables.length) {
    if (tables.length !== 1 || tables[0].parentNode !== fragment ||
        [...fragment.childNodes].some((node) => node !== tables[0] && node.textContent.trim())) {
      throw new Error("발문과 표가 같은 블록에 있어 자료 범위를 확인해야 합니다.");
    }
    return [{ rows: tableRows(tables[0]) }];
  }
  const nodes = [...fragment.childNodes];
  const separate = nodes.filter((node) => node.nodeType === 1 &&
    node.id && numberPattern.test(normalizedText(node)));
  if (separate.length > 1) {
    return nodes.flatMap((node) => {
      const text = normalizedText(node);
      return text ? [{ text, anchors: node.id ? [node.id] : [] }] : [];
    });
  }
  return [{ text: normalizedText(fragment), anchors: [...fragment.querySelectorAll("[id]")].map((node) => node.id) }];
}

function splitChoices(markdown) {
  // 독립된 보기 표지가 나오는 경우만 구조화한다. 식의 번호 ① 등은 발문에 남긴다.
  const marks = [...markdown.matchAll(new RegExp(`([①-⑳]|(?:^|(?<=\\s))[ㄱ-ㅎ][.)])\\s*`, "gu"))];
  if (!marks.length) return { prompt: markdown, choices: [] };
  const first = marks.findIndex((match) => {
    const head = markdown.slice(0, match.index).trim();
    return /(?:[.?!)]|<보기>|보기\s*[:：])$/u.test(head);
  });
  if (first < 0 || marks.length - first < 2) {
    return { prompt: markdown, choices: [], unresolvedChoiceLayout: true };
  }
  const choices = marks.slice(first).map((match, index, tail) => ({
    label: match[1],
    markdown: normalize(markdown.slice(match.index + match[0].length, tail[index + 1]?.index)),
  }));
  if (choices.some((choice) => !choice.markdown) ||
      new Set(choices.map((choice) => choice.label)).size !== choices.length) {
    return { prompt: markdown, choices: [], unresolvedChoiceLayout: true };
  }
  return { prompt: markdown.slice(0, marks[first].index).trim(), choices };
}

function configuredChoices(problem, config, pages) {
  const { text, ...rest } = problem;
  if (!config) return { ...rest, ...splitChoices(text) };
  if (config.mode === "equation-labels") return { ...rest, prompt: text, choices: [] };
  if (config.mode === "reuse") return { ...rest, prompt: text, choices: [], choiceSourceOrdinal: config.ordinal };
  let list;
  let prompt;
  if (config.mode === "list") {
    const item = pages.find((page) => page.screen === config.screen)?.blocks[config.block];
    assert(item && problem.source.blocks.some((b) => b.screen === config.screen && b.block === config.block),
      "보기 위치와 문항이 맞지 않습니다.");
    const fragment = JSDOM.fragment(item.html);
    const node = config.anchor ? fragment.getElementById(config.anchor) : fragment;
    assert(node, "보기 표지를 찾지 못했습니다.");
    list = normalizedText(node);
    assert(text.endsWith(list), "보기 뒤에 추가 발문이 있습니다.");
    prompt = text.slice(0, -list.length).trim();
  } else {
    assert.equal(config.mode, "inline", "보기 구분 방식을 확인하세요.");
    const boundary = text.indexOf(config.before);
    assert(boundary > 0, "문장 속 보기와 발문의 경계를 찾지 못했습니다.");
    list = text.slice(0, boundary);
    prompt = text;
  }
  // 수식 안 쉼표는 좌표처럼 보기 자체의 일부다.
  const choices = [];
  let inMath = false;
  let start = 0;
  for (let i = 0; i <= list.length; i++) {
    if (list[i] === "$" && list[i - 1] !== "\\") inMath = !inMath;
    if (i === list.length || list[i] === "," && !inMath) {
      choices.push({ label: null, markdown: normalize(list.slice(start, i)) });
      start = i + 1;
    }
  }
  assert(!inMath && choices.length > 1 && choices.every((choice) => choice.markdown), "보기 목록을 확인하세요.");
  return { ...rest, prompt, choices, ...(config.mode === "inline" ? { choicePresentation: "inline" } : {}) };
}

function readFaces(lesson, scope) {
  const pages = lesson.pages.filter((page) => page.badge === "Q");
  assert(pages.length, "확인 문제 면을 찾지 못했습니다.");
  const problems = [];
  const sharedMaterials = [];
  const materialHeaders = new Map();
  const special = [...(scope.headers ?? []), ...(scope.omit ?? [])];
  const pending = new Set(special);
  if (scope.unnumbered) pending.add(scope.unnumbered);
  for (const page of pages) {
    let current;
    let material;
    for (const [block, item] of page.blocks.entries()) {
      assert(typeof item.html === "string", `${page.screen}면 블록 ${block}에 읽지 못한 자료가 있습니다.`);
      for (const part of blockParts(item.html)) {
        if (part.rows) {
          assert(!current, `${page.screen}면 블록 ${block}의 표를 읽는 문항을 지정해야 합니다.`);
          material = { id: `table-${sharedMaterials.length + 1}`, kind: "table",
            rows: part.rows, problemNumbers: [], source: { screen: page.screen, block } };
          sharedMaterials.push(material);
          continue;
        }
        if (!part.text) continue;
        const number = part.text.match(numberPattern);
        const location = { screen: page.screen, block, anchors: part.anchors };
        const rule = special.find((entry) => entry.screen === page.screen && entry.block === block);
        if (rule) {
          assert(!number && pending.delete(rule), "공통 지시·제외 블록의 발문 범위가 달라졌습니다.");
          if (rule.kind === "instruction" || rule.kind === "data") {
            if (rule.kind === "data") {
              assert(current?.ordinal === rule.problems[0], "공유 자료의 첫 문항 위치가 바뀌었습니다.");
              current.source.blocks.push(location);
            }
            sharedMaterials.push({ id: `${rule.kind}-${sharedMaterials.length + 1}`, kind: rule.kind,
              markdown: part.text, problemNumbers: rule.problems, source: location });
          } else if (rule.kind === "figure-caption" || rule.kind === "table-caption") {
            assert(!materialHeaders.has(rule.kind), "공유 자료 제목이 여러 번 지정됐습니다.");
            materialHeaders.set(rule.kind, { markdown: part.text, problemNumbers: rule.problems, source: location });
          } else {
            assert(rule.reason, "공통 지시 또는 제외 사유가 비어 있습니다.");
          }
          continue;
        }
        const unnumbered = scope.unnumbered?.screen === page.screen && scope.unnumbered.block === block;
        if (number || unnumbered) {
          if (unnumbered) assert(!number && pending.delete(scope.unnumbered), "번호 없는 문항에 표시 번호가 생겼습니다.");
          const ordinal = number ? Number(number[1]) : 1;
          assert(ordinal === problems.length + 1, `${page.screen}면 블록 ${block}의 표시 번호 범위를 확인하세요.`);
          current = { ordinal, displayNumber: number ? number[1] + number[2] : null, text: part.text.slice(number?.[0].length ?? 0),
            sharedMaterialIds: material ? [material.id] : [], source: { blocks: [location] } };
          material?.problemNumbers.push(ordinal);
          problems.push(current);
        } else {
          assert(current, `${page.screen}면 블록 ${block}의 공통 발문 또는 번호 없는 발문을 구분해야 합니다.`);
          current.text += " " + part.text;
          current.source.blocks.push(location);
        }
      }
    }
  }
  assert(problems.length && sharedMaterials.every((material) => material.problemNumbers.length), "발문 또는 공유 자료의 연결이 비어 있습니다.");
  assert(pending.size === 0, "지정한 발문 범위에 칠판 블록이 없습니다.");
  assert(!scope.unnumbered || problems.length === 1, "번호 없는 확인 문제가 단일 문항이 아닙니다.");
  const tableCaption = materialHeaders.get("table-caption");
  if (tableCaption) {
    const table = sharedMaterials.find((entry) => entry.kind === "table");
    assert.deepEqual(table?.problemNumbers, tableCaption.problemNumbers, "표 제목과 읽는 문항의 범위가 다릅니다.");
    table.caption = tableCaption;
  }
  for (const material of sharedMaterials.filter((item) => ["instruction", "data"].includes(item.kind))) {
    linkMaterial(problems, material);
  }
  for (const ordinal of Object.keys(scope.choices ?? {})) assert(problems[ordinal - 1], "보기로 지정한 문항이 없습니다.");
  return { problems: problems.map((q) => configuredChoices(q, scope.choices?.[q.ordinal], pages)),
    sharedMaterials, figureCaption: materialHeaders.get("figure-caption") };
}

function linkMaterial(problems, material) {
  for (const ordinal of material.problemNumbers) {
    const q = problems[ordinal - 1];
    assert(q && !q.sharedMaterialIds.includes(material.id), "공유 자료의 문항 참조를 확인하세요.");
    q.sharedMaterialIds.push(material.id);
  }
}

function conclusionText(action) {
  if (action.type !== "write" || typeof action.text !== "string") return "";
  const match = action.text.match(/(?:^|[\s,，])∴[^∴]*$/u);
  const text = match?.[0].replace(/^[\s,，]+/u, "") ?? "";
  return text.length > 1 ? text.trim() : "";
}

function questionAtUnderline(action, screen, byAnchor, current) {
  if (action.type !== "underline" || typeof action.target !== "string") return undefined;
  const owner = byAnchor.get(`${screen}:${action.target.slice(1)}`);
  if (owner && !action.until && current?.choiceSourceOrdinal === owner.ordinal) return current;
  return owner;
}

function readActions(lesson, problems) {
  const faces = new Set(lesson.pages.filter((page) => page.badge === "Q").map((page) => page.screen));
  const byAnchor = new Map();
  for (const q of problems) {
    q.source.readMarkers = [];
    q.answerCandidates = [];
    q.writingEvidence = [];
    for (const block of q.source.blocks) {
      for (const anchor of block.anchors) byAnchor.set(`${block.screen}:${anchor}`, q);
    }
  }
  const drawingEvidence = [];
  const writes = new Map();
  let screen;
  let question;
  for (const [segment, seg] of lesson.segments.entries()) {
    if (seg.screen !== undefined && screen !== seg.screen) {
      screen = seg.screen;
      question = undefined;
      writes.clear();
    }
    if (!faces.has(screen)) continue;
    const markers = Array.from((seg.say ?? "").matchAll(/\[\[([^\]]+)\]\]/gu), (match) => match[1]);
    const actions = Object.entries(seg.actions ?? {}).sort(([a], [b]) => {
      const position = (mark) => {
        const index = markers.indexOf(mark);
        return index === -1 ? Number.MAX_SAFE_INTEGER : index;
      };
      return position(a) - position(b);
    });
    const ordered = actions.flatMap(([, list]) => list);
    const firstRead = ordered.findIndex((action) => questionAtUnderline(action, screen, byAnchor, question));
    // 축처럼 발문 읽기 전에 그린 그림을 연결하되, 먼저 쓴 답은 앞 문항에 둔다.
    if (firstRead >= 0 && (!question || !ordered.slice(0, firstRead).some(conclusionText))) {
      question = questionAtUnderline(ordered[firstRead], screen, byAnchor, question);
    }
    for (const [marker, list] of actions) {
      for (const [index, action] of list.entries()) {
        const location = { screen, segment, marker, action: index };
        if (action.type === "underline" && typeof action.target === "string") {
          const target = questionAtUnderline(action, screen, byAnchor, question);
          if (target) {
            question = target;
            question.source.readMarkers.push({ ...location, target: action.target, until: action.until ?? null });
          }
        } else if (action.type === "write" && typeof action.text === "string") {
          writes.set(action.id, { question, text: action.text });
          question?.writingEvidence.push({ latex: boardLatex(action.text.trim()), source: { ...location, ref: action.id } });
          const conclusion = conclusionText(action);
          if (question && conclusion) {
            question.answerCandidates.push({ kind: "therefore", latex: boardLatex(conclusion),
              source: { ...location, ref: action.id } });
          }
        } else if (action.type === "circle" && typeof action.target?.ref === "string") {
          const write = writes.get(action.target.ref);
          if (write?.question) {
            const { ref, from, to } = action.target;
            const text = Number.isInteger(from) && Number.isInteger(to)
              ? player.boardGlyphText(write.text, from, to) : write.text;
            if (text.trim()) write.question.answerCandidates.push({ kind: "ring", latex: boardLatex(text.trim()),
              source: { ...location, ref, from, to } });
          }
        } else if (drawingTypes.has(action.type) || action.type === "circle" && !action.target) {
          const ordinal = question?.ordinal ?? null;
          drawingEvidence.push({ ordinal, source: location, data: action });
        }
      }
    }
  }
  return drawingEvidence;
}

function linkAnswerContinuations(problems, continuations) {
  for (const [ordinal, { segment, first, next }] of Object.entries(continuations ?? {})) {
    const q = problems[Number(ordinal) - 1];
    const answer = q?.answerCandidates.find(({ kind, source }) =>
      kind === "therefore" && source.segment === segment && source.ref === first);
    const firstLine = q?.writingEvidence.findIndex(({ source }) => source.segment === segment && source.ref === first);
    const continuation = q?.writingEvidence[firstLine + 1];
    assert(answer && firstLine >= 0 && continuation?.source.segment === segment &&
      continuation.source.ref === next && /[,，]$/u.test(answer.latex),
    `${ordinal}번 이어 쓰는 답의 판서 범위가 달라졌습니다.`);
    answer.latex += " " + continuation.latex;
    answer.continuationSources = [continuation.source];
  }
}

function revisionContent(file) {
  return {
    lecture: file.lecture,
    problems: file.problems.map(({ ordinal, displayNumber, prompt, choices, sharedMaterialIds, choiceSourceOrdinal, choicePresentation }) => ({
      ordinal, displayNumber, prompt: normalize(boardLatex(prompt)),
      choices: choices.map(({ label, markdown }) => ({ label, markdown: normalize(boardLatex(markdown)) })),
      sharedMaterialIds,
      ...(choiceSourceOrdinal !== undefined ? { choiceSourceOrdinal } : {}),
      ...(choicePresentation !== undefined ? { choicePresentation } : {}),
      ...(choices.some((choice) => choice.figureId) ? { choiceFigureIds: choices.map((choice) => choice.figureId ?? null) } : {}),
    })),
    sharedMaterials: file.sharedMaterials.map(({ id, kind, problemNumbers, rows, markdown, figure, caption }) => ({
      id, kind, problemNumbers,
      ...(rows ? { rows: rows.map((row) => row.map((cell) => ({ ...cell, markdown: normalize(boardLatex(cell.markdown)) }))) } : {}),
      ...(markdown !== undefined ? { markdown: normalize(markdown) } : {}),
      ...(figure ? { figureId: figure.id } : {}),
      ...(caption ? { caption: normalize(caption.markdown) } : {}),
    })),
    drawingEvidence: file.drawingEvidence.map(({ source, data }) => ({ screen: source.screen, data })),
    ...(file.structure ? { structure: file.structure, studentFigures: figuresOf(file).map(figureInput) } : {}),
  };
}

function getScope(id) {
  const file = new URL(`_scope/${id}.json`, checkRoot);
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
}

function figureInput(figure) {
  const { widthPx, heightPx, sha256, svg, ...input } = figure;
  return input;
}

function figuresOf(file) {
  return [...file.problems.flatMap((q) => q.figures),
    ...file.sharedMaterials.flatMap((material) => material.figure ? [material.figure] : [])];
}

function boardActionsAt(lesson, actions, tag) {
  return actions.flatMap(({ segment, marker, from, to }) => {
    const list = lesson.segments[segment]?.actions?.[marker];
    assert(list?.length && (from === undefined || (from >= 0 && to >= from && to < list.length)),
      `${tag} 그림의 정본 동작 범위가 달라졌습니다.`);
    return from === undefined ? list : list.slice(from, to + 1);
  }).filter((action) => action.type !== "underline");
}

function assignFigures(lesson, draft, scope, caption) {
  for (const configured of scope.figures ?? []) {
    const { problems, tag, altText, actions, widthMm, choice } = configured;
    assert(problems.length && problems.every((ordinal) => draft.problems[ordinal - 1]), "그림이 참조한 문항이 없습니다.");
    const boardActions = boardActionsAt(lesson, actions, tag);
    assert(boardActions.length && boardActions.every((action) => drawingTypes.has(action.type) || action.type === "write"),
      `${tag} 그림에 풀이 표시나 지원하지 않는 동작이 있습니다.`);
    const figure = {
      id: `lecture:${lesson.id}:figure:${tag}`, role: "prompt", choiceIndex: choice?.index ?? 0,
      sourceWidthMm: widthMm, altText, source: { kind: "board-actions", actions },
      spec: { version: "board-check-1", actions: boardActions },
    };
    if (problems.length > 1) {
      assert(!choice, "공유 그림을 보기 한 칸에 연결할 수 없습니다.");
      const material = { id: `figure-${tag}`, kind: "figure", problemNumbers: problems, figure,
        ...(caption && problems.every((ordinal) => caption.problemNumbers.includes(ordinal)) &&
          problems.length === caption.problemNumbers.length ? { caption } : {}) };
      draft.sharedMaterials.push(material);
      linkMaterial(draft.problems, material);
    } else {
      const q = draft.problems[problems[0] - 1];
      q.figures.push(figure);
      if (choice) {
        assert.equal(choice.index, q.choices.length + 1, "그림 보기 번호가 순서와 다릅니다.");
        q.choices.push({ label: choice.label, markdown: "", figureId: figure.id });
      }
    }
  }
  assert(!caption || draft.sharedMaterials.some((material) => material.kind === "figure" && material.caption),
    "그림 제목에 연결할 공유 그림을 찾지 못했습니다.");
}

export function buildDraft(lesson, { scope, renderFigures = false } = {}) {
  assert(idPattern.test(lesson.id), "강의 ID를 확인하세요.");
  scope ??= getScope(lesson.id);
  const candidates = units.filter((unit) =>
    unit.grade === lesson.grade && unit.chapter === lesson.chapter && unit.section === lesson.section);
  assert.equal(candidates.length, 1, "시드에서 학년·대단원·차시명으로 차시 한 건을 찾을 수 없습니다.");
  const { problems, sharedMaterials, figureCaption } = readFaces(lesson, scope);
  const drawingEvidence = readActions(lesson, problems);
  linkAnswerContinuations(problems, scope.answerContinuations);
  const draft = {
    schemaVersion: 1,
    lecture: { id: lesson.id, unitCode: candidates[0].prefix, grade: lesson.grade,
      chapter: lesson.chapter, section: lesson.section },
    sourceRevision: null,
    editionRevision: null,
    video: { registrationJobId: `lecture-pilot:${lesson.id}`, conceptLectureId: null, assetRevision: null, sourceRevision: null },
    review: { status: "needs-independent-review", reviewedBy: null, reviewedEditionRevision: null },
    sharedMaterials,
    drawingEvidence,
    problems: problems.map((problem) => ({
      ...problem,
      id: `lecture:${lesson.id}:${problem.ordinal}`,
      externalId: null,
      questionType: null,
      problemType: null,
      difficulty: null,
      figures: [],
      answer: null,
      solution: null,
      answerFigures: [],
      verification: [],
    })),
  };
  if (Object.keys(scope).length) {
    draft.structure = { scopeRevision: hashObject(scope), ...(scope.omit ? { omittedBlocks: scope.omit } : {}) };
    assignFigures(lesson, draft, scope, figureCaption);
  }
  for (const q of draft.problems) {
    if (q.choiceSourceOrdinal !== undefined) {
      assert(q.choiceSourceOrdinal > 0 && q.choiceSourceOrdinal < q.ordinal &&
        draft.problems[q.choiceSourceOrdinal - 1]?.choices.length, "재사용할 보기를 찾지 못했습니다.");
    }
  }
  // 영상은 정본에서 꺼낸 지문으로 대조하고 교재 보충은 수록 판에만 넣는다.
  draft.sourceRevision = hashObject(revisionContent(draft));
  applyTextbookSupplements(draft, lesson, linkMaterial);
  if (renderFigures) for (const figure of figuresOf(draft)) Object.assign(figure, renderBoardAsset(figure.spec));
  return draft;
}

export function renderPrintFigure(spec) {
  const tool = spec.version === "board-check-1" ? boardFigureTool : figureTool;
  const output = execFileSync(process.env.PYTHON_BIN ?? "python3", ["-B", tool], {
    input: JSON.stringify(spec), encoding: "utf8", timeout: 15000,
  });
  const { svg, error } = JSON.parse(output);
  assert(svg?.startsWith("<svg"), error ?? "도형 엔진이 SVG를 만들지 못했습니다.");
  return { svg, sha256: digest(svg) };
}

function renderBoardAsset(spec) {
  const rendered = renderPrintFigure(spec);
  const box = rendered.svg.match(/viewBox="([^"]+)"/u)?.[1].split(/[ ,]+/u).map(Number);
  assert(box?.length === 4 && box.every(Number.isFinite), "칠판 그림의 표시 영역이 없습니다.");
  return { ...rendered, widthPx: Math.ceil(box[2]), heightPx: Math.ceil(box[3]) };
}

function assertBoardAsset(figure, verifyFigures) {
  assert.equal(figure.sha256, digest(figure.svg), "그림 SVG 지문이 다릅니다.");
  if (verifyFigures) {
    const { svg, sha256, widthPx, heightPx } = figure;
    assert.deepEqual({ svg, sha256, widthPx, heightPx }, renderBoardAsset(figure.spec),
      "그림 엔진 입력과 SVG가 다릅니다. 엔진을 바꿨다면 scripts/import/lectureChecks/rebakeFigures.ts 로 다시 구우세요.");
  }
}

export function coordinatePrintSpec(evidence, source, role) {
  const inSegment = evidence.filter((entry) => entry.source.screen === source.screen &&
    entry.source.segment === source.segment && entry.ordinal === source.ordinal);
  const base = inSegment.filter((entry) => entry.source.marker === source.axesMarker);
  const axes = base.find(({ data }) => data.type === "axes" && data.id === source.axesId)?.data;
  assert(axes && axes.xl === "x" && axes.yl === "y" && axes.sx === axes.sy, "좌표 그림의 축 조건을 확인하세요.");
  const ticks = base.map(({ data }) => data).filter((data) => data.type === "label" && data.axes === axes.id);
  assert(ticks.length, "좌표 그림에 눈금 표지가 없습니다.");
  const segments = ticks.map(({ x, y }) => x === 0
    ? { from: [-0.14, y], to: [0.14, y] }
    : { from: [x, -0.14], to: [x, 0.14] });
  // 점선 없는 인쇄용 그림의 눈금 글자는 가로축 아래, 세로축 왼쪽에 둔다.
  const labels = ticks.map(({ x, y, text }) => ({
    at: [x, y], text, size: 13, dx: x === 0 ? -19 : 0, dy: x === 0 ? 4 : 19,
  }));
  if (axes.o !== false) labels.push({ at: [0, 0], text: "O", size: 15, dx: -9, dy: 16 });
  const spec = { version: "graph-1", width: 360, height: 360, axes: true,
    xRange: [axes.xmin, axes.xmax], yRange: [axes.ymin, axes.ymax], segments, labels };
  if (role === "prompt") return spec;
  const drawnAnswer = inSegment.filter((entry) => source.answerMarkers.includes(entry.source.marker) &&
    entry.data.axes === axes.id).map(({ data }) => data);
  const points = drawnAnswer.filter((data) => data.type === "dot").map(({ x, y }) => ({ at: [x, y], radius: 4 }));
  const names = drawnAnswer.filter((data) => data.type === "label");
  assert(points.length && points.length === names.length && points.every(({ at: [x, y] }) =>
    names.filter((name) => name.x === x && name.y === y).length === 1), "정답 점과 이름의 좌표가 다릅니다.");
  spec.points = points;
  spec.labels.push(...names.map(({ text, x, y, dx, dy }) =>
    ({ at: [x, y], text, size: 18, dx: Math.sign(dx) * 14, dy: Math.sign(dy) * 13 })));
  return spec;
}

export function coordinateTeacherOverlay(promptSvg, answerSvg) {
  const prompt = JSDOM.fragment(promptSvg).firstElementChild;
  const answer = JSDOM.fragment(answerSvg).firstElementChild;
  const frame = prompt.getAttribute("viewBox");
  assert(frame && frame === answer.getAttribute("viewBox"), "교사용 답 그림과 학생 그림의 틀이 다릅니다.");
  const promptNodes = [...prompt.children].map((node) => node.outerHTML);
  const answerNodes = [...answer.children];
  assert(promptNodes.every((html) => answerNodes.some((node) => node.outerHTML === html)),
    "정답 그림이 학생용 축을 바꿨습니다.");
  for (const node of answerNodes) {
    if (promptNodes.includes(node.outerHTML)) node.remove();
    else {
      assert(["circle", "text", "path"].includes(node.localName), "교사용 답 그림에 점·이름 외의 요소가 있습니다.");
      node.setAttribute("fill", "#8A3B12");
    }
  }
  assert(answer.children.length > 0, "교사용 답 그림에 새 요소가 없습니다.");
  const svg = answer.outerHTML;
  return { svg, sha256: digest(svg) };
}

function editionContent(file) {
  return {
    sourceRevision: file.sourceRevision,
    ...(file.textbookSupplements ? { textbookSupplements: file.textbookSupplements } : {}),
    problems: file.problems.map((q) => ({
      id: q.id, questionType: q.questionType, problemType: q.problemType,
      difficulty: q.difficulty, figures: q.figures, answer: q.answer,
      solution: q.solution, answerFigures: q.answerFigures, boardSolutionRevision: solutionHash(q),
    })),
  };
}

const solutionHash = (q) => hashObject(q.writingEvidence.map(({ latex }) => normalize(latex)));

export function assignEdition(file) {
  file.editionRevision = hashObject(editionContent(file));
  for (const q of file.problems) q.externalId = `${q.id}:${file.editionRevision.slice(0, 24)}`;
}

export function assertMatches(file, lesson, { verifyFigures = false } = {}) {
  const fresh = buildDraft(lesson);
  assert.equal(file.schemaVersion, fresh.schemaVersion, "원천 형식 판을 확인하세요.");
  assert.deepEqual(file.textbookSupplements, fresh.textbookSupplements, "선언한 교재 보충과 근거가 다릅니다.");
  const actual = revisionContent(file);
  const expected = revisionContent(fresh);
  assert.deepEqual(actual.lecture, expected.lecture, "강의와 차시가 다릅니다.");
  assert.deepEqual(actual.problems, expected.problems, "발문·표시 번호·보기 또는 공유 자료 연결이 다릅니다.");
  assert.deepEqual(actual.sharedMaterials, expected.sharedMaterials, "공유 표의 칸 또는 읽는 문항이 다릅니다.");
  const supplementMaterials = (draft) => draft.sharedMaterials.filter(({ source }) => source?.kind === "textbook-supplement");
  assert.deepEqual(supplementMaterials(file), supplementMaterials(fresh), "교재 보충의 공유 자료 내용이나 줄이 다릅니다.");
  assert.deepEqual(actual.drawingEvidence, expected.drawingEvidence, "정본 그림 판서의 조건이 다릅니다.");
  assert.deepEqual(actual.structure, expected.structure, "수동으로 지정한 확인 문제 범위가 다릅니다.");
  assert.deepEqual(actual.studentFigures, expected.studentFigures, "학생 그림의 정본 동작 또는 문항·보기 연결이 다릅니다.");
  assert.equal(file.sourceRevision, fresh.sourceRevision, "확인 면 지문이 다릅니다.");
  assert.equal(file.video.registrationJobId, fresh.video.registrationJobId, "영상 등록 일감 ID가 다릅니다.");
  assert(file.video.sourceRevision === null || file.video.sourceRevision === file.sourceRevision,
    "영상이 가리키는 확인 면의 판이 다릅니다.");
  if (file.editionRevision === null) {
    assert.equal(file.review.status, "needs-independent-review", "구조 초안은 독립 검수를 기다리는 상태여야 합니다.");
    for (const [index, q] of file.problems.entries()) {
      const original = fresh.problems[index];
      assert(q.answer === null && q.solution === null && q.externalId === null && !q.answerFigures.length,
        `${q.ordinal}번의 구조 초안에는 정답·풀이·은행 적재 ID가 없어야 합니다.`);
      assert.equal(q.id, original.id, "문항 안정 ID가 다릅니다.");
      assert(!original.unresolvedChoiceLayout, `${q.ordinal}번 보기의 범위가 미확정입니다.`);
      assert.deepEqual(q.answerCandidates, original.answerCandidates, `${q.ordinal}번의 정답 후보 판서가 다릅니다.`);
    }
    for (const figure of figuresOf(file)) assertBoardAsset(figure, verifyFigures);
    return;
  }
  assert.equal(file.editionRevision, hashObject(editionContent(file)), "교재 수록 판 지문이 다릅니다.");
  const figureIds = new Set();
  for (const { figure } of file.sharedMaterials.filter((item) => item.figure)) {
    assert(!figureIds.has(figure.id), "그림 ID가 중복됩니다.");
    figureIds.add(figure.id);
    assert.equal(figure.role, "prompt", "공유 그림에 답 그림이 섞였습니다.");
    assertBoardAsset(figure, verifyFigures);
  }
  for (const q of file.problems) {
    const original = fresh.problems[q.ordinal - 1];
    assert(q.answer?.kind === "text" || q.answer?.kind === "figure", `${q.ordinal}번 답 유형을 확인하세요.`);
    assert(q.answer.shortMarkdown?.trim() && q.solution?.markdown?.trim() && q.verification.length >= 2,
      `${q.ordinal}번 답·풀이·검산이 비어 있습니다.`);
    assert(q.questionType && q.problemType && q.difficulty, `${q.ordinal}번 은행 분류가 비어 있습니다.`);
    assert(!original.unresolvedChoiceLayout, `${q.ordinal}번 보기의 범위가 미확정입니다.`);
    assert.equal(solutionHash(q), solutionHash(original), `${q.ordinal}번 풀이 판서의 내용이 다릅니다.`);
    if (original.answerCandidates.some(({ continuationSources }) => continuationSources)) {
      assert.deepEqual(q.answerCandidates, original.answerCandidates, `${q.ordinal}번 이어 쓰는 답의 판서 근거가 다릅니다.`);
    }
    assert.equal(q.id, `lecture:${lesson.id}:${q.ordinal}`, "문항 안정 ID가 다릅니다.");
    assert.equal(q.externalId, `${q.id}:${file.editionRevision.slice(0, 24)}`, "은행 적재 ID가 다릅니다.");
    assert(q.externalId.length <= 120, "은행 적재 ID가 120자를 넘습니다.");
    assert(q.answer.kind !== "figure" || q.answerFigures.length, `${q.ordinal}번의 답 그림이 없습니다.`);
    for (const [role, figures] of [["prompt", q.figures], ["answer", q.answerFigures]]) {
      for (const figure of figures) {
        assert(!figureIds.has(figure.id), "그림 ID가 중복됩니다.");
        figureIds.add(figure.id);
        assert.equal(figure.role, role, "학생 그림과 답 그림이 섞였습니다.");
        if (figure.source.kind === "board-actions") {
          assert.equal(figure.spec.version, "board-check-1", "칠판 그림의 작도 형식을 확인하세요.");
          assert.deepEqual(figure.spec.actions, boardActionsAt(lesson, figure.source.actions, figure.id),
            "그림에 옮긴 판서 동작이 정본과 다릅니다.");
          assertBoardAsset(figure, verifyFigures);
          continue;
        }
        assert.equal(figure.sha256, digest(figure.svg), "그림 SVG 지문이 다릅니다.");
        if (figure.source.kind === "board-coordinate") {
          assert.deepEqual(figure.spec, coordinatePrintSpec(fresh.drawingEvidence, figure.source, role),
            "좌표 그림에 옮긴 축·눈금·점이 정본과 다릅니다.");
          if (role === "answer") {
            const prompt = q.figures.find((item) => item.source.kind === "board-coordinate");
            assert(prompt, "교사용 답 그림이 올라갈 학생용 좌표평면을 찾지 못했습니다.");
            assert.deepEqual(figure.teacherOverlay, coordinateTeacherOverlay(prompt.svg, figure.svg),
              "교사용 답 그림 겹침 자료가 다릅니다.");
          }
        }
        if (verifyFigures) assert.deepEqual(renderPrintFigure(figure.spec), { svg: figure.svg, sha256: figure.sha256 },
          "그림 엔진 입력과 SVG가 다릅니다. 엔진을 바꿨다면 scripts/import/lectureChecks/rebakeFigures.ts 로 다시 구우세요.");
      }
    }
  }
  if (file.review.status === "approved") {
    assert(file.review.reviewedBy?.trim(), "독립 검수자 기록이 없습니다.");
    assert.equal(file.review.reviewedEditionRevision, file.editionRevision, "독립 검수한 수록 판이 다릅니다.");
  } else {
    assert.equal(file.review.status, "needs-independent-review", "독립 검수 상태를 확인하세요.");
  }
}

export function readLesson(id) {
  assert(idPattern.test(id), "강의 ID를 확인하세요.");
  return JSON.parse(readFileSync(new URL(`lessons/${id}.json`, pilotRoot), "utf8"));
}

export function middleLessonIds() {
  return readdirSync(new URL("lessons/", pilotRoot))
    .filter((name) => /^m[123]-\d.*\.json$/u.test(name))
    .map((name) => name.slice(0, -5))
    .filter((id) => Array.isArray(readLesson(id).pages))
    .sort();
}

function main(args) {
  const [mode, ...ids] = args;
  if (mode === "--check") {
    const selected = ids.length ? ids : middleLessonIds();
    if (!ids.length) {
      const files = readdirSync(checkRoot).filter((file) => file.endsWith(".json")).map((file) => file.slice(0, -5)).sort();
      const missing = selected.filter((id) => !files.includes(id));
      const extra = files.filter((id) => !selected.includes(id));
      assert(!missing.length && !extra.length, `원천 파일 범위가 다릅니다. 누락 ${missing.join(", ") || "없음"} · 추가 ${extra.join(", ") || "없음"}`);
    }
    for (const id of selected) {
      const lesson = readLesson(id);
      const file = JSON.parse(readFileSync(new URL(`${id}.json`, checkRoot), "utf8"));
      assertMatches(file, lesson, { verifyFigures: true });
      console.log(`${id} · ${file.problems.length}문항 대조 통과 · ${file.review.status === "approved" ? "독립 검수 완료" : "사람 확인 필요"}`);
    }
    return;
  }
  if (mode === "--write-drafts") {
    const drafts = [];
    for (const id of ids.length ? ids : middleLessonIds()) {
      const path = new URL(`${id}.json`, checkRoot);
      const lesson = readLesson(id);
      if (existsSync(path)) {
        const saved = JSON.parse(readFileSync(path, "utf8"));
        if (saved.editionRevision !== null || saved.review.status !== "needs-independent-review" ||
          saved.problems.some((q) => q.answer || q.solution || q.verification.length)) continue;
      }
      const draft = buildDraft(lesson, { renderFigures: true });
      assertMatches(draft, lesson);
      drafts.push({ path, draft });
    }
    for (const { path, draft } of drafts) writeFileSync(path, JSON.stringify(draft, null, 2) + "\n");
    console.log(`구조 초안 ${drafts.length}편을 썼습니다.`);
    return;
  }
  if (args.length === 1 && idPattern.test(mode)) {
    console.log(JSON.stringify(buildDraft(readLesson(mode), { renderFigures: true }), null, 2));
    return;
  }
  throw new Error("사용법  node scripts/lecture-pilot/extract-checks.mjs <강의 ID> 또는 --check | --write-drafts [강의 ID…]");
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
