"use client";

/** 원문 고르기 창 — 이 시험의 글 자료와 자료함의 지문. 고르면 이용 근거를 확인하고 원문을 싣는다. */
import { useEffect, useRef, useState, type RefObject } from "react";

import { PickerDialog } from "@/components/picker-dialog/PickerDialog";
import {
  ENGLISH_GRADES,
  type EnglishMaterial,
} from "@/contracts/english.contract";
import {
  ENGLISH_BANK_PATH_LIMITS,
  englishPassageListResponseSchema,
  englishPassagePrepareResponseSchema,
  type EnglishBankMakerSeed,
  type EnglishPassageSummary,
} from "@/contracts/englishBank.contract";

import {
  formatChars,
  jsonInit,
  messageOf,
  requestEnglish,
} from "../englishClient";
import type { MakerMethod } from "./useEnglishMaker";
import s from "./maker.module.css";

/** 이 방식으로 쓸 수 없는 까닭 — 쓸 수 있으면 null */
function blockedBy(passage: EnglishPassageSummary, method: MakerMethod) {
  const uses =
    passage.rights.status === "confirmed" ? passage.rights.allowedUses : [];
  if (
    !uses.includes("generation_input") ||
    (method === "api" && !uses.includes("external_model"))
  )
    return "이용 근거 미확인";
  return passage.textLength > ENGLISH_BANK_PATH_LIMITS[method]
    ? "길이 초과"
    : null;
}

export default function MakerSourcePicker({
  method,
  canBank,
  materials,
  returnFocus,
  onClose,
  onMaterial,
  onPassage,
}: {
  method: MakerMethod;
  canBank: boolean;
  materials: EnglishMaterial[];
  returnFocus: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onMaterial: (material: EnglishMaterial) => void;
  onPassage: (seed: EnglishBankMakerSeed) => void;
}) {
  const [q, setQ] = useState("");
  const [grade, setGrade] = useState("");
  const [rows, setRows] = useState<EnglishPassageSummary[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(canBank);
  const [opening, setOpening] = useState<string | null>(null);
  const [error, setError] = useState("");
  const alive = useRef(true);
  /** 찾는 조건이 바뀌면 올라간다 — 늦게 온 옛 목록을 버린다 */
  const version = useRef(0);

  async function load(after: string | null) {
    const mine = ++version.current;
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ q: q.trim(), limit: "50" });
      if (grade) params.set("grade", grade);
      if (after) params.set("cursor", after);
      const body = englishPassageListResponseSchema.parse(
        await requestEnglish(`/api/english/passages?${params}`),
      );
      if (!alive.current || mine !== version.current) return;
      setRows((current) => (after ? [...current, ...body.data] : body.data));
      setCursor(body.meta.nextCursor);
    } catch (cause) {
      if (alive.current && mine === version.current) setError(messageOf(cause));
    } finally {
      if (alive.current && mine === version.current) setLoading(false);
    }
  }

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    if (!canBank) return;
    const timer = window.setTimeout(() => void load(null), q ? 250 : 0);
    return () => window.clearTimeout(timer);
    // 찾는 조건이 바뀔 때만 다시 읽는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, grade, canBank]);

  async function open(passage: EnglishPassageSummary) {
    if (opening) return;
    setOpening(passage.id);
    setError("");
    try {
      const { data } = englishPassagePrepareResponseSchema.parse(
        await requestEnglish(
          `/api/english/passages/${passage.id}/prepare`,
          jsonInit("POST", {
            path: method,
            textRevision: passage.textRevision,
          }),
        ),
      );
      if (alive.current) onPassage(data);
    } catch (cause) {
      if (alive.current) setError(messageOf(cause));
    } finally {
      if (alive.current) setOpening(null);
    }
  }

  const needle = q.trim().toLowerCase();
  const shown = materials.filter(
    (material) =>
      !needle ||
      `${material.name} ${material.content}`.toLowerCase().includes(needle),
  );

  return (
    <PickerDialog
      title="원문 고르기"
      onClose={onClose}
      returnFocus={returnFocus}
      footer={
        canBank ? (
          <p className={s.hint}>
            이용 근거를 확인하지 않은 지문은 문제로 만들 수 없습니다.
            자료은행에서 확인해 주세요.
          </p>
        ) : undefined
      }
    >
      <div className={s.picker}>
        <div className={s.pickerTools}>
          <input
            type="search"
            aria-label="원문 찾기"
            placeholder="제목이나 원문의 단어"
            value={q}
            onChange={(event) => setQ(event.target.value)}
          />
          {canBank ? (
            <select
              aria-label="학년 거르기"
              className={s.select}
              value={grade}
              onChange={(event) => setGrade(event.target.value)}
            >
              <option value="">모든 학년</option>
              {ENGLISH_GRADES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          ) : null}
        </div>
        {error ? (
          <p role="alert" className={s.alert}>
            {error}
          </p>
        ) : null}
        {shown.length ? (
          <section aria-label="시험 자료">
            <h3>시험 자료</h3>
            <ul className={s.pickerList}>
              {shown.map((material) => (
                <li key={material.id}>
                  <button type="button" onClick={() => onMaterial(material)}>
                    <strong>{material.name}</strong>
                    <span>{formatChars(material.content?.length ?? 0)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {canBank ? (
          <section aria-label="자료은행 지문">
            <h3>자료은행 지문</h3>
            {rows.length ? (
              <ul className={s.pickerList}>
                {rows.map((passage) => {
                  const blocked = blockedBy(passage, method);
                  return (
                    <li key={passage.id}>
                      <button
                        type="button"
                        disabled={Boolean(blocked) || opening !== null}
                        onClick={() => void open(passage)}
                      >
                        <strong>{passage.title}</strong>
                        <span>{passage.grade ?? "학년 미정"}</span>
                        <span>{formatChars(passage.textLength)}</span>
                        <span>
                          {opening === passage.id
                            ? "여는 중…"
                            : (blocked ?? passage.source.label)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className={s.hint}>
                {loading ? "불러오는 중…" : error ? "" : "지문이 없습니다."}
              </p>
            )}
            {cursor ? (
              <button
                type="button"
                className={s.outline}
                disabled={loading}
                onClick={() => void load(cursor)}
              >
                더 보기
              </button>
            ) : null}
          </section>
        ) : !shown.length ? (
          <p className={s.hint}>맞는 자료가 없습니다.</p>
        ) : null}
      </div>
    </PickerDialog>
  );
}
