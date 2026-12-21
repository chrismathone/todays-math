"use client";

import {
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import admin from "@/components/admin/admin.module.css";
import {
  PaperStrip,
  type PaperStripPage,
} from "@/components/paper-strip/PaperStrip";
import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import { TextbookPaperStyle } from "@/components/textbook/paper/TextbookPaper";
import {
  academyLatinIssue,
  academyLength,
  academyNameIssue,
  normalizeAcademyLatin,
  normalizeAcademyName,
  TEXTBOOK_ACADEMY_LATIN_MAX,
  TEXTBOOK_ACADEMY_NAME_MAX,
  type BranchTextbookCover as Cover,
} from "@/contracts/textbookAcademy.contract";
import {
  ACADEMY_SAMPLE_SPINE_MM,
  academySamplePages,
  type AcademySamplePages,
} from "@/lib/textbook/academySamples";
import { BINDING_SPEC } from "@/lib/textbook/binding/spec";
import { TEXTBOOK_BINDING_CSS } from "@/lib/textbook/binding/spread";
import s from "./BranchTextbookCover.module.css";

/**
 * 지점관리 → 교재 표지(2026-12-21 · Wire B · Hi-fi H3 «자리 조각 — 실제 크기» · 원장만).
 *
 * 왼쪽은 칸 둘(한글 학원 이름 · 영문 표지), 오른쪽은 그 이름이 찍히는 자리 여덟을 **교재 PDF 와 같은 렌더 함수**로 그린
 * 지면에서 잘라 실제 크기로 보인다. 쪽 전체는 «지면 전체 보기» — 공용 지면 띠(`PaperStrip`) 창.
 * 상한을 넘은 글은 자르지 않는다(한글 자판 조합) — 글자 수를 빨갛게 하고 저장만 막는다. 서버도 같은 계약으로 거절한다.
 */
type Load = { data: Cover } | { error: string };

async function request(init?: RequestInit): Promise<Load & { status: number }> {
  let response: Response;
  try {
    response = await fetch("/api/branch/textbook-cover", {
      cache: "no-store",
      ...init,
    });
  } catch {
    return {
      status: 0,
      error: "연결이 끊겼습니다. 잠시 뒤 다시 시도해 주세요.",
    };
  }
  const body = await response.json().catch(() => null);
  if (!response.ok)
    return {
      status: response.status,
      error: body?.error?.message ?? "교재 표지를 불러오지 못했습니다.",
    };
  return { status: response.status, data: body.data as Cover };
}

const MM = 96 / 25.4;
/** 넓은 화면의 조각 창 폭(mm) — 쪽 폭 210 에서 양옆 12 를 뺀 자리까지 실제 크기로. */
const WIDE_MM = 186;
/** 칸이 이보다 좁으면(폰) 이름 둘레 88mm 만 칸 폭에 맞춰 줄여 보인다 */
const WIDE_MIN_MM = 150;
const NARROW_MM = 88;

/** 넓은 화면이면 실제 크기 창의 폭(mm), 좁으면 null */
const wideWindowMm = (widthPx: number): number | null =>
  widthPx / MM >= WIDE_MIN_MM ? Math.min(WIDE_MM, widthPx / MM) : null;

type Slot = {
  key: string;
  caption: string;
  page: Exclude<keyof AcademySamplePages, "spine">;
  /** 세로로 보일 자리 */
  selector: string;
  /** 좁은 화면에서 창을 맞출 이름의 잉크 — 자리 안의 요소, "text" 면 자리의 첫 글 마디. 없으면 자리 전체 */
  ink?: string;
  padTop: number;
  padBottom: number;
  /** 좁은 화면에서 창을 맞출 쪽 */
  align: "start" | "end";
  /** 늘 쪽 폭 186mm 를 다 보인다(워터마크 — 칸 폭에 맞춰 줄어드는 것을 보인다) */
  full?: true;
};
const NAME_SLOTS: (Slot | "spine")[] = [
  {
    key: "cover-line",
    caption: "앞표지 · 제목 위",
    page: "front",
    selector: ".tb-cover-title>p",
    padTop: 4,
    padBottom: 3,
    align: "start",
  },
  {
    key: "head",
    caption: "본문 머리말 · 모든 쪽",
    page: "body",
    selector: ".tb-header",
    ink: ".tb-running-brand",
    padTop: 3,
    padBottom: 3,
    align: "start",
  },
  "spine",
  {
    key: "back",
    caption: "뒷표지 · 정보 첫 줄",
    page: "back",
    selector: ".tb-bind-academy",
    padTop: 9,
    padBottom: 0.5,
    align: "start",
  },
];
const LATIN_SLOTS: Slot[] = [
  {
    key: "cover-top",
    caption: "앞표지 · 맨 위 줄",
    page: "front",
    selector: ".tb-cover-top",
    ink: "text",
    padTop: 3,
    padBottom: 3,
    align: "start",
  },
  {
    key: "cover-bottom",
    caption: "앞표지 · 맨 아래",
    page: "front",
    selector: ".tb-cover-bottom",
    ink: "b",
    padTop: 3,
    padBottom: 3,
    align: "end",
  },
  {
    key: "foot",
    caption: "본문 꼬리말 · 모든 쪽",
    page: "body",
    selector: ".tb-footer",
    ink: ".tb-footer-brand",
    padTop: 3,
    padBottom: 3,
    align: "end",
  },
  {
    key: "mark",
    caption: "기억해 쓰기 칸 워터마크",
    page: "body",
    selector: ".tb-bank-watermark",
    padTop: 22,
    padBottom: 20,
    align: "start",
    full: true,
  },
];

/**
 * 조각 창 — 지면 한 장을 깔고, 고른 자리의 둘레만 보인다. 창의 높이 · 자리는 그려진 지면에서 잰다(글의 잉크는 Range 로).
 * 넓으면 쪽 폭 186mm 를 실제 크기로, 좁으면 이름 둘레(88mm 이상 · 이름이 길면 그만큼)를 칸 폭에 맞춰 보인다.
 */
function SlotCrop({
  slot,
  html,
  widthPx,
}: {
  slot: Slot;
  html: string;
  widthPx: number;
}) {
  const wideMm = wideWindowMm(widthPx);
  // 워터마크는 늘 칸 전체(좁으면 쪽 폭 186mm 를 칸 폭에 맞춰 줄인다)
  const fixedMm = wideMm ?? (slot.full ? WIDE_MM : null);
  const page = useRef<HTMLDivElement>(null);
  const [region, setRegion] = useState({
    x: (210 - WIDE_MM) / 2,
    y: 0,
    h: 16,
    w: fixedMm ?? NARROW_MM,
  });
  const k = Math.min(1, widthPx > 0 ? widthPx / (region.w * MM) : 1);
  useLayoutEffect(() => {
    const host = page.current;
    if (!host) return;
    const measure = () => {
      const target = host.querySelector(slot.selector);
      if (!target) return;
      const base = host.getBoundingClientRect();
      const box = target.getBoundingClientRect();
      if (!box.height || !base.width) return;
      const range = document.createRange();
      const inkNode =
        slot.ink === "text"
          ? ([...target.childNodes].find(
              (node) =>
                node.nodeType === Node.TEXT_NODE &&
                (node.textContent ?? "").trim(),
            ) ?? target)
          : slot.ink
            ? (target.querySelector(slot.ink) ?? target)
            : target;
      range.selectNodeContents(inkNode);
      const ink = range.getBoundingClientRect();
      const scale = base.width / (210 * MM);
      const mm = (px: number) => px / scale / MM;
      const inkLeft = mm((ink.width ? ink : box).left - base.left);
      const inkRight = mm((ink.width ? ink : box).right - base.left);
      const top = mm(box.top - base.top);
      const bottom = mm(box.bottom - base.top);
      const w =
        fixedMm ??
        Math.min(WIDE_MM, Math.max(NARROW_MM, inkRight - inkLeft + 8));
      const x = fixedMm
        ? (210 - fixedMm) / 2
        : Math.max(
            0,
            Math.min(
              210 - w,
              slot.align === "start" ? inkLeft - 4 : inkRight + 4 - w,
            ),
          );
      const next = {
        x,
        y: top - slot.padTop,
        h: bottom - top + slot.padTop + slot.padBottom,
        w,
      };
      setRegion((old) =>
        (Object.keys(next) as (keyof typeof next)[]).every(
          (key) => Math.abs(old[key] - next[key]) < 0.1,
        )
          ? old
          : next,
      );
    };
    measure();
    let alive = true;
    void document.fonts?.ready.then(() => {
      if (alive) measure();
    });
    return () => {
      alive = false;
    };
  }, [html, slot, fixedMm]);
  return (
    <figure className={s.slot} data-academy-slot={slot.key}>
      <figcaption>{slot.caption}</figcaption>
      <div
        className={s.crop}
        data-academy-crop
        style={{
          width: `${region.w * k}mm`,
          height: `${region.h * k}mm`,
        }}
      >
        <div
          ref={page}
          className={s.cropPage}
          style={{
            width: "210mm",
            transform: `scale(${k}) translate(${-region.x}mm, ${-region.y}mm)`,
          }}
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
    </figure>
  );
}

/** 책등 아래쪽을 눕혀 보인다 — 아래 끝이 오른쪽(이름이 오른쪽 끝) */
function SpineCrop({ html, widthPx }: { html: string; widthPx: number }) {
  const wideMm = wideWindowMm(widthPx);
  const length = wideMm ? 147 : 71;
  const windowPx = wideMm
    ? wideMm * MM
    : Math.min(widthPx || NARROW_MM * MM, NARROW_MM * MM);
  const k = windowPx / (length * MM);
  const start = BINDING_SPEC.bleedMm + 297 - length;
  return (
    <figure className={s.slot} data-academy-slot="spine">
      <figcaption>책등 아래쪽 · 눕혀서 보임</figcaption>
      <div
        className={s.crop}
        data-academy-crop
        style={{
          width: `${length * k}mm`,
          height: `${ACADEMY_SAMPLE_SPINE_MM * k}mm`,
        }}
      >
        <div
          className={s.cropPage}
          style={{
            transform: `scale(${k}) translate(${-start}mm, ${ACADEMY_SAMPLE_SPINE_MM}mm) rotate(-90deg)`,
          }}
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
    </figure>
  );
}

/** 칸의 안쪽 폭 — 칸이 불러오기 뒤에야 서므로 ref 가 붙을 때 잰다 */
function useWidth() {
  const [el, ref] = useState<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!el) return;
    const measure = () => {
      const style = getComputedStyle(el);
      setWidth(
        el.clientWidth -
          parseFloat(style.paddingLeft || "0") -
          parseFloat(style.paddingRight || "0"),
      );
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [el]);
  return { ref, width };
}

function Field({
  id,
  label,
  hint,
  max,
  length,
  children,
}: {
  id: string;
  label: string;
  hint: string;
  max: number;
  length: number;
  children: ReactNode;
}) {
  return (
    <div className={s.field}>
      <div className={s.fieldHead}>
        <label htmlFor={id}>{label}</label>
        <small>{hint}</small>
        <span
          className={`${s.count} ${length > max ? s.countBad : ""}`}
          aria-label={`${max}자 가운데 ${length}자`}
        >
          {length} / {max}
        </span>
      </div>
      {children}
    </div>
  );
}

export default function BranchTextbookCover() {
  const [saved, setSaved] = useState<Cover | null>(null);
  const [name, setName] = useState("");
  const [latin, setLatin] = useState("");
  const [lower, setLower] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [sheetsOpen, setSheetsOpen] = useState(false);
  const sheetsButton = useRef<HTMLButtonElement>(null);
  const latinInput = useRef<HTMLInputElement>(null);
  const caret = useRef<[number, number] | null>(null);
  const { ref: slotsRef, width } = useWidth();

  const apply = (data: Cover) => {
    setSaved(data);
    setName(data.name);
    setLatin(data.latin ?? "");
    setLower(null);
  };
  const load = async (message?: string) => {
    setBusy(true);
    const result = await request();
    if ("data" in result) {
      apply(result.data);
      setError(null);
      setConflict(false);
      setNotice(message ?? null);
    } else setError(result.error);
    setBusy(false);
  };
  useEffect(() => {
    let alive = true;
    request().then((result) => {
      if (!alive) return;
      if ("data" in result) apply(result.data);
      else setError(result.error);
      setBusy(false);
    });
    return () => {
      alive = false;
    };
  }, []);
  // 영문을 대문자로 바꿔 보일 때 칸 안의 글자 자리(커서)를 지킨다
  useLayoutEffect(() => {
    const range = caret.current;
    caret.current = null;
    if (range && latinInput.current === document.activeElement)
      latinInput.current?.setSelectionRange(range[0], range[1]);
  }, [latin]);

  const nameValue = normalizeAcademyName(name);
  const latinValue = normalizeAcademyLatin(latin);
  const nameIssue = academyNameIssue(nameValue);
  const latinIssue = academyLatinIssue(latinValue);
  const dirty =
    !!saved && (nameValue !== saved.name || latinValue !== saved.latin);
  const preview = useDeferredValue(
    useMemo(
      () => ({ name: nameValue, latin: latinValue }),
      [nameValue, latinValue],
    ),
  );
  const pages = useMemo(() => academySamplePages(preview), [preview]);

  const save = async () => {
    if (!saved) return;
    setBusy(true);
    setError(null);
    const result = await request({
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        latin,
        expected: { name: saved.name, latin: saved.latin },
      }),
    });
    if ("data" in result) {
      apply(result.data);
      setNotice(
        "교재 표지를 저장했습니다. 이 뒤에 만드는 교재부터 바뀝니다. 만든 교재 · 발행한 교재는 그대로입니다.",
      );
    } else {
      setError(result.error);
      setConflict(result.status === 409);
    }
    setBusy(false);
  };

  if (!saved)
    return (
      <section className={s.panel} aria-busy={busy}>
        {error ? (
          <p className={s.error} role="alert">
            {error}
          </p>
        ) : (
          <p className={s.help}>불러오는 중…</p>
        )}
      </section>
    );

  const nameLength = academyLength(nameValue);
  const latinLength = latinValue ? academyLength(latinValue) : 0;
  const sheets: PaperStripPage[] = (
    [
      ["front", "앞표지"],
      ["body", "본문 쪽"],
      ["solutions", "정답과 해설 표지"],
      ["back", "뒷표지"],
    ] as const
  ).map(([key, caption]) => ({
    key,
    caption,
    node: (
      <div className={s.stripPage}>
        <div dangerouslySetInnerHTML={{ __html: pages[key] }} />
      </div>
    ),
    enlargeLabel: `${caption} 확대`,
  }));
  const slot = (entry: Slot | "spine") =>
    entry === "spine" ? (
      <SpineCrop key="spine" html={pages.spine} widthPx={width} />
    ) : (
      <SlotCrop
        key={entry.key}
        slot={entry}
        html={pages[entry.page]}
        widthPx={width}
      />
    );

  return (
    <section className={s.panel} aria-busy={busy}>
      <TextbookPaperStyle />
      <style>{TEXTBOOK_BINDING_CSS}</style>
      <div className={s.grid}>
        <section className={s.box} aria-labelledby="textbook-cover-title">
          <div className={s.boxHead}>
            <h2 id="textbook-cover-title">교재 표지</h2>
          </div>
          <div className={s.body}>
            <p className={s.help}>
              이 지점에서 만드는 교재의 표지 · 머리말 · 꼬리말 · 책등에 찍는
              학원 이름입니다. 원장만 바꿀 수 있습니다.
            </p>
            <fieldset disabled={busy || conflict} className={s.fieldset}>
              <legend className="sr-only">교재 표지 학원 이름</legend>
              <Field
                id="textbook-academy-name"
                label="학원 이름"
                hint={`한글 · ${TEXTBOOK_ACADEMY_NAME_MAX}자까지`}
                max={TEXTBOOK_ACADEMY_NAME_MAX}
                length={nameLength}
              >
                <input
                  id="textbook-academy-name"
                  className={s.input}
                  value={name}
                  aria-invalid={nameIssue ? true : undefined}
                  aria-describedby="textbook-academy-name-use"
                  autoComplete="off"
                  onChange={(event) => {
                    setNotice(null);
                    setName(event.target.value);
                  }}
                />
                {nameIssue ? (
                  <p className={s.bad} role="alert">
                    {nameIssue}
                  </p>
                ) : null}
                <p className={s.use} id="textbook-academy-name-use">
                  쓰이는 자리 — 앞표지 · 정답과 해설 표지 · 모든 쪽 머리말 ·
                  책등 · 뒷표지
                </p>
              </Field>
              <Field
                id="textbook-academy-latin"
                label="영문 표지"
                hint={`선택 · 대문자 · ${TEXTBOOK_ACADEMY_LATIN_MAX}자까지`}
                max={TEXTBOOK_ACADEMY_LATIN_MAX}
                length={latinLength}
              >
                <input
                  id="textbook-academy-latin"
                  ref={latinInput}
                  className={`${s.input} ${s.latin}`}
                  value={latin}
                  aria-invalid={latinIssue ? true : undefined}
                  aria-describedby="textbook-academy-latin-use"
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(event) => {
                    const raw = event.target.value;
                    const upper = raw.toUpperCase();
                    setNotice(null);
                    if (upper !== raw) {
                      setLower(raw);
                      if (upper.length === raw.length)
                        caret.current = [
                          event.target.selectionStart ?? upper.length,
                          event.target.selectionEnd ?? upper.length,
                        ];
                    }
                    setLatin(upper);
                  }}
                />
                {latinIssue ? (
                  <p className={s.bad} role="alert">
                    {latinIssue}
                  </p>
                ) : null}
                {lower !== null ? (
                  <p className={s.use}>
                    «{lower}» 로 적어도 대문자로 바꿔 적습니다.
                  </p>
                ) : null}
                <p className={s.use} id="textbook-academy-latin-use">
                  쓰이는 자리 — 앞표지 맨 위 «{latinValue ?? "영문"}{" "}
                  MATHEMATICS» · 맨 아래 · 모든 쪽 꼬리말 · 기억해 쓰기 칸
                  워터마크 · 뒷표지 위아래
                </p>
              </Field>
            </fieldset>
            <p className={s.info}>
              저장하면 이 뒤에 만드는 교재부터 바뀝니다. 만든 교재 · 발행한
              교재는 그대로입니다.
            </p>
          </div>
        </section>
        <section className={s.box} aria-labelledby="textbook-cover-slots">
          <div className={s.boxHead}>
            <h2 id="textbook-cover-slots">찍히는 자리 — 실제 크기</h2>
            <button
              type="button"
              ref={sheetsButton}
              className={s.link}
              onClick={() => setSheetsOpen(true)}
            >
              지면 전체 보기
            </button>
          </div>
          <div className={s.slots} ref={slotsRef}>
            <div className={s.group}>
              <h3>
                학원 이름 <span>{preview.name || "비움"}</span>
              </h3>
              {NAME_SLOTS.map(slot)}
            </div>
            <div className={s.group}>
              <h3>
                영문 표지 <span>{preview.latin ?? "비움"}</span>
              </h3>
              {preview.latin === null ? (
                <p className={s.gone}>
                  영문을 비워서 아래 네 자리의 영문 줄이 빠졌습니다.
                </p>
              ) : null}
              {LATIN_SLOTS.map(slot)}
            </div>
          </div>
        </section>
      </div>
      {error && (
        <p className={s.error} role="alert">
          {error}{" "}
          {conflict && (
            <button
              type="button"
              className={admin.secondary}
              onClick={() => load("최신 지점 설정을 불러왔습니다.")}
            >
              최신 설정 불러오기
            </button>
          )}
        </p>
      )}
      {notice && (
        <p className={s.notice} role="status">
          {notice}
        </p>
      )}
      <div className={s.foot}>
        <span className={s.summary} aria-live="polite">
          <strong>
            {nameValue}
            {latinValue ? ` · ${latinValue}` : ""}
          </strong>{" "}
          · 이 뒤에 만드는 교재부터 ·{" "}
          {dirty ? "저장하지 않은 변경이 있습니다." : "저장하지 않은 변경 없음"}
        </span>
        <button
          type="button"
          className={admin.secondary}
          disabled={busy || !dirty}
          onClick={() => {
            apply(saved);
            setNotice(null);
          }}
        >
          변경 취소
        </button>
        <button
          type="button"
          className={admin.primary}
          disabled={
            busy || !dirty || conflict || Boolean(nameIssue || latinIssue)
          }
          onClick={save}
        >
          교재 표지 저장
        </button>
      </div>
      {sheetsOpen ? (
        <PickerDialog
          title="지면 전체 보기"
          width="wide"
          onClose={() => setSheetsOpen(false)}
          returnFocus={sheetsButton}
        >
          <PaperStrip
            label="교재 표지 지면"
            hint={`옆으로 넘겨 보고, 쪽을 누르면 크게 볼 수 있습니다. · ${sheets.length}쪽`}
            pages={sheets}
          />
        </PickerDialog>
      ) : null}
    </section>
  );
}
