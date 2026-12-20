import {
  decimalTask,
  h,
  hundredths as u,
  list,
  m,
  mark,
  paragraph,
  proof,
  range,
  sum,
} from "./shared";

export const placeValue = [
  decimalTask(1, {
    key: "tray-tare",
    title: "저울판과 접시가 함께 올라간 무게",
    difficulty: "심화하",
    insight:
      "접시마다 딸린 무게와 저울판 한 개의 무게를 구별한 뒤 실제 재료 무게를 자릿값 단위로 나눈다.",
    prerequisites: ["e4-2-3-1-c2", "e5-2-4-1-c2"],
    prompt:
      "저울판 위에 같은 무게의 접시 $@$개를 놓고 접시마다 반죽을 같은 양씩 담았다. 함께 잰 무게는 $@$킬로그램이다. 저울판 한 개의 무게는 $@$킬로그램이고 빈 접시 한 개의 무게는 $@$킬로그램이다. 접시 한 개에 담긴 반죽의 무게를 구하고, 저울판과 접시의 무게를 각각 어떻게 빼야 하는지 설명하시오.",
    givens: [
      [4, 7.39, 0.39, 0.12],
      [5, 9.26, 0.46, 0.17],
      [3, 6.76, 0.43, 0.24],
      [6, 11.24, 0.32, 0.18],
    ],
    explain([n, gross, tray, plate]) {
      const empty = u(tray) + n * u(plate),
        net = u(gross) - empty,
        share = net / n;
      return paragraph(
        `${m(h(share))}킬로그램`,
        "저울에 올린 것 중에 저울판은 하나이고 접시는 여러 개이다. 각각 몇 개의 무게를 빼야 하는지 구별한다.",
        mark(
          `빈 접시의 무게를 모두 모으고 저울판의 무게를 한 번만 더하면 ${m(`${plate}\\times${n}+${tray}=${h(empty)}`)}킬로그램이다.`,
          "빈 접시 무게를 접시 수만큼 합했다.",
          "저울판의 무게를 먼저 전체에서 뺀 뒤 빈 접시의 무게를 모두 뺀다.",
          "저울판의 무게도 접시 수만큼 곱했다.",
        ),
        mark(
          `반죽 전체의 무게는 ${m(`${gross}-${h(empty)}=${h(net)}`)}킬로그램이므로 ${m(0.01)}킬로그램이 ${m(net)}개이다.`,
          "내용물을 제외한 무게를 전체에서 뺐다.",
          "모든 무게를 그램으로 바꾸어 반죽만의 무게를 구한다.",
          "빈 접시 한 개의 무게만 뺐다.",
        ),
        mark(
          `이 단위의 개수를 나누면 ${m(`${net}\\div${n}=${share}`)}이므로 한 접시의 반죽은 ${m(h(share))}킬로그램이다.`,
          "반죽 전체 무게를 접시 수로 나누는 식을 세웠다.",
          "반죽만의 무게를 세로로 나누고 처음 무게의 소수점에 맞추어 몫을 쓴다.",
          "몫을 센 단위의 크기를 되돌리지 않았다.",
        ),
        `${m(`${h(share)}\\times${n}+${h(empty)}=${gross}`)}이므로 반죽과 빈 도구를 다시 모으면 저울의 기록과 같다.`,
      );
    },
    check([n, gross, tray, plate]) {
      const withPlate = (u(gross) - u(tray)) / n;
      const dough = withPlate - u(plate);
      return proof(
        `${m(h(dough))}킬로그램`,
        m(`${plate}\\times${n}+${tray}=${h(u(gross) - n * dough)}`),
        u(gross) - u(tray) - n * u(plate),
        m(h(dough)),
      );
    },
  }),
  decimalTask(1, {
    key: "pair-trays",
    title: "서로 짝지은 두 반의 재료",
    difficulty: "심화하",
    insight:
      "같은 수의 짝에 돌아갈 양은 나눗셈을 두 번 하는 대신 전체의 합으로 구할 수 있으며, 전체의 차로 부족한 쪽까지 밝힌다.",
    prerequisites: ["e4-2-3-6-c1", "e4-2-3-1-c2"],
    prompt:
      "가 반과 나 반은 모둠 수가 같아서 서로 다른 반의 모둠 한 개씩을 짝지으면 $@$짝이 된다. 가 반은 흙 $@$킬로그램을 가 반 모둠에, 나 반은 흙 $@$킬로그램을 나 반 모둠에 각각 똑같이 나눈다. 흙을 무게 재는 저울에 짝별로 함께 올린다면 한 짝의 흙은 얼마인지 구하시오. 한 짝 안에서 어느 반의 흙이 얼마 더 많은지도 설명하시오.",
    givens: [
      [4, 6.28, 5.52],
      [5, 7.35, 8.8],
      [6, 9.42, 7.74],
      [3, 5.16, 6.03],
    ],
    explain([n, a, b]) {
      const total = u(a) + u(b),
        difference = Math.abs(u(a) - u(b)),
        pair = total / n,
        gap = difference / n;
      const side = a > b ? "가" : "나";
      return paragraph(
        `한 짝 ${m(h(pair))}킬로그램, ${side} 반이 ${m(h(gap))}킬로그램 더 많다.`,
        "한 짝에는 두 반의 흙이 한 모둠분씩 들어간다. 짝마다 구성과 양이 같다.",
        mark(
          `두 반의 흙을 더하면 ${m(`${a}+${b}=${h(total)}`)}킬로그램이다. 이 양의 ${m(0.01)}킬로그램 단위 개수를 짝의 수로 나누면 ${m(`${total}\\div${n}=${pair}`)}이다.`,
          "두 반의 흙을 모두 더했다.",
          "각 반의 한 모둠분을 따로 구한 다음 더한다.",
          "한 짝에 두 모둠이 들어간다는 사실을 빠뜨렸다.",
        ),
        mark(
          `모둠 수가 같으므로 모든 짝에서 ${side} 반의 몫이 더 많다. 두 반의 흙 전체의 차는 ${m(`${Math.max(a, b)}-${Math.min(a, b)}=${h(difference)}`)}킬로그램이다.`,
          "양이 많은 반을 골랐다.",
          "같은 수로 나누는 두 몫은 나누기 전 무게의 순서와 같음을 이용한다.",
          "두 무게의 합을 두 반의 차로 보았다.",
        ),
        mark(
          `전체의 차도 각 짝에 고르게 나타나므로 ${m(`${difference}\\div${n}=${gap}`)}로 나누면 한 짝에서 ${m(h(gap))}킬로그램 차이가 난다.`,
          "전체의 차를 짝의 수로 나누었다.",
          "각 반의 한 모둠분을 구해 그 차를 직접 계산한다.",
          "두 반 전체의 차를 한 짝의 차로 썼다.",
        ),
        `따라서 한 짝은 ${m(h(pair))}킬로그램이고 그 안에서 ${side} 반의 흙이 ${m(h(gap))}킬로그램 더 많다.`,
      );
    },
    check([n, a, b]) {
      const x = u(a) / n,
        y = u(b) / n;
      const side = x > y ? "가" : "나",
        gap = Math.abs(x - y);
      return proof(
        `한 짝 ${m(h(x + y))}킬로그램, ${side} 반이 ${m(h(gap))}킬로그램 더 많다.`,
        m(`${n * (x + y)}\\div${n}=${x + y}`),
        m(`${Math.max(a, b)}-${Math.min(a, b)}=${h(n * gap)}`),
        m(h(gap)),
      );
    },
  }),
  decimalTask(1, {
    key: "bundle-subtraction",
    title: "두 묶음의 무게 기록에서 낱개 무게 찾기",
    difficulty: "심화중",
    insight:
      "두 묶음에서 공통 물품을 지워 더 들어간 물품의 단가를 구하고 두 가격을 되살린다.",
    prerequisites: ["e4-2-3-7-c1", "e5-2-4-2-c2"],
    prompt:
      "한 공방에서 같은 종류 물건의 낱개 무게는 모두 같다. 첫 상자에는 큰 비누 $@$개와 작은 비누 $@$개가 있어 비누 무게만 합하면 $@$킬로그램이다. 둘째 상자에는 큰 비누가 첫 상자와 같은 수만큼, 작은 비누가 $@$개 있어 비누 무게만 합하면 $@$킬로그램이다. 큰 비누와 작은 비누 한 개의 무게를 각각 구하고 두 상자를 어떻게 비교했는지 설명하시오.",
    givens: [
      [3, 2, 5.32, 5, 6.82],
      [4, 3, 7.37, 5, 8.55],
      [3, 3, 5.43, 7, 7.23],
      [5, 2, 7.55, 5, 9.2],
    ],
    explain([n, low, a, high, b]) {
      const extra = high - low,
        difference = u(b) - u(a),
        small = difference / extra,
        largeTotal = u(a) - low * small,
        large = largeTotal / n;
      return paragraph(
        `큰 비누 ${m(h(large))}킬로그램, 작은 비누 ${m(h(small))}킬로그램`,
        "상자 무게는 들어 있지 않으므로 두 기록의 차는 비누 구성의 차에서만 생긴다.",
        mark(
          `큰 비누는 두 상자에 같은 수만큼 있다. 둘째 상자에 작은 비누만 ${m(extra)}개 더 있고 무게는 ${m(`${b}-${a}=${h(difference)}`)}킬로그램 더 나간다.`,
          "두 상자의 무게 차를 구했다.",
          "첫 상자의 비누 구성을 둘째 상자에서 한 세트 빼는 그림을 그린다.",
          "무게의 차에 큰 비누도 들어 있다고 보았다.",
        ),
        mark(
          `차이에 해당하는 ${m(difference)}개의 ${m(0.01)}킬로그램 단위를 ${m(extra)}로 나누면 작은 비누 한 개의 무게는 ${m(h(small))}킬로그램이다.`,
          "작은 비누가 더 들어간 개수로 무게 차를 나누었다.",
          "작은 비누의 후보를 곱해 차이에 맞는 것을 찾는다.",
          "차이를 둘째 상자의 작은 비누 전체 개수로 나누었다.",
        ),
        mark(
          `첫 상자에서 작은 비누 무게를 빼면 큰 비누의 무게만 ${m(`${a}-${low}\\times${h(small)}=${h(largeTotal)}`)}킬로그램이다. 이를 ${m(n)}으로 나누면 한 개는 ${m(h(large))}킬로그램이다.`,
          "작은 비누 몫을 첫 상자에서 모두 뺐다.",
          "둘째 상자에서 작은 비누의 무게를 모두 빼고 큰 비누의 개수로 나눈다.",
          "작은 비누 한 개의 무게만 빼고 큰 비누 무게로 계산했다.",
        ),
        `두 무게를 둘째 상자의 개수에 맞추면 ${m(`${n}\\times${h(large)}+${high}\\times${h(small)}=${b}`)}킬로그램이어서 둘째 기록도 만족한다.`,
      );
    },
    check([n, low, a, high, b]) {
      const small = range(1, Math.floor(u(b) / high)).find(
        (x) => u(a) - low * x === u(b) - high * x,
      )!;
      const large = (u(b) - high * small) / n;
      return proof(
        `큰 비누 ${m(h(large))}킬로그램, 작은 비누 ${m(h(small))}킬로그램`,
        m(`${b}-${a}=${h((high - low) * small)}`),
        m(h(small)),
        m(h(large)),
      );
    },
  }),
  decimalTask(1, {
    key: "overlap-seam",
    title: "겹쳐 붙인 두 띠와 이음매 위치",
    difficulty: "심화중",
    insight:
      "겹쳐 센 길이를 한 번 빼어 전체를 구한 뒤 등분점과 두 띠의 겹친 구간을 비교한다.",
    prerequisites: ["e4-2-3-1-c2", "e4-2-3-7-c1"],
    prompt:
      "가 띠 $@$미터와 나 띠 $@$미터를 한 직선에 놓았다. 가 띠가 왼쪽에서 먼저 시작하고, 가 띠의 오른쪽 끝과 나 띠의 왼쪽 끝을 $@$미터 겹쳐 붙였다. 붙인 띠 전체를 왼쪽부터 $@$등분한다. 한 조각의 길이와 겹친 곳을 지나는 등분 칸의 순서를 쓰고, 겹친 곳이 그 칸에만 들어가는 까닭을 설명하시오.",
    givens: [
      [7.81, 5.62, 0.43, 4],
      [6.74, 8.55, 0.29, 5],
      [8.37, 4.58, 0.35, 3],
      [6.16, 7.44, 0.28, 4],
    ],
    explain([a, b, overlap, n]) {
      const total = u(a) + u(b) - u(overlap),
        piece = total / n,
        start = u(a) - u(overlap),
        cell = Math.ceil(u(a) / piece),
        left = (cell - 1) * piece,
        right = cell * piece;
      return paragraph(
        `한 조각 ${m(h(piece))}미터, 왼쪽에서 ${m(cell)}번째 칸`,
        "두 띠의 길이를 더하면 겹쳐 붙인 구간이 두 번 들어가므로 한 번을 빼야 한다.",
        mark(
          `왼쪽 끝에서 오른쪽 끝까지는 ${m(`${a}+${b}-${overlap}=${h(total)}`)}미터이다.`,
          "겹친 길이를 중복해서 셌음을 밝혔다.",
          "가 띠의 길이에 나 띠에서 드러난 부분만 더한다.",
          "겹친 부분을 각각 빼서 두 번 제외했다.",
        ),
        mark(
          `${m(0.01)}미터 단위로 세어 ${m(`${total}\\div${n}=${piece}`)}이므로 한 조각은 ${m(h(piece))}미터이다.`,
          "전체 길이를 등분 수로 나누는 식을 세웠다.",
          "전체 길이를 원래 단위로 세로로 나누어 한 조각의 길이를 구한다.",
          "겹치기 전 두 띠의 길이를 각각 등분했다.",
        ),
        mark(
          `겹친 곳은 전체의 왼쪽 끝에서 ${m(h(start))}미터 지점부터 가 띠의 오른쪽 끝인 ${m(a)}미터 지점까지이다. 이 두 지점이 ${m(h(left))}미터와 ${m(h(right))}미터 사이에 있으므로 ${m(cell)}번째 칸 안에 모두 들어간다.`,
          "겹친 곳의 양 끝 중 한 곳을 왼쪽 끝에서부터 잰 값으로 나타냈다.",
          "띠를 같은 축 위에 그려 등분 경계와 겹침 구간 양 끝을 한 축에서 비교한다.",
          "겹친 구간의 길이만 보고 몇 번째 칸인지 정했다.",
        ),
        `따라서 겹친 부분을 가르는 등분 경계는 없고, 그 부분을 포함하는 조각은 왼쪽에서 ${m(cell)}번째 하나뿐이다.`,
      );
    },
    check([a, b, overlap, n]) {
      const start = u(a) - u(overlap),
        total = start + u(b);
      const length = total / n;
      const cell = range(1, n).find(
        (i) => (i - 1) * length < start && i * length > u(a),
      );
      return proof(
        `한 조각 ${m(h(length))}미터, 왼쪽에서 ${m(cell!)}번째 칸`,
        m(`${a}+${b}-${overlap}=${h(total)}`),
        m(h(length)),
        [m(h(start)), m(cell!)],
      );
    },
  }),
  decimalTask(1, {
    key: "consecutive-crates",
    title: "순서를 지켜 세 손수레에 나누어 싣기",
    difficulty: "심화상",
    insight:
      "전체를 자릿값 단위로 삼등분한 뒤 순서가 고정된 누계에서 몫과 그 두 배가 되는 유일한 경계를 찾아야 한다.",
    prerequisites: ["e4-2-3-1-c2", "e4-2-3-6-c1"],
    prompt:
      "창고에서 상자 일곱 개를 왼쪽부터 놓았다. 무게는 차례로 $@$킬로그램, $@$킬로그램, $@$킬로그램, $@$킬로그램, $@$킬로그램, $@$킬로그램, $@$킬로그램이다. 왼쪽부터 순서대로 연달아 놓인 상자끼리 묶어 세 손수레에 나누어 싣는다. 상자를 열거나 순서를 바꿀 수 없다. 세 손수레의 상자 무게 합이 서로 같도록 묶을 때 한 손수레의 상자 무게 합과 묶음의 경계를 구하고, 다른 경계가 될 수 없는 까닭을 쓰시오.",
    givens: [
      [0.7, 1.64, 0.52, 0.79, 1.03, 0.96, 1.38],
      [0.32, 0.8, 1.23, 1.09, 1.26, 0.58, 1.77],
      [1.02, 1.61, 0.64, 1.99, 0.44, 0.72, 1.47],
      [0.85, 1.87, 0.69, 0.81, 1.22, 1.14, 1.58],
    ],
    explain(values) {
      const boxes = values.map(u),
        total = sum(boxes),
        target = total / 3;
      const running = boxes.map((_, i) => sum(boxes.slice(0, i + 1)));
      const a = running.indexOf(target) + 1,
        b = running.indexOf(2 * target) + 1;
      return paragraph(
        `${m(h(target))}킬로그램씩, ${m(a)}번째 상자 뒤와 ${m(b)}번째 상자 뒤`,
        "상자를 나눌 수 없으므로 손수레를 바꾸는 곳은 반드시 상자와 상자 사이이다.",
        mark(
          `상자 무게의 합은 ${m(h(total))}킬로그램이다. ${m(0.01)}킬로그램 단위로 ${m(`${total}\\div3=${target}`)}이므로 각 손수레는 ${m(h(target))}킬로그램이어야 한다.`,
          "일곱 상자의 무게를 합했다.",
          "그램으로 통일해 무게를 합하고 삼등분한다.",
          "상자 개수를 세 등분하여 경계를 정했다.",
        ),
        mark(
          `왼쪽부터 상자를 하나씩 더한 무게는 킬로그램으로 ${list(running.map(h))}이다. 첫 경계는 합이 ${m(h(target))}인 ${m(a)}번째 뒤이고, 둘째 경계는 합이 ${m(h(2 * target))}인 ${m(b)}번째 뒤이다.`,
          "왼쪽부터 더해 첫 경계에 해당하는 합을 찾았다.",
          "조각별로 무게를 다시 더하면서 한 수레의 목표 무게가 되면 다음 수레로 바꾼다.",
          "둘째 경계도 처음부터 더한 양이 한 수레분이어야 한다고 보았다.",
        ),
        mark(
          `둘째 묶음과 셋째 묶음의 무게도 ${m(`${h(2 * target)}-${h(target)}=${h(target)}`)}, ${m(`${h(total)}-${h(2 * target)}=${h(target)}`)}킬로그램이다. 무게가 없는 상자가 없어서 왼쪽부터 더한 무게는 차례로 늘어나므로 두 경계는 각각 한 곳뿐이다.`,
          "두 경계 사이의 무게가 한 수레분임을 확인했다.",
          "가능한 경계를 차례로 옮기면서 목표를 넘으면 이후의 경계를 제외한다.",
          "한 경계만 확인하고 나머지 두 묶음이 모두 같다고 보았다.",
        ),
        "따라서 순서 조건을 지키면서 같은 무게로 나눌 수 있는 묶음은 구한 세 묶음뿐이다.",
      );
    },
    check(values) {
      const boxes = values.map(u);
      for (const i of range(1, 5))
        for (const j of range(i + 1, 6)) {
          const a = sum(boxes.slice(0, i)),
            b = sum(boxes.slice(i, j)),
            c = sum(boxes.slice(j));
          if (a === b && b === c)
            return proof(
              `${m(h(a))}킬로그램씩, ${m(i)}번째 상자 뒤와 ${m(j)}번째 상자 뒤`,
              m(h(a)),
              [m(i), m(j)],
              m(`${h(a + b + c)}-${h(a + b)}=${h(c)}`),
            );
        }
      throw Error("같은 무게의 세 묶음을 확인할 수 없습니다.");
    },
  }),
  decimalTask(1, {
    key: "paired-weights",
    title: "두 모둠씩 잰 기록으로 세 공동 몫 찾기",
    difficulty: "심화상",
    insight:
      "세 쌍의 합에서 모든 양이 두 번씩 세어지는 것을 찾아 전체를 복원하고, 모둠별 등분 몫을 역산한다.",
    prerequisites: ["e4-2-3-6-c1", "e5-2-4-2-c2"],
    prompt:
      "가, 나, 다 세 반에서 치즈를 같은 무게로 썰어 조각을 만들되 각 반 안에서만 조각의 무게가 같다. 가 반은 $@$조각, 나 반은 $@$조각, 다 반은 $@$조각을 만들었다. 가와 나의 조각을 함께 재면 $@$킬로그램, 나와 다는 $@$킬로그램, 다와 가는 $@$킬로그램이다. 각 반의 치즈 한 조각 무게를 구하고, 세 번의 기록을 그대로 더하면 무엇이 어떻게 중복되는지 설명하시오.",
    givens: [
      [3, 4, 5, 10.48, 13.19, 12.79],
      [5, 3, 4, 12.44, 11.62, 12.18],
      [4, 5, 3, 13.19, 13.28, 8.97],
      [3, 5, 4, 11.74, 12.57, 9.41],
    ],
    explain([a, b, c, ab, bc, ca]) {
      const twice = u(ab) + u(bc) + u(ca),
        all = twice / 2;
      const weights = [all - u(bc), all - u(ca), all - u(ab)];
      const shares = weights.map((w, i) => w / [a, b, c][i]);
      const labels = ["가", "나", "다"];
      const answer = shares
        .map((s, i) => `${labels[i]} 반 ${m(h(s))}킬로그램`)
        .join(", ");
      return paragraph(
        answer,
        "가 반은 가와 나를 잰 기록과 다와 가를 잰 기록에 함께 들어간다. 나와 다도 각각 두 번씩 들어간다.",
        mark(
          `세 기록을 더한 ${m(h(twice))}킬로그램은 모든 치즈 무게의 두 배이다. 실제 전체는 ${m(`${h(twice)}\\div2=${h(all)}`)}킬로그램이다.`,
          "세 쌍의 무게를 더했다.",
          "세 반의 무게를 서로 다른 표시로 놓고 두 번씩 나타나는지 센다.",
          "세 쌍의 합을 실제 전체 무게로 썼다.",
        ),
        mark(
          `전체에서 해당 반이 들어 있지 않은 쌍의 값을 빼면 된다. 가, 나, 다 반의 전체 무게는 각각 ${list(weights.map(h))}킬로그램이다.`,
          "전체에서 한 쌍을 빼어 해당 쌍에 들지 않은 반의 무게를 구했다.",
          "서로 다른 두 쌍의 합과 차를 이용해 반 하나의 무게를 먼저 구한다.",
          "전체에서 해당 반을 포함한 쌍을 빼고 그 반의 무게라고 했다.",
        ),
        mark(
          `각 반의 무게를 ${m(0.01)}킬로그램 단위로 바꾸어 그 반의 조각 수로 나눈다. ${list(weights.map((w, i) => `${w}\\div${[a, b, c][i]}=${shares[i]}`))}이므로 한 조각의 무게는 차례로 ${list(shares.map(h))}킬로그램이다.`,
          "한 반의 무게를 그 반의 조각 수로 나눴다.",
          "소수인 반별 무게를 조각 수로 직접 세로 나눗셈하여 같은 몫을 얻는다.",
          "세 반을 합친 조각 수로 반별 무게를 나눴다.",
        ),
        `나 반과 다 반으로 검산하면 ${m(`${b}\\times${h(shares[1])}+${c}\\times${h(shares[2])}=${bc}`)}킬로그램이다. 다른 두 쌍도 처음 구한 반별 무게를 합하면 원래 기록을 되살린다.`,
      );
    },
    check([a, b, c, ab, bc, ca]) {
      const ga = range(1, u(ab)).find(
        (x) => u(ab) - x + (u(ca) - x) === u(bc),
      )!;
      const na = u(ab) - ga,
        da = u(ca) - ga;
      const x = ga / a,
        y = na / b,
        z = da / c;
      return proof(
        `가 반 ${m(h(x))}킬로그램, 나 반 ${m(h(y))}킬로그램, 다 반 ${m(h(z))}킬로그램`,
        m(`${h(2 * (ga + na + da))}\\div2=${h(ga + na + da)}`),
        [m(h(ga)), m(h(na)), m(h(da))],
        [m(h(x)), m(h(y)), m(h(z))],
      );
    },
  }),
];
