// 운영 빌드는 tsc 를 next build «앞에» 따로 돌린다(scripts/deploy/build-next-plan.mjs).
// 그 차례에는 next-env.d.ts 가 아직 없다 — Next 가 만드는 파일이라 .gitignore 에 있다.
// 그래서 그림을 정적 import 하는 코드(수학 오락실 안내 그림 `ArcadeGuide.tsx`)가
// 로컬에서는 초록인데 Vercel 에서만 TS2307 로 죽었다(2026-12-11 main 배포 실패).
// 그림 모듈의 형을 저장소에 든 파일에서 직접 싣는다. next-env.d.ts 와 같은 파일을 가리키므로 겹쳐도 한 번만 읽힌다.
/// <reference types="next/image-types/global" />
