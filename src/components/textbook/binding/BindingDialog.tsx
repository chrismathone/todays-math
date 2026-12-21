"use client";

/**
 * «제본소 파일» — 발행한 교재의 표지 펼침(뒷표지 | 책등 | 앞표지)과 판마다 제본소 묶음.
 *
 * 원장님 결정(2026-12-21): Wire E(발행 뒤 내려받기 줄 옆 창) · Hi-fi H1 확정판
 * (`docs/design/mockups/textbook-spine-hifi-20261221.html` #H1F). 세 판이 같은 설정 · 판마다는 책등 켜고 끄기만.
 * 미리보기는 PDF 와 같은 함수(`lib/textbook/binding/spread.ts`)로 그린다 — 화면과 종이가 갈리지 않는다.
 * 설정은 이 브라우저에 판본마다 기억한다(서버에 남기지 않는다 — 교재 설정 계약이 strictObject).
 */
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import { TextbookPaperStyle } from "@/components/textbook/paper/TextbookPaper";
import {
  BINDING_BACK_ITEMS,
  BINDING_BACK_TEXT_MAX,
  BINDING_SPINE_STYLES,
  bindingStorageKey,
  encodeBindingSettings,
  readStoredBindingSettings,
  type BindingBackItem,
  type BindingEdition,
  type BindingSpineStyle,
  type TextbookBindingInfo,
  type TextbookBindingSettings,
} from "@/contracts/textbookBinding.contract";
import {
  bodyPageCount,
  leafCount,
  spineCarriesText,
  spineNeedsBinderyCheck,
  spineWidthMm,
  spreadGeometry,
} from "@/lib/textbook/binding/geometry";
import { textbookAcademyOf } from "@/lib/textbook/academy";
import { BINDING_PAPERS, BINDING_SPEC } from "@/lib/textbook/binding/spec";
import {
  BINDING_EDITION_LABEL,
  TEXTBOOK_BINDING_CSS,
  bindingFrontCoverHtml,
  bindingSpineHtml,
  bindingSpineTitle,
  bindingSpreadHtml,
  bindingZipName,
  type BindingCoverFields,
} from "@/lib/textbook/binding/spread";
import type { RenderResources } from "@/lib/textbook/render/blocks/shared";
import s from "./binding.module.css";

const f1 = (value: number) => value.toFixed(1);
const PX_PER_MM = 96 / 25.4;
const TRIM_W = BINDING_SPEC.trimWidthMm;
const TRIM_H = BINDING_SPEC.trimHeightMm;
const BLEED = BINDING_SPEC.bleedMm;

const STYLE_TEXT: Record<BindingSpineStyle, { name: string; order: string }> = {
  band: { name: "판 색 띠", order: "판 색 띠(권 코드) · 제목 · 학원 이름" },
  title: { name: "제목 중심", order: "제목 · 권 코드" },
  academy: {
    name: "학원 이름 위",
    order: "학원 이름 · 제목 · 학년 · 학기 · 권 · 교사용은 아래 벽돌색 띠",
  },
  volume: { name: "권 번호 띠", order: "권 번호 띠 · 제목 · 학원 이름" },
};
const BACK_TEXT: Record<BindingBackItem, string> = {
  academy: "학원 이름",
  title: "교재 이름",
  code: "권 코드",
  gradeTerm: "학년 학기 권",
  edition: "판 이름",
  contact: "학원 연락처",
  intro: "교재 소개 글",
  barcode: "바코드 · QR 자리",
};
const PLACEHOLDER = {
  contact: "예: 02-000-0000 · 학원 주소",
  intro: "예: 개념을 읽고 풀이를 설명하는 교재",
} as const;
const sheet = BINDING_SPEC.sheetThicknessMm;
const FOOT = `책등 ≈ 장수 × 한 장 두께(80g ${sheet[80].toFixed(2)} · 90g ${sheet[90].toFixed(2)} · 100g ${sheet[100].toFixed(2)}mm) + ${BINDING_SPEC.coverAllowanceMm}mm — 종이 두께는 대략 값입니다. 발행한 PDF의 실제 쪽수로 셉니다. ${BINDING_SPEC.minSpineTextMm}mm보다 얇으면 책등에 글자를 넣지 않습니다.`;
const MADE =
  "표지 펼침을 만들었습니다. 판마다 묶음(본문 PDF · 표지 펼침 PDF)을 내려받으세요.";

/** 화면의 표지 — 그림은 공개 폴더의 표지 그림, 원고 그림 · QR 은 없다 */
const RESOURCES: RenderResources = {
  assetUrl: () => {
    throw new Error("표지 펼침에는 원고 그림이 없습니다.");
  },
  qrDataUrl: () => {
    throw new Error("표지 펼침에는 QR 을 싣지 않습니다.");
  },
};

/** mm 로 그린 지면 HTML 을 k(px/mm)로 줄여 보인다 */
function Scaled({
  html,
  widthMm,
  heightMm,
  k,
}: {
  html: string;
  widthMm: number;
  heightMm: number;
  k: number;
}) {
  return (
    <div className={s.scl} style={{ width: widthMm * k, height: heightMm * k }}>
      <div
        style={{ zoom: k / PX_PER_MM }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}

/** 견본 카드의 책등 약도 — 글자는 막대로(글자는 «책등 크게»에서 읽는다) */
function MiniSpine({
  style,
  edition,
  academyName,
}: {
  style: BindingSpineStyle;
  edition: BindingEdition;
  /** 그 판본의 학원 이름 — 막대 길이가 글 길이를 따른다 */
  academyName: string;
}) {
  const k = 0.17;
  const S = 30;
  const t = 7;
  const sub = 3.2;
  const bar = (text: string, mm: number, color: string) => {
    const length = [...text].reduce(
      (sum, ch) =>
        sum + (ch === " " ? 0.35 : /[\x21-\x7e·]/.test(ch) ? 0.58 : 0.95),
      0,
    );
    return (
      <i
        style={{
          width: mm * 0.8 * k,
          height: Math.min(length * mm, 150) * k,
          background: color,
        }}
      />
    );
  };
  const gap = (mm: number) => <i style={{ height: mm * k }} />;
  const title = bindingSpineTitle(
    {
      title: "중2 수와 식",
      displayCode: "",
      schoolLevel: "middle",
      grade: 2,
      semester: 1,
      volume: 2,
      academy: undefined,
    },
    edition,
  );
  const band = (mm: number, color: string, inner: ReactNode) => (
    <span className={s.miniBand} style={{ height: mm * k, background: color }}>
      {inner}
    </span>
  );
  const editionBand =
    edition === "teacher"
      ? "#8a3b12"
      : edition === "solutions"
        ? "#dceac0"
        : "#d6ed75";
  let body: ReactNode;
  if (style === "band")
    body = (
      <>
        {band(
          42,
          editionBand,
          bar("M2-1·A", sub, edition === "teacher" ? "#fff" : "#073f3b"),
        )}
        {gap(10)}
        {bar(title, t, "#f7f5e9")}
        <i className={s.grow} />
        {bar(academyName, sub, "#dceac0")}
        {gap(16)}
      </>
    );
  else if (style === "title")
    body = (
      <>
        {gap(18)}
        {bar(title, t, "#f7f5e9")}
        <i className={s.grow} />
        {bar("M2-1·A", sub, "#dceac0")}
        {gap(18)}
      </>
    );
  else if (style === "academy")
    body = (
      <>
        {gap(16)}
        {bar(academyName, sub, "#d6ed75")}
        {gap(9)}
        {bar(title, t, "#f7f5e9")}
        {gap(7)}
        {bar("2학년 · 1학기 · 2권", sub, "#dceac0")}
        <i className={s.grow} />
        {edition === "teacher" ? band(42, "#8a3b12", null) : gap(16)}
      </>
    );
  else
    body = (
      <>
        {band(
          30,
          "#d6ed75",
          <i
            style={{
              width: S * 0.5 * k,
              height: S * 0.55 * k,
              background: "#073f3b",
            }}
          />,
        )}
        {gap(10)}
        {bar(title, t, "#f7f5e9")}
        <i className={s.grow} />
        {bar(academyName, sub, "#dceac0")}
        {gap(16)}
      </>
    );
  return (
    <span
      className={s.mini}
      style={{ width: S * k, height: TRIM_H * k }}
      aria-hidden="true"
    >
      {body}
    </span>
  );
}

/** 큰 표지 펼침 — 제품 HTML · 재단선 · 접는 선 · 치수 */
function SpreadFigure({
  cover,
  edition,
  spineMm,
  settings,
  k,
}: {
  cover: BindingCoverFields;
  edition: BindingEdition;
  spineMm: number;
  settings: TextbookBindingSettings;
  k: number;
}) {
  const g = spreadGeometry(spineMm);
  const px = (mm: number) => mm * k;
  const html = bindingSpreadHtml({
    cover,
    edition,
    spineMm,
    settings,
    resources: RESOURCES,
  });
  return (
    <div className={s.sprw}>
      <div
        className={s.dimtop}
        style={{ width: px(g.widthMm) }}
        aria-hidden="true"
      >
        <span style={{ left: px(g.backLeftMm), width: px(TRIM_W) }}>
          뒷표지 {TRIM_W}
        </span>
        <span style={{ left: px(g.spineLeftMm), width: px(spineMm) }}>
          <em>책등 {f1(spineMm)}</em>
        </span>
        <span style={{ left: px(g.frontLeftMm), width: px(TRIM_W) }}>
          앞표지 {TRIM_W}
        </span>
      </div>
      <div className={s.sprrow}>
        <div
          className={s.spr}
          style={{ width: px(g.widthMm), height: px(g.heightMm) }}
          data-binding-preview
        >
          <Scaled html={html} widthMm={g.widthMm} heightMm={g.heightMm} k={k} />
          <i
            className={s.trim}
            style={{
              left: px(BLEED),
              top: px(BLEED),
              width: px(g.trimmedWidthMm),
              height: px(TRIM_H),
            }}
          />
          <i
            className={s.fold}
            style={{
              left: px(g.spineLeftMm),
              top: px(BLEED),
              height: px(TRIM_H),
            }}
          />
          <i
            className={s.fold}
            style={{
              left: px(g.frontLeftMm),
              top: px(BLEED),
              height: px(TRIM_H),
            }}
          />
        </div>
        <div className={s.dimright} aria-hidden="true">
          <span>
            {g.heightMm} = {TRIM_H} + {BLEED} + {BLEED}
          </span>
        </div>
      </div>
      <p className={s.dimbot}>
        펼침{" "}
        <b>
          {f1(g.widthMm)} × {g.heightMm}mm
        </b>{" "}
        · 재단 여백 {BLEED}mm 포함 · 재단 뒤 {f1(g.trimmedWidthMm)} × {TRIM_H}mm
      </p>
      <div className={s.legend}>
        <span>
          <i data-line="trim" aria-hidden="true" />
          재단선
        </span>
        <span>
          <i data-line="fold" aria-hidden="true" />
          접는 선
        </span>
        <span>바깥 {BLEED}mm 재단 여백</span>
      </div>
    </div>
  );
}

type Made = { edition: BindingEdition; url: string; name: string }[];

export interface BindingDialogProps {
  editionId: string;
  cover: BindingCoverFields;
  editions: TextbookBindingInfo["editions"];
  fetchBundle: (
    editionId: string,
    edition: BindingEdition,
    settingsToken: string,
  ) => Promise<Blob>;
  onClose: () => void;
  returnFocus: RefObject<HTMLButtonElement | null>;
}

function storedSettings(editionId: string): TextbookBindingSettings {
  try {
    return readStoredBindingSettings(
      window.localStorage.getItem(bindingStorageKey(editionId)),
    );
  } catch {
    return readStoredBindingSettings(null);
  }
}

export function BindingDialog({
  editionId,
  cover,
  editions,
  fetchBundle,
  onClose,
  returnFocus,
}: BindingDialogProps) {
  const academyName = textbookAcademyOf(cover).name;
  const [settings, setSettings] = useState(() => storedSettings(editionId));
  const [view, setView] = useState<BindingEdition>(
    editions[0]?.edition ?? "student",
  );
  const [made, setMade] = useState<Made | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = useRef(0);
  const madeRef = useRef<Made | null>(null);
  madeRef.current = made;

  useEffect(() => {
    try {
      window.localStorage.setItem(
        bindingStorageKey(editionId),
        JSON.stringify(settings),
      );
    } catch {
      // 기억하지 못해도 창은 쓴다(사생활 모드 등)
    }
  }, [editionId, settings]);
  useEffect(
    () => () => {
      for (const file of madeRef.current ?? []) URL.revokeObjectURL(file.url);
    },
    [],
  );

  /** 설정이 바뀌면 만든 묶음은 낡는다 — 버리고 다시 만들게 한다 */
  function update(
    change: (current: TextbookBindingSettings) => TextbookBindingSettings,
  ) {
    run.current += 1;
    for (const file of made ?? []) URL.revokeObjectURL(file.url);
    setMade(null);
    setError(null);
    setSettings((current) => change(current));
  }

  const rows = useMemo(
    () =>
      editions.map((info) => {
        const body = bodyPageCount(info.pageCount, info.coverIsFirstPage);
        return {
          ...info,
          body,
          leaves: leafCount(body),
          spineMm: spineWidthMm(body, settings.paper),
          on: settings.spine[info.edition],
        };
      }),
    [editions, settings.paper, settings.spine],
  );
  const targets = rows.filter((row) => row.on);
  const current = rows.find((row) => row.edition === view) ?? rows[0];

  async function make() {
    if (!targets.length || busy) return;
    const ticket = ++run.current;
    setBusy(true);
    setError(null);
    const token = encodeBindingSettings(settings);
    const files: Made = [];
    try {
      for (const row of targets) {
        const blob = await fetchBundle(editionId, row.edition, token);
        files.push({
          edition: row.edition,
          url: URL.createObjectURL(blob),
          name: bindingZipName(cover.displayCode, row.edition),
        });
      }
      if (ticket !== run.current) {
        for (const file of files) URL.revokeObjectURL(file.url);
        return;
      }
      setMade(files);
    } catch (cause) {
      for (const file of files) URL.revokeObjectURL(file.url);
      if (ticket === run.current)
        setError(
          cause instanceof Error && cause.message
            ? cause.message
            : "표지 펼침을 만들지 못했습니다.",
        );
    } finally {
      setBusy(false);
    }
  }

  const thin = rows.filter((row) => row.spineMm < BINDING_SPEC.minSpineTextMm);
  const k = made ? 1.16 : 1.25;
  const kb = made ? 1.86 : 2.0;
  const field = (key: "contact" | "intro") =>
    settings.back.items[key] ? (
      <div className={s.tinw}>
        <label htmlFor={`binding-${key}`}>
          <span>{BACK_TEXT[key]}</span>
          <span className={s.num}>
            {[...settings.back[key]].length}/{BINDING_BACK_TEXT_MAX[key]}
          </span>
        </label>
        <input
          id={`binding-${key}`}
          className={s.tin}
          maxLength={BINDING_BACK_TEXT_MAX[key]}
          placeholder={PLACEHOLDER[key]}
          value={settings.back[key]}
          onChange={(event) => {
            const value = event.target.value.replace(/[\r\n\t]+/g, " ");
            update((now) => ({ ...now, back: { ...now.back, [key]: value } }));
          }}
        />
      </div>
    ) : null;

  const left = (
    <div className={s.lcol}>
      <table className={s.et}>
        <thead>
          <tr>
            <th>판</th>
            <th>본문</th>
            <th>책등</th>
            <th>두께(대략)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const label = BINDING_EDITION_LABEL[row.edition];
            return (
              <tr key={row.edition} data-off={!row.on}>
                <td>
                  <b>{label}</b>
                </td>
                <td>
                  <span className={s.num}>{row.body}쪽</span>{" "}
                  <span className={`${s.muted} ${s.num}`}>
                    · {row.leaves}장
                  </span>
                </td>
                <td>
                  <button
                    type="button"
                    className={s.tg}
                    role="switch"
                    aria-checked={row.on}
                    aria-label={`${label} 책등`}
                    onClick={() =>
                      update((now) => ({
                        ...now,
                        spine: {
                          ...now.spine,
                          [row.edition]: !now.spine[row.edition],
                        },
                      }))
                    }
                  >
                    <i aria-hidden="true" />
                    <span aria-hidden="true">{row.on ? "켬" : "끔"}</span>
                  </button>
                </td>
                <td>
                  <span className={s.mm}>{f1(row.spineMm)}mm</span>
                  {!spineCarriesText(row.spineMm) ? (
                    <span className={s.flag}>
                      {BINDING_SPEC.minSpineTextMm}mm 미만 · 글자 없음
                    </span>
                  ) : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {thin.map((row) =>
        row.on ? (
          <p key={row.edition} className={s.warnline}>
            <span>
              <b>
                {BINDING_EDITION_LABEL[row.edition]} {f1(row.spineMm)}mm
              </b>{" "}
              — 글자 없이 색만 들어갑니다.
              {spineNeedsBinderyCheck(row.spineMm)
                ? " 무선 제본이 되는지 제본소에 확인하세요."
                : ""}
            </span>
          </p>
        ) : (
          <p key={row.edition} className={s.infoline}>
            <span>
              <b>
                {BINDING_EDITION_LABEL[row.edition]} {f1(row.spineMm)}mm
              </b>{" "}
              — 책등을 꺼 두었습니다
              {row.edition === "solutions" ? "(기본)" : ""}. 켜면{" "}
              {BINDING_SPEC.minSpineTextMm}mm보다 얇아 글자 없이 색만
              들어갑니다.
            </span>
          </p>
        ),
      )}
      <div className={s.pair}>
        <div className={s.fld}>
          <div className={s.lbl}>
            종이 <small>세 판 모두</small>
          </div>
          <div className={s.seg}>
            {BINDING_PAPERS.map((gsm) => (
              <button
                key={gsm}
                type="button"
                aria-pressed={settings.paper === gsm}
                onClick={() => update((now) => ({ ...now, paper: gsm }))}
              >
                {gsm}g
                {gsm === BINDING_SPEC.defaultPaperGsm ? (
                  <small>기본</small>
                ) : null}
              </button>
            ))}
          </div>
        </div>
        <div className={s.fld}>
          <div className={s.lbl}>글자 방향</div>
          <div className={s.seg}>
            {(
              [
                ["sideways", "눕힌 글"],
                ["upright", "세운 글"],
              ] as const
            ).map(([direction, label]) => (
              <button
                key={direction}
                type="button"
                aria-pressed={settings.direction === direction}
                onClick={() => update((now) => ({ ...now, direction }))}
              >
                <span className={s.dg} data-dir={direction} aria-hidden="true">
                  가나
                </span>
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className={s.fld}>
        <div className={s.lbl}>
          책등 꼴 <small>견본은 약도 — 글자는 오른쪽 «책등 크게»에서</small>
        </div>
        <div className={s.swc} role="radiogroup" aria-label="책등 꼴">
          {BINDING_SPINE_STYLES.map((style) => (
            <button
              key={style}
              type="button"
              role="radio"
              className={s.swcard}
              aria-checked={settings.style === style}
              onClick={() => update((now) => ({ ...now, style }))}
            >
              <span className={s.swth}>
                <MiniSpine
                  style={style}
                  edition="student"
                  academyName={academyName}
                />
                <MiniSpine
                  style={style}
                  edition="teacher"
                  academyName={academyName}
                />
              </span>
              <span className={s.swtx}>
                <b>{STYLE_TEXT[style].name}</b>
                <span>{STYLE_TEXT[style].order}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className={s.fld}>
        <div className={s.lbl}>
          뒷표지{" "}
          <small>켜고 끄면 오른쪽 펼침이 바로 바뀝니다 · 세 판 같이</small>
        </div>
        <div className={s.bkgrid}>
          {BINDING_BACK_ITEMS.map((item) => (
            <button
              key={item}
              type="button"
              role="checkbox"
              className={s.chk}
              aria-checked={settings.back.items[item]}
              onClick={() =>
                update((now) => ({
                  ...now,
                  back: {
                    ...now.back,
                    items: { ...now.back.items, [item]: !now.back.items[item] },
                  },
                }))
              }
            >
              <i aria-hidden="true" />
              {BACK_TEXT[item]}
            </button>
          ))}
        </div>
        {field("contact")}
        {field("intro")}
      </div>
    </div>
  );

  const label = current ? BINDING_EDITION_LABEL[current.edition] : "";
  const preview = !current ? null : current.on ? (
    <SpreadFigure
      cover={cover}
      edition={current.edition}
      spineMm={current.spineMm}
      settings={settings}
      k={k}
    />
  ) : (
    <div className={s.offwrap}>
      <p className={s.infoline}>
        <span>
          <b>{label} 책등 꺼짐</b> — 표지 펼침을 만들지 않습니다. 지금 PDF
          그대로(앞표지가 첫 쪽)입니다.
        </span>
      </p>
      <div data-binding-preview>
        <Scaled
          html={bindingFrontCoverHtml(cover, current.edition, RESOURCES)}
          widthMm={TRIM_W}
          heightMm={TRIM_H}
          k={1.3}
        />
      </div>
      <p className={s.dimbot}>
        A4 {TRIM_W} × {TRIM_H}mm · 지금과 같음
      </p>
    </div>
  );
  const files = made ? (
    <div className={s.flist}>
      {rows.map((row) => {
        const file = made.find((entry) => entry.edition === row.edition);
        return (
          <div key={row.edition} className={s.fr}>
            <span className={s.ft}>
              <b>{BINDING_EDITION_LABEL[row.edition]} 제본소 묶음</b>
              <span>
                {file
                  ? `본문 A4 ${row.body}쪽(앞표지 쪽 뺌) · 표지 펼침 ${f1(spreadGeometry(row.spineMm).widthMm)} × ${TRIM_H + 2 * BLEED}mm`
                  : "책등 꺼짐 — 지금 PDF 그대로"}
              </span>
            </span>
            {file ? (
              <a className={s.dl} href={file.url} download={file.name}>
                묶음 내려받기
              </a>
            ) : null}
          </div>
        );
      })}
    </div>
  ) : current ? (
    <p className={s.infoline}>
      <span>
        <b>{label} 제본소 묶음</b> — 본문.pdf A4 {current.body}쪽(발행한 PDF
        에서 앞표지 쪽만 뺌 · 지면 그대로) · 표지펼침.pdf{" "}
        {f1(spreadGeometry(current.spineMm).widthMm)} × {TRIM_H + 2 * BLEED}mm
      </span>
    </p>
  ) : null;
  const big =
    current && current.on ? (
      <div className={s.sbig}>
        <span className={s.sbt}>
          <b>{spineCarriesText(current.spineMm) ? "책등 크게" : "책등"}</b>
        </span>
        <span className={s.sbt}>↑ 위</span>
        <div className={s.sbs}>
          <Scaled
            html={bindingSpineHtml({
              cover,
              edition: current.edition,
              spineMm: current.spineMm,
              style: settings.style,
              direction: settings.direction,
            })}
            widthMm={current.spineMm}
            heightMm={TRIM_H + 2 * BLEED}
            k={kb}
          />
          {spineCarriesText(current.spineMm) ? (
            <>
              <i
                className={s.safe}
                style={{ left: BINDING_SPEC.spineSafeMm * kb }}
              />
              <i
                className={s.safe}
                style={{ right: BINDING_SPEC.spineSafeMm * kb }}
              />
            </>
          ) : null}
        </div>
        <span className={s.sbt}>
          <b>{f1(current.spineMm)}mm</b>
        </span>
      </div>
    ) : null;

  return (
    <PickerDialog
      title="제본소 파일"
      titleAside={`${cover.title} · 발행한 판본`}
      width="wide"
      cancelLabel="닫기"
      onCancel={onClose}
      doneLabel={busy ? "만드는 중…" : "표지 펼침 만들기"}
      doneDisabled={busy || targets.length === 0}
      onClose={() => void make()}
      returnFocus={returnFocus}
      notice={made ? MADE : (error ?? undefined)}
      noticeTone={made ? "done" : "warn"}
      footer={<span>{FOOT}</span>}
    >
      <TextbookPaperStyle />
      <style>{TEXTBOOK_BINDING_CSS}</style>
      <div className={s.root}>
        {left}
        <div className={s.right}>
          <div className={s.main}>
            <div className={`${s.seg} ${s.eds}`}>
              {rows.map((row) => (
                <button
                  key={row.edition}
                  type="button"
                  aria-pressed={row.edition === current?.edition}
                  onClick={() => setView(row.edition)}
                >
                  {BINDING_EDITION_LABEL[row.edition]}{" "}
                  <small>{row.on ? `${f1(row.spineMm)}mm` : "꺼짐"}</small>
                </button>
              ))}
            </div>
            {preview}
            {files}
          </div>
          {big}
        </div>
      </div>
    </PickerDialog>
  );
}

/**
 * 발행한 교재의 내려받기 줄 옆 «제본소 파일» 단추 — 판 정보를 스스로 읽고,
 * 운영 스위치 `TEXTBOOK_SPINE` 이 닫혀 있거나 발행 PDF 가 없으면 아무것도 그리지 않는다.
 */
export function BindingFilesButton({
  api,
  editionId,
  cover,
  className,
}: {
  api: {
    readBinding?: (editionId: string) => Promise<TextbookBindingInfo>;
    fetchBindingBundle?: BindingDialogProps["fetchBundle"];
  };
  editionId: string;
  cover: BindingCoverFields | null;
  className?: string;
}) {
  const [info, setInfo] = useState<TextbookBindingInfo | null>(null);
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const { readBinding, fetchBindingBundle } = api;
  useEffect(() => {
    if (!readBinding) return;
    let live = true;
    readBinding(editionId)
      .then((next) => {
        if (live) setInfo(next);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [readBinding, editionId]);
  if (!info?.enabled || !info.editions.length || !cover || !fetchBindingBundle)
    return null;
  return (
    <>
      <button
        ref={opener}
        type="button"
        className={className}
        onClick={() => setOpen(true)}
      >
        제본소 파일
      </button>
      {open ? (
        <BindingDialog
          editionId={editionId}
          cover={cover}
          editions={info.editions}
          fetchBundle={fetchBindingBundle}
          onClose={() => setOpen(false)}
          returnFocus={opener}
        />
      ) : null}
    </>
  );
}
