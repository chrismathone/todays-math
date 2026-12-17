# 추론 저작 작업자 안내

1. `m2Phase2WrittenFamilies`는 `src/lib/examStudy/families/reasoning/m2WrittenPhase2Collections.ts`에 있습니다.
2. 병합 충돌이 나면 기존 `middleAdvanced.ts` 배열에 추가한 저작 import와 항목을 새 파일의 같은 배열로 옮깁니다. `middleAdvanced.ts`에는 그 이름의 re-export를 유지합니다.
3. 기존 모음 배열의 유형 추가와 문구 수정은 원본에서만 합니다. 각 bin의 배타 원본이 800,000 B 이하이면 생성할 필요가 없습니다. 공용 의존성의 크기는 운영 청크 예산에서 확인합니다.
4. 새 모음은 직접 출처 파일에 정의하고 과정별 등록 모듈에서 re-export한 뒤 `compile()`에 등록합니다. `node --import tsx scripts/qa/sync-reasoning-loaders.ts --write`로 기존 배정을 유지하면서 갱신합니다.
5. 생성 목표는 600,000 B입니다. 넘은 묶음을 나눌 때도 `--write`를 쓰고, 전체를 재배치할 때만 `--repack`을 씁니다. 운영 산출물의 추론 청크 한도는 1,000,000 B입니다.

main 푸시 전에는 생성물을 검사합니다. 운영 빌드에서 생성물 누락을 복구했다면 경고에 나온 명령을 로컬에서도 실행해 결과를 커밋합니다.
