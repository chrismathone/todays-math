/**
 * 오늘의 영어 — 듣기 «AI 만들기» 계약 (원장님 2026-12-22 «대본 · 문항 · 음성까지 AI»).
 */
import { z } from "zod";

/**
 * 말하는 사람 — 연습 세트(`listeningPractice.contract.ts`)의 화자 표지와 같은 글자.
 * M 남자 · W 여자 · B 남학생 · G 여학생 · N 한국어 안내(발문을 읽는 목소리).
 */
export const LISTENING_SPEAKERS = ["M", "W", "B", "G", "N"] as const;
export const listeningSpeakerSchema = z.enum(LISTENING_SPEAKERS);
export type ListeningSpeaker = z.infer<typeof listeningSpeakerSchema>;
