/**
 * 교육과정 시드에 있는 한 과목의 차시(코드 · 대단원 · 차시 이름)를 찍는다. 새 과목의 차시 표
 * (`reasoning/high/courses/*.ts`)를 적을 때 글자를 옮겨 오는 데 쓴다 — 표는 시험이 시드와 글자까지 대조한다.
 *
 * 쓰임: npx tsx scripts/qa/high-items/seed-lessons.ts 공통수학2
 */
import { CURRICULUM_UNITS } from "../../../prisma/seed-data/units";
import { buildUnitCodePrefixes } from "@/lib/problemCode";

const course = process.argv[2] ?? "공통수학2";
const rows = buildUnitCodePrefixes(CURRICULUM_UNITS).filter((u) => u.grade === course);
for (const u of rows) console.log([u.prefix, u.chapter, u.section].join("\t"));
console.log(`${course} ${rows.length}차시`);
