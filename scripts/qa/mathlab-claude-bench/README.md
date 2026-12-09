# mathlab 시험지 분석 — Claude 전환 측정 도구 (2026-12-04)

mathlab의 운영 분석 경로를 그대로 다시 돌린다. 쓰는 함수는 `analyzeExam`과 `ExamPromptBuilder.buildWithDbContext`다. 모델만 Gemini에서 Claude로 바꿔 저장된 분석과 견준다.
결과는 `docs/planning/tracks/reports/mathlab-claude-bench-20261204.md`에 있다.

**이 저장소에서는 컴파일하지 않는다.** `run.ts` · `dump-prompt.ts` 는 mathlab 사본의 `bench/` 에 복사해 그 사본의 `@/lib/exam-analysis/*` 로 돈다(아래 3단계). 그래서 `tsconfig.json` 의 `exclude` 에 이 폴더를 넣었다 — 빼면 타입 검사와 운영 빌드(Next 빌드도 타입을 본다)가 «모듈 없음»으로 빨갛다.

**저장소 밖 의존물**
- 시험지 PDF는 학생 답안이 적힌 원본이라 저장소에 넣지 않는다.
- mathlab 사본도 저장소 밖에 둔다.

## 다시 돌리는 법

1. 작업 폴더 `$B`를 하나 만들고 이 폴더의 파일을 복사해 넣는다.
2. mathlab HEAD를 `$B/app`에 풀고, mac용 의존성을 설치한다.
   ```
   git -C "/Volumes/새 볼륨/mathlab" archive HEAD | tar -x -C $B/app
   cd $B/app && npm install --ignore-scripts && npx prisma generate
   ```
   원본 `node_modules`는 Windows용이라 이 Mac에서는 쓰지 못한다.
3. 사본에 패치를 대고, 실행기를 제자리에 둔다.
   ```
   cd $B/app && patch -p1 < ../mathlab-copy.patch
   mkdir -p $B/app/bench && cp ../run.ts ../dump-prompt.ts $B/app/bench/
   ```
   패치가 하는 일은 둘이다.
   - DB를 읽기 전용으로 막는다. 쓰기와 raw 질의는 throw한다.
   - Claude 전송을 넣는다. 스튜디오의 anthropic 갈래와 같은 모양이고, 스트리밍으로 보낸다.
4. 원본 DB에서 시험지·분석을 내보낸다(`export.cjs`, 읽기 전용 트랜잭션). PDF는 `fileUrls`에서 받아 `$B/data/files/<paperId>-0.pdf`로 저장한다.
5. 측정을 돌린다.
   - `launch.cjs`가 두 `.env`에서 키를 읽어 자식 프로세스에만 넘긴다. 키를 출력하지 않는다.
   - 예: `BENCH_VENDOR=anthropic BENCH_PROMPT_SUFFIX=1 node launch.cjs $B/out/claude-fix2`
   - 변수:

     | 변수 | 값 |
     |---|---|
     | `BENCH_VENDOR` | `anthropic` 또는 `gemini` |
     | `BENCH_CLAUDE_MODEL` | 기본 `claude-sonnet-5-5` |
     | `BENCH_EFFORT` | 기본 `low` |
     | `BENCH_PROMPT_SUFFIX` | `1`이면 표기 규칙 한 문단을 덧붙인다 |
     | `BENCH_CONC` | 동시 실행 수 |

6. 결과를 견준다.
   - `node compare.cjs <팔A> <팔B>`: 문항은 순서대로 맞댄다. 인쇄 번호 머리말이 달라도 짝이 어긋나지 않게 하기 위해서다.
   - `node ptsdiff.cjs <팔...>`: 문항별 배점이 다른 곳만 뽑는다.

**주의.** 문항을 번호로 맞대면 안 된다. «단답형1»과 «서술형1»을 같은 열쇠로 접으면 짝이 엇갈려, 없는 배점 오류가 생긴다. 이 측정에서 실제로 두 번 오판했다.
