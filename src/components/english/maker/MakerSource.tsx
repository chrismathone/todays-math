"use client";

/** 원문 칸 — 자료함에서 고르거나, 붙여넣거나 사진에서 읽거나, AI에게 쓰게 한다. */
import { useId, useRef, useState } from "react";

import {
  ENGLISH_MATERIAL_MAX_BYTES,
  ENGLISH_SOURCE_PASSAGE_MIN,
  englishMaterialResponseSchema,
  type EnglishMaterial,
} from "@/contracts/english.contract";

import {
  MATERIAL_TOO_LARGE,
  messageOf,
  PHOTO_ACCEPT,
  PHOTO_BAD_TYPE,
  PHOTO_FILE_PATTERN,
  requestEnglish,
} from "../englishClient";
import EnglishPhotoReadDialog, {
  createEnglishReadCache,
} from "../EnglishPhotoReadDialog";
import MakerSourcePicker from "./MakerSourcePicker";
import type { EnglishMakerState, MakerSourceKind } from "./useEnglishMaker";
import s from "./maker.module.css";

const wordCount = (text: string) => text.trim().split(/\s+/).length;

export default function MakerSource({
  maker,
  materials,
  canBank,
  canPhoto,
  onMaterialAdded,
}: {
  maker: EnglishMakerState;
  materials: EnglishMaterial[];
  canBank: boolean;
  /** 사진은 시험 자료로 보관된다 — 시험과 자료 권한이 있을 때만 */
  canPhoto: boolean;
  onMaterialAdded?: (material: EnglishMaterial) => void;
}) {
  const uid = useId();
  const pickRef = useRef<HTMLButtonElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const photoRef = useRef<HTMLButtonElement>(null);
  const [picking, setPicking] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [photo, setPhoto] = useState<EnglishMaterial | null>(null);
  const [readCache] = useState(createEnglishReadCache);

  const { source, link, exam } = maker;
  const photoExam = canPhoto ? exam : null;
  const texts = materials.filter((material) => material.content);
  const canPick = canBank || texts.length > 0;
  const disabled = maker.busy !== null;
  const needsPick = source === "bank" && !link;
  const kinds: { id: MakerSourceKind; label: string; off?: boolean }[] = [
    ...(canPick ? [{ id: "bank" as const, label: "자료함" }] : []),
    { id: "paste", label: photoExam ? "붙여넣기 · 사진" : "붙여넣기" },
    { id: "ai", label: "AI로 쓰기", off: maker.method === "cloze" },
  ];

  async function upload(file: File) {
    if (!photoExam) return;
    setPhotoError("");
    if (file.size > ENGLISH_MATERIAL_MAX_BYTES)
      return setPhotoError(MATERIAL_TOO_LARGE);
    if (!PHOTO_FILE_PATTERN.test(file.name))
      return setPhotoError(PHOTO_BAD_TYPE);
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const { data } = englishMaterialResponseSchema.parse(
        await requestEnglish(`/api/english/exams/${photoExam.id}/materials`, {
          method: "POST",
          body: form,
        }),
      );
      onMaterialAdded?.(data);
      setPhoto(data);
    } catch (error) {
      setPhotoError(messageOf(error));
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className={s.source} aria-label="원문">
      <div className={s.sourceHead}>
        <div className={s.seg} role="group" aria-label="원문 넣는 방법">
          {kinds.map((kind) => (
            <button
              key={kind.id}
              type="button"
              aria-pressed={source === kind.id}
              disabled={disabled || kind.off}
              onClick={() => maker.setSource(kind.id)}
            >
              {kind.label}
            </button>
          ))}
        </div>
        {source !== "ai" && link ? (
          <strong className={s.sourceTitle}>{link.title}</strong>
        ) : null}
        {maker.mode !== "new" && maker.passage.trim() ? (
          <span className={s.meta}>{wordCount(maker.passage)}단어</span>
        ) : null}
        <div className={s.sourceActions}>
          {source === "bank" && link ? (
            <button
              ref={pickRef}
              type="button"
              className={s.outline}
              disabled={disabled}
              onClick={() => setPicking(true)}
            >
              바꾸기
            </button>
          ) : null}
          {source === "paste" && photoExam ? (
            <>
              <input
                ref={fileRef}
                type="file"
                hidden
                accept={PHOTO_ACCEPT}
                aria-label="원문 사진"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void upload(file);
                }}
              />
              <button
                ref={photoRef}
                type="button"
                className={s.outline}
                disabled={disabled || uploading}
                onClick={() => fileRef.current?.click()}
              >
                {uploading ? "사진 올리는 중…" : "사진에서 읽기"}
              </button>
            </>
          ) : null}
        </div>
      </div>
      {maker.linkMessage && source === "paste" ? (
        <p role="status" className={s.hint}>
          {maker.linkMessage}
        </p>
      ) : null}
      {photoError ? (
        <p role="alert" className={s.alert}>
          {photoError}
        </p>
      ) : null}
      {needsPick ? (
        <div className={s.empty}>
          <p>고른 원문이 없습니다.</p>
          <button
            ref={pickRef}
            type="button"
            className={s.outline}
            disabled={disabled}
            onClick={() => setPicking(true)}
          >
            원문 고르기
          </button>
        </div>
      ) : (
        <>
          <label className={s.srOnly} htmlFor={`${uid}-text`}>
            {source === "ai" ? "원문의 주제와 요청" : "원문"}
          </label>
          {source === "ai" ? (
            <textarea
              key="topic"
              id={`${uid}-text`}
              className={s.sourceText}
              maxLength={300}
              disabled={disabled}
              value={maker.conditions.topic}
              placeholder="쓸 글의 주제와 요청을 적으세요. 예: 학교 텃밭 가꾸기, 일기 형식"
              onChange={(event) => maker.update({ topic: event.target.value })}
            />
          ) : (
            <textarea
              key="passage"
              id={`${uid}-text`}
              className={s.sourceText}
              spellCheck={false}
              disabled={disabled}
              value={maker.text}
              placeholder={`영어 원문을 붙여 넣으세요 (${ENGLISH_SOURCE_PASSAGE_MIN}자 이상).`}
              onChange={(event) => maker.setText(event.target.value)}
            />
          )}
        </>
      )}
      {picking ? (
        <MakerSourcePicker
          method={maker.method}
          canBank={canBank}
          materials={texts}
          returnFocus={pickRef}
          onClose={() => setPicking(false)}
          onMaterial={(material) => {
            maker.pickMaterial(material);
            setPicking(false);
          }}
          onPassage={(seed) => {
            maker.linkBank(seed);
            setPicking(false);
          }}
        />
      ) : null}
      {photo && photoExam ? (
        <EnglishPhotoReadDialog
          exam={photoExam}
          photos={[photo]}
          startId={photo.id}
          cache={readCache}
          returnFocus={photoRef}
          onClose={() => setPhoto(null)}
          onSaved={(material) => {
            onMaterialAdded?.(material);
            maker.pickMaterial(material);
          }}
        />
      ) : null}
    </section>
  );
}
