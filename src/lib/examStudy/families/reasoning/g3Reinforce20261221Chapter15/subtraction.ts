import {
  add,
  chooseTwo,
  halvingWork,
  duration,
  family,
  mark,
  mul,
  n,
  names,
  only,
  prerequisite as p,
  range,
  requireCondition,
  seconds,
  sub,
} from "./shared";

const secs = (m: number, s: number) => 60 * m + s;
const asSeconds = (m: number, s: number) =>
  `${mul(m, 60)}에 ${seconds(s)}를 더한 ${add(m * 60, s)}초`;
const clock = (value: number) => `${n(9)}시 ${duration(value)}`;

export const subtractionFamilies = [
  family({
    key: "earliest-required-warmup",
    lesson: 6,
    difficulty: "심화하",
    title: "끝나는 시각에서 거꾸로 잠그는 준비 시간",
    insight:
      "완료까지의 일을 마지막 구간부터 빼고 실제 준비 시작이 제때인지 판정한다.",
    prerequisites: [p.seconds, p.borrow],
    prompt:
      "전시실 문은 오전 $9$시 $@$분 $@$초에 열린다. 점검이 끝나야 문이 열리며, 점검은 $@$초가 걸린다. 점검 바로 앞에는 $@$분 $@$초 동안 장치를 따뜻하게 해야 한다. 두 구간을 쉬지 않고 이을 때 장치를 가장 늦게 켤 수 있는 시각은 오전 $9$시 몇 분 몇 초인가? 오전 $9$시 $@$분 $@$초에 켜면 그때보다 몇 초 일찍 또는 늦게 켜는지 설명하시오.",
    editions: [
      [18, 12, 37, 2, 44, 14, 57],
      [20, 14, 33, 3, 25, 16, 10],
      [15, 5, 42, 2, 19, 12, 14],
      [24, 8, 47, 3, 34, 19, 39],
    ],
    answer: ([latest, early, gap]) =>
      `오전 ${clock(latest)}, ${seconds(gap)} ${early ? "일찍" : "늦게"} 켬`,
    explain([em, es, check, wm, ws, pm, ps]) {
      const end = secs(em, es),
        warm = secs(wm, ws),
        proposed = secs(pm, ps),
        checkStart = end - check,
        latest = checkStart - warm;
      return [
        [latest, Number(proposed < latest), Math.abs(proposed - latest)],
        mark(
          `오전 아홉 시가 지난 초로 문이 열리는 때를 쓰면 ${asSeconds(em, es)}이다. 마지막 일인 점검부터 거꾸로 빼야 하므로 ${sub(end, check)}초에 점검을 시작해야 한다. 육십 초씩 묶어 쓰면 오전 ${clock(checkStart)}이다.`,
          "문이 열리는 때에서 점검 시간을 빼어 그 시작 시각을 찾았다.",
          "분에서 육십 초를 빌려 점검 시작 시각을 구해도 된다.",
          "문이 열리는 때를 점검의 시작으로 썼다.",
        ),
        mark(
          `따뜻하게 만드는 시간은 ${asSeconds(wm, ws)}이다. 점검이 시작되기 전에 끝내므로 ${sub(checkStart, warm)}초까지 거꾸로 간다. 육십 초씩 묶으면 오전 ${clock(latest)}이다. 이보다 늦게 켜면 두 일이 문을 열 때까지 끝나지 않는다.`,
          "점검 시작 시각에서 따뜻하게 하는 시간을 뺐다.",
          "두 작업 시간을 먼저 더하고 문을 여는 시각에서 한꺼번에 빼도 된다.",
          "따뜻하게 하는 시간을 점검 시작 뒤에 더했다.",
        ),
        mark(
          `실제 켜려는 때는 아홉 시가 지난 뒤 ${asSeconds(pm, ps)}이다. 가장 늦게 켜도 되는 때와 비교하면 ${sub(Math.max(latest, proposed), Math.min(latest, proposed))}초 차이이고 ${seconds(Math.abs(latest - proposed))} ${proposed < latest ? "일찍" : "늦게"} 켠다.`,
          "켜려는 시각과 마감 시각을 일관된 기준으로 비교했다.",
          "두 시각의 분·초에서 큰 시각을 기준으로 뺀 뒤 방향을 확인해도 된다.",
          "문 여는 시각과 켜려는 시각을 직접 비교했다.",
        ),
      ];
    },
    solve([em, es, check, wm, ws, pm, ps]) {
      const latest = secs(em, es) - (check + secs(wm, ws)),
        proposed = secs(pm, ps);
      requireCondition(latest > 0 && latest !== proposed);
      return [
        [latest, Number(proposed < latest), Math.abs(latest - proposed)],
        [
          [clock(latest + secs(wm, ws))],
          [clock(latest)],
          [seconds(Math.abs(latest - proposed))],
        ],
      ];
    },
  }),
  family({
    key: "remaining-time-after-altered-countdown",
    lesson: 6,
    difficulty: "심화하",
    title: "같은 남은 시간에서 갈라진 두 시계",
    insight:
      "두 기기의 공통 출발 시간을 같은 기준으로 놓고 먼저 줄어든 시간만큼 남은 표시가 다름을 이용한다.",
    prerequisites: [p.seconds, p.borrow],
    prompt:
      "두 남은 시간 시계가 처음에는 모두 $@$분 $@$초를 표시했다. 가는 곧바로 줄어들기 시작했고 $@$분 $@$초가 지났을 때 두 시계를 보았다. 나는 가보다 $@$초 늦게 줄어들기 시작했다. 두 시계는 움직일 때 실제로 $1$초가 지날 때마다 표시가 $1$초씩 줄어든다. 이때 두 시계의 표시를 각각 몇 분 몇 초로 쓰고 두 표시의 차이를 설명하시오.",
    editions: [
      [5, 15, 3, 48, 26],
      [6, 13, 4, 51, 38],
      [4, 26, 2, 44, 31],
      [7, 11, 4, 39, 34],
    ],
    answer: ([a, b, gap]) =>
      `가 ${duration(a)}, 나 ${duration(b)}, 차이 ${seconds(gap)}`,
    explain([im, is, am, as, delay]) {
      const initial = secs(im, is),
        elapsed = secs(am, as),
        a = initial - elapsed,
        b = a + delay;
      return [
        [a, b, delay],
        mark(
          `가는 처음부터 줄었다. 처음 ${asSeconds(im, is)}에서 지난 ${asSeconds(am, as)}를 빼면 ${sub(initial, elapsed)}초이고, 이를 육십 초씩 묶어 ${duration(a)}를 얻는다.`,
          "가의 처음 시간과 가에서 지난 시간을 같은 단위로 맞췄다.",
          "초가 부족하면 한 분을 육십 초로 빌려 시간끼리 빼도 된다.",
          "나의 늦은 시작을 가에 반영했다.",
        ),
        mark(
          `나는 가가 먼저 흘려보낸 ${seconds(delay)} 동안에는 그대로였다. 그래서 나에서 줄어든 시간은 ${sub(elapsed, delay)}초이다. 처음 표시에서 그만큼 빼면 ${sub(initial, elapsed - delay)}초가 남으므로 ${duration(b)}이다.`,
          "나가 줄어든 시간을 가가 줄어든 시간보다 작게 구했다.",
          "가에 표시된 남은 시간에 나가 늦게 시작한 시간을 더해도 된다.",
          "나에서 줄어든 시간을 구할 때 늦은 시작을 더했다.",
        ),
        mark(
          `나가 줄어들기 시작한 뒤에는 두 표시가 같은 빠르기로 줄었다. 먼저 줄어든 양만큼 벌어진 차가 그대로 남고 ${sub(b, a)}, 곧 ${seconds(delay)}이다.`,
          "나의 표시가 가보다 큰 이유를 밝혔다.",
          "초로 바꾼 두 표시의 차로 설명해도 된다.",
          "두 시계는 나중에 같은 빠르기로 가므로 표시도 같다고 보았다.",
        ),
      ];
    },
    solve([im, is, am, as, delay]) {
      const initial = secs(im, is),
        elapsed = secs(am, as),
        a = initial - elapsed;
      requireCondition(a > 0 && elapsed > delay && delay > 0);
      const b = a + delay;
      return [
        [a, b, delay],
        [[duration(a)], [duration(b)], [seconds(delay)]],
      ];
    },
  }),
  family({
    key: "subtract-shared-light-outage",
    lesson: 6,
    difficulty: "심화중",
    title: "두 정지 기록의 겹친 부분을 덜어 내기",
    insight:
      "한 장치라도 점검 중이면 켜지지 않는 시간을 찾되 두 점검의 겹침을 한 번만 빼도록 시간선을 합친다.",
    prerequisites: [p.seconds, p.addTime],
    prompt:
      "전시등이 처음 켜진 뒤 끝까지 모두 $@$분 $@$초가 지났다. 시작 뒤 $@$초부터 $@$초까지 가 장치를 점검하고, $@$초부터 $@$초까지 나 장치를 점검했다. 한 장치라도 점검 중이면 전시등을 껐다. 점검 시작과 끝 사이의 지난 시간만 센다. 두 점검이 겹친 시간과 전시등이 켜진 전체 시간을 구하고 설명하시오.",
    editions: [
      [3, 24, 31, 89, 68, 113],
      [4, 17, 55, 123, 96, 176],
      [3, 46, 47, 116, 85, 151],
      [4, 38, 66, 134, 102, 191],
    ],
    answer: ([overlap, on]) =>
      `겹친 시간 ${seconds(overlap)}, 켜진 시간 ${duration(on)}`,
    explain([m, s, aStart, aEnd, bStart, bEnd]) {
      const total = secs(m, s),
        a = aEnd - aStart,
        b = bEnd - bStart,
        joint = aEnd - bStart;
      const off = a + b - joint,
        on = total - off;
      return [
        [joint, on],
        mark(
          `가 점검은 ${sub(aEnd, aStart)}초, 나 점검은 ${sub(bEnd, bStart)}초이다. 나가 시작했을 때 가가 아직 끝나지 않았으므로 두 점검은 나의 시작부터 가의 끝까지 겹친다. 겹친 시간은 ${sub(aEnd, bStart)}, 곧 ${seconds(joint)}이다.`,
          "두 점검이 함께 진행되는 시작이나 끝을 구했다.",
          "두 점검을 한 시간선 위에 표시해 공통 구간을 얻어도 된다.",
          "첫 번째 시작에서 두 번째 끝까지를 겹친 부분으로 삼았다.",
        ),
        mark(
          `두 점검 시간을 더한 ${add(a, b)}초에는 겹친 때가 두 번 들어 있다. 이 부분을 한 번 빼면 ${sub(a + b, joint)}초가 전시등이 꺼져 있던 시간이다.`,
          "겹친 시간을 한 번만 빼야 함을 밝혔다.",
          "두 점검에 빈틈이 없으므로 가의 시작부터 나의 끝까지를 한 번에 구해도 된다.",
          "겹친 부분을 두 번 모두 빼서 꺼졌던 시간에서 아예 빼 버렸다.",
        ),
        mark(
          `처음부터 끝까지는 ${asSeconds(m, s)}이다. 여기에서 꺼진 시간을 빼면 ${sub(total, off)}초이므로 켜져 있던 시간은 ${duration(on)}이다.`,
          "전체 시간에서 불이 꺼졌던 실제 시간을 뺐다.",
          "처음 점검 전과 마지막 점검 뒤에 켜져 있던 두 시간을 합해도 된다.",
          "전체 시간에서 점검 사이의 겹친 시간만 뺐다.",
        ),
      ];
    },
    solve([m, s, aStart, aEnd, bStart, bEnd]) {
      const total = secs(m, s);
      requireCondition(
        0 < aStart &&
          aStart < bStart &&
          bStart < aEnd &&
          aEnd < bEnd &&
          bEnd < total,
      );
      const secondsOfShow = range(0, total - 1);
      const inA = (sec: number) => aStart <= sec && sec < aEnd;
      const inB = (sec: number) => bStart <= sec && sec < bEnd;
      const both = secondsOfShow.filter((sec) => inA(sec) && inB(sec)).length;
      const lit = secondsOfShow.filter((sec) => !inA(sec) && !inB(sec)).length;
      return [
        [both, lit],
        [
          [seconds(both)],
          [sub(aEnd - aStart + bEnd - bStart, both)],
          [duration(lit)],
        ],
      ];
    },
  }),
  family({
    key: "total-lap-and-time-gap",
    lesson: 6,
    difficulty: "심화중",
    title: "합과 차로 되살리는 두 체험 시간",
    insight:
      "전체에서 한쪽의 추가 시간을 걷어 내고 같은 몫 두 개를 나눈 후 각각의 분·초를 복원한다.",
    prerequisites: [p.seconds, p.addTime, p.split],
    prompt:
      "첫 체험과 둘째 체험을 쉼 없이 이어서 모두 $@$분 $@$초가 걸렸다. 기록에 첫 체험이 둘째 체험보다 $@$분 $@$초 길었다는 말만 남았다. 첫 체험과 둘째 체험에 각각 걸린 시간을 몇 분 몇 초로 쓰고 설명하시오.",
    editions: [
      [8, 15, 1, 27],
      [9, 12, 1, 44],
      [7, 51, 0, 59],
      [9, 22, 2, 12],
    ],
    answer: ([a, b]) => `첫 체험 ${duration(a)}, 둘째 체험 ${duration(b)}`,
    explain([tm, ts, gm, gs]) {
      const total = secs(tm, ts),
        gap = secs(gm, gs),
        remaining = total - gap,
        second = remaining / 2,
        first = second + gap;
      return [
        [first, second],
        mark(
          `합은 ${asSeconds(tm, ts)}이고 차는 ${asSeconds(gm, gs)}이다. 첫 체험에서 차만큼을 덜면 두 체험에 걸린 길이가 서로 같아진다.`,
          "전체 또는 차를 초로 환산했다.",
          "두 체험의 길이를 공통 부분과 남는 부분으로 그려도 된다.",
          "두 체험 전체에서 차를 두 번 덜어야 한다고 생각했다.",
        ),
        mark(
          `전체에서도 긴 쪽의 추가분을 한 번 덜면 ${sub(total, gap)}초이다. 여기에는 둘째 체험과 같은 길이가 두 번 들어 있다. ${halvingWork(remaining)} 따라서 둘째 체험은 ${seconds(second)}이고, 육십 초씩 묶어 ${duration(second)}이다.`,
          "차를 뺀 양이 둘째 체험 두 번의 길이임을 밝혔다.",
          "둘째 체험 시간 두 배에 차를 보태면 합이 된다고 설명해도 된다.",
          "차를 빼고 남은 전체를 둘째 체험으로 정했다.",
        ),
        mark(
          `첫 체험은 전체에서 둘째 체험을 뺀 ${sub(total, second)}초, 곧 ${duration(first)}이다. 두 체험의 차는 ${sub(first, second)}초이므로 처음 조건도 맞다.`,
          "전체에서 둘째 체험 시간을 빼거나 둘째에 차를 더했다.",
          "첫 체험과 둘째 체험을 합해 알려진 전체와 비교해도 된다.",
          "둘째 체험에서 차를 빼어 첫 체험을 구했다.",
        ),
      ];
    },
    solve([tm, ts, gm, gs]) {
      const total = secs(tm, ts),
        gap = secs(gm, gs);
      const second = only(
        range(1, total - 1).filter((x) => total - x - x === gap),
      );
      return [
        [total - second, second],
        [[add(gm * 60, gs)], [duration(second)], [duration(total - second)]],
      ];
    },
  }),
  family({
    key: "largest-legal-two-edits",
    lesson: 6,
    difficulty: "심화상",
    title: "겹쳐 지울 수 없는 두 편집 구간",
    insight:
      "원본 기준 구간의 겹침부터 제외하고, 나머지 짝 중 삭제 시간의 상한에 가장 가까운 값을 고른다.",
    prerequisites: [p.convert, p.addTime, p.subtract],
    prompt:
      "영상 길이는 $@$분 $@$초이다. 영상 시작 뒤 경과 시간으로 표시한 편집 후보는 가 $@$초부터 $@$초까지, 나 $@$초부터 $@$초까지, 다 $@$초부터 $@$초까지, 라 $@$초부터 $@$초까지이다. 시작과 끝의 차가 구간 길이이다. 겹치지 않는 두 구간을 골라 원본에서 모두 지운다. 남은 영상은 $@$분 $@$초 이상이어야 한다. 이 조건에서 영상을 가장 짧게 하려면 어느 두 구간을 지워야 하며, 남은 영상은 얼마나 되는지 설명하시오.",
    editions: [
      [4, 9, 12, 59, 42, 95, 83, 132, 155, 197, 2, 34],
      [4, 25, 19, 69, 54, 115, 99, 151, 169, 211, 2, 47],
      [4, 16, 13, 60, 44, 109, 94, 148, 170, 212, 2, 32],
      [4, 43, 16, 74, 53, 118, 100, 141, 175, 224, 2, 52],
    ],
    answer: ([i, j, left]) => `${names[i]}와 ${names[j]}, ${duration(left)}`,
    explain([tm, ts, a, b, c, d, e, f, g, h, lm, ls]) {
      const total = secs(tm, ts),
        limit = secs(lm, ls),
        budget = total - limit;
      const intervals = [
        [a, b],
        [c, d],
        [e, f],
        [g, h],
      ];
      const all = chooseTwo(4);
      const overlap = all.filter(([i, j]) => intervals[i][1] > intervals[j][0]);
      const rows = all
        .filter(([i, j]) => intervals[i][1] <= intervals[j][0])
        .map(([i, j]) => ({
          i,
          j,
          first: intervals[i][1] - intervals[i][0],
          second: intervals[j][1] - intervals[j][0],
        }));
      const eligible = rows.filter(
        ({ first, second }) => first + second <= budget,
      );
      const { i, j, first, second } = eligible.reduce((best, row) =>
        row.first + row.second > best.first + best.second ? row : best,
      );
      return [
        [i, j, total - first - second],
        mark(
          `시작부터의 눈금이 먼저인 구간과 나중인 구간을 두 개씩 짝짓는다. 앞 구간의 끝이 뒤 구간의 시작보다 늦으면 겹친다. 그 짝은 ${overlap.map(([i, j]) => `${names[i]}와 ${names[j]}`).join(", ")}이므로 제외한다. 각 구간 길이는 끝에서 시작을 뺀 ${intervals.map(([start, end]) => sub(end, start)).join(", ")}초이다.`,
          "겹쳐서 지울 수 없는 짝을 한 가지 찾았다.",
          "시간선에 각 구간을 표시하여 두 구간이 같은 부분을 덮는지 확인해도 된다.",
          "겹친 구간도 그대로 두 번 뺄 수 있다고 보았다.",
        ),
        mark(
          `원본은 ${asSeconds(tm, ts)}이고 남겨야 할 길이는 ${asSeconds(lm, ls)} 이상이다. 원본에서 남겨야 할 양을 빼면 지울 수 있는 최대 길이는 ${sub(total, limit)}, 곧 ${seconds(budget)}이다. 겹치지 않는 짝의 삭제 길이는 ${rows.map(({ i, j, first, second }) => `${names[i]}와 ${names[j]}에서 ${add(first, second)}`).join(", ")}초이다.`,
          "한도 또는 지울 수 있는 한 짝의 전체 길이를 맞게 구했다.",
          "각 짝을 지운 뒤 남는 시간을 직접 구해 남겨야 할 양과 비교해도 된다.",
          "남겨야 할 길이를 지워야 할 길이로 사용했다.",
        ),
        mark(
          `한도를 넘지 않는 삭제 길이에서 ${seconds(first + second)}가 유일하게 가장 길다. 많이 지울수록 남는 영상은 짧으므로 ${names[i]}와 ${names[j]}를 지우면 ${sub(total, first + second)}초, 곧 ${duration(total - first - second)}가 남는다.`,
          "조건을 만족하며 삭제 길이가 가장 큰 짝을 선택했다.",
          "가능한 짝의 남은 시간 중 가장 작은 것을 찾아도 된다.",
          "가능한 경우 중 가장 적게 지우는 짝을 골랐다.",
        ),
      ];
    },
    solve([tm, ts, a, b, c, d, e, f, g, h, lm, ls]) {
      const total = secs(tm, ts),
        limit = secs(lm, ls),
        intervals = [
          [a, b],
          [c, d],
          [e, f],
          [g, h],
        ];
      requireCondition(
        intervals.every(
          ([start, end]) => 0 < start && start < end && end < total,
        ),
      );
      const options = chooseTwo(4).flatMap(([i, j]) => {
        const first = range(intervals[i][0], intervals[i][1] - 1),
          second = range(intervals[j][0], intervals[j][1] - 1);
        const left = total - first.length - second.length;
        return left >= limit && !first.some((x) => second.includes(x))
          ? [{ i, j, left }]
          : [];
      });
      requireCondition(options.length > 1 && options.length < 4);
      const { i, j, left } = only(
        options.filter((option) => options.every((x) => x.left >= option.left)),
      );
      return [
        [i, j, left],
        [
          [sub(b, a), sub(d, c), sub(f, e), sub(h, g)],
          [seconds(total - limit)],
          [duration(left)],
        ],
      ];
    },
  }),
  family({
    key: "one-clock-entry-has-offset",
    lesson: 6,
    difficulty: "심화상",
    title: "두 구간 기록에서 어긋난 시계 한 번 찾기",
    insight:
      "고칠 항목과 오차 방향을 각각 두 가지로 나누고 중간을 경계로 두 소요 시간의 제한을 모두 대조한다.",
    prerequisites: [p.convert, p.addTime, p.subtract],
    prompt:
      "한 활동의 시작, 중간 확인, 종료를 기록했다. 같은 오전 $9$시 안에서 각각 $@$분 $@$초, $@$분 $@$초, $@$분 $@$초로 적었다. 중간 시각은 정확하고 시작과 종료 중 한 기록만 정확한 시각보다 $@$초 빠르거나 그만큼 늦다. 실제로 시작부터 중간까지는 $@$초 이상 $@$초 이하이고, 중간부터 종료까지는 $@$초 이상 $@$초 이하이다. 어느 기록이 몇 초 빠르거나 늦는지와 실제로 걸린 전체 시간을 구하고 설명하시오.",
    editions: [
      [11, 42, 13, 21, 15, 5, 18, 109, 121, 95, 114],
      [15, 27, 17, 12, 18, 50, 22, 80, 90, 90, 110],
      [20, 36, 22, 15, 24, 7, 23, 91, 107, 130, 142],
      [24, 44, 26, 36, 28, 40, 20, 105, 119, 96, 110],
    ],
    answer: ([atEnd, writtenLate, total, offset]) =>
      `${atEnd ? "종료" : "시작"} 기록이 실제보다 ${seconds(offset)} ${writtenLate ? "늦음" : "빠름"}, 전체 ${duration(total)}`,
    explain([
      am,
      as,
      bm,
      bs,
      cm,
      cs,
      offset,
      minBefore,
      maxBefore,
      minAfter,
      maxAfter,
    ]) {
      const a = secs(am, as),
        b = secs(bm, bs),
        c = secs(cm, cs);

      const cases = [
        { atEnd: 0, late: 0, start: a + offset, end: c },
        { atEnd: 0, late: 1, start: a - offset, end: c },
        { atEnd: 1, late: 0, start: a, end: c + offset },
        { atEnd: 1, late: 1, start: a, end: c - offset },
      ].map((x) => ({ ...x, before: b - x.start, after: x.end - b }));
      const best = only(
        cases.filter(
          (x) =>
            x.before >= minBefore &&
            x.before <= maxBefore &&
            x.after >= minAfter &&
            x.after <= maxAfter,
        ),
      );
      return [
        [best.atEnd, best.late, best.end - best.start, offset],
        mark(
          `아홉 시가 지난 초로 바꾸면 시작 기록은 ${asSeconds(am, as)}, 중간은 ${asSeconds(bm, bs)}, 종료 기록은 ${asSeconds(cm, cs)}이다. 그대로 빼면 앞 구간은 ${sub(b, a)}초, 뒤 구간은 ${sub(c, b)}초이다.`,
          "기록의 한 구간을 초 단위로 맞추어 뺐다.",
          "각 구간의 분에서 육십 초를 빌려 구해도 된다.",
          "중간 기록까지 틀렸다고 처리했다.",
        ),
        mark(
          `기록이 실제보다 빠르면 실제 시각에 맞추려고 기록에 ${seconds(offset)}를 더하고, 늦으면 뺀다. 시작만 바꾸면 앞 구간만 달라지고 종료만 바꾸면 뒤 구간만 달라진다. ${cases.map((x) => `${x.atEnd ? "종료" : "시작"} 기록이 ${x.late ? "늦을" : "빠를"} 때는 앞 ${sub(b, x.start)}초, 뒤 ${sub(x.end, b)}초`).join(", ")}이다.`,
          "기록이 빠르거나 늦을 때 실제 시각을 어느 쪽으로 고쳐야 하는지 밝혔다.",
          "시각을 고친 대신 원래 앞·뒤 길이에서 변하는 양을 직접 더하거나 빼도 된다.",
          "시작 시각을 늦추면 앞 구간도 길어진다고 보았다.",
        ),
        mark(
          `앞이 ${seconds(minBefore)} 이상 ${seconds(maxBefore)} 이하이면서 뒤가 ${seconds(minAfter)} 이상 ${seconds(maxAfter)} 이하인 경우는 ${best.atEnd ? "종료" : "시작"} 기록이 실제보다 ${best.late ? "늦은" : "빠른"} 경우뿐이다. 기록과 실제의 차는 주어진 ${seconds(offset)}이고, 고친 종료에서 고친 시작을 빼면 ${sub(best.end, best.start)}초이다. 육십 초씩 묶어 ${duration(best.end - best.start)}이다.`,
          "두 제한으로 알맞은 경우를 골랐다.",
          "고친 두 구간의 길이를 합해 전체를 구한 뒤 두 시각의 차로 확인해도 된다.",
          "두 조건 가운데 하나만 충족하는 경우를 골랐다.",
        ),
      ];
    },
    solve([
      am,
      as,
      bm,
      bs,
      cm,
      cs,
      offset,
      minBefore,
      maxBefore,
      minAfter,
      maxAfter,
    ]) {
      const a = secs(am, as),
        b = secs(bm, bs),
        c = secs(cm, cs);
      const result = only(
        [0, 1].flatMap((atEnd) =>
          [-offset, offset].flatMap((correction) => {
            const start = atEnd ? a : a + correction,
              end = atEnd ? c + correction : c;
            return b - start >= minBefore &&
              b - start <= maxBefore &&
              end - b >= minAfter &&
              end - b <= maxAfter
              ? [{ atEnd, writtenLate: Number(correction < 0), start, end }]
              : [];
          }),
        ),
      );
      return [
        [result.atEnd, result.writtenLate, result.end - result.start, offset],
        [
          [sub(b, a), sub(c, b)],
          [sub(b, result.start), sub(result.end, b)],
          [duration(result.end - result.start)],
        ],
      ];
    },
  }),
];
