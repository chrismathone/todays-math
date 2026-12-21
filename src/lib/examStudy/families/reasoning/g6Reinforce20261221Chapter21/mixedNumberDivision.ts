import { lcm } from "@/lib/elementary/math";
import {
  equals,
  f,
  forLesson,
  fraction as u,
  mark,
  math as m,
  mixed,
  only,
  proof,
  range,
  requireCondition as need,
  response,
  tex,
} from "./shared";

const family = forLesson(5);
const earlier = "e6-2-1-4-c2";
const inputMixed = (n: string, p: string, d: string) =>
  m(n + u(p, d).slice(1, -1));
const division = (a: number, b: number, c: number, d: number) =>
  m(
    tex`${u(a, b).slice(1, -1)}\div${u(c, d).slice(1, -1)}=${u(a, b).slice(1, -1)}\times${u(d, c).slice(1, -1)}=${f(a * d, b * c).slice(1, -1)}`,
  );

export const mixedNumberDivision = [
  family({
    key: "more-than-half-kit",
    title: "한 상자 분량의 절반을 넘는지 확인하는 견본",
    difficulty: "심화하",
    insight:
      "분수보다 큰 대분수를 기준으로 분수 몫을 얻고 한 상자의 절반과 비교한다.",
    prerequisites: [earlier, "e5-1-4-4-c2"],
    prompt: tex`견본 한 상자에 넣을 모래는 ${inputMixed("@", "@", "@")}킬로그램이다. 지금 담은 모래는 ${u("@", "@")}킬로그램이다. 지금 담은 양은 한 상자 분량의 얼마인지 구하고, 한 상자의 절반보다 얼마나 더 많거나 적은지 한 상자 분량의 분수로 쓰시오.`,
    editions: [
      [1, 1, 3, 5, 6],
      [1, 1, 4, 4, 7],
      [1, 2, 5, 3, 4],
      [1, 3, 8, 5, 9],
    ],
    explain([w, r, d, a, b]) {
      const n = w * d + r,
        p = a * d,
        q = b * n;
      const gap = f(Math.abs(2 * p - q), 2 * q),
        more = p * 2 > q;
      return response(
        `한 상자의 ${f(p, q)}, 절반보다 ${gap} ${more ? "많다" : "적다"}`,
        mark(
          `한 상자의 대분수를 가분수로 바꾸면 ${u(1, d)}킬로그램 조각이 ${m(w + "×" + d + "+" + r + "=" + n)}개이므로 ${u(n, d)}킬로그램이다.`,
          "자연수 부분의 단위 조각 수를 계산했다.",
          "한 킬로그램을 같은 단위 조각으로 바꿔 모두 더해도 된다.",
          "자연수 부분과 분자를 바로 더했다.",
        ),
        mark(
          `담은 양을 한 상자의 양으로 나눈다. 나누는 분수만 뒤집어 곱하면 ${division(a, b, n, d)}이다.`,
          "담은 양을 기준이 되는 한 상자 양으로 나누었다.",
          "같은 크기의 조각 수로 바꿔 나눌 수 있다.",
          "한 상자 양을 담은 양으로 나누었다.",
        ),
        mark(
          `담은 부분과 절반을 분모 ${m(2 * q)}으로 통분하면 ${u(2 * p, 2 * q)}, ${u(q, 2 * q)}이다. 그래서 담은 부분은 한 상자의 절반보다 ${gap} ${more ? "많다" : "적다"}.`,
          "몫을 절반과 비교해 큰지 작은지 알아냈다.",
          "절반 분량의 무게와 현재 무게의 차를 한 상자 분량으로 나누어도 된다.",
          "킬로그램의 차를 한 상자에 대한 분수로 그대로 썼다.",
        ),
      );
    },
    check([w, r, d, a, b]) {
      const full = w * d + r;
      const top = a * d,
        bottom = b * full;
      need(r < d && top < bottom && 2 * top !== bottom);
      return proof(
        `한 상자의 ${f(top, bottom)}, 절반보다 ${f(Math.abs(2 * top - bottom), 2 * bottom)} ${2 * top > bottom ? "많다" : "적다"}`,
        u(full, d),
        equals(top, bottom),
        [u(2 * top, 2 * bottom), u(bottom, 2 * bottom)],
      );
    },
  }),
  family({
    key: "pool-by-source",
    title: "필요한 작업량 중 이어서 연마할 수 있는 부분",
    difficulty: "심화하",
    insight:
      "대분수 총량에서 먼저 고정된 작업을 제외하고 남은 길이를 진분수 길이의 작업 단위로 읽는다.",
    prerequisites: [earlier, "e5-1-5-4-c2"],
    prompt: tex`나무판 ${inputMixed("@", "@", "@")}미터를 연마한다. 그중 ${inputMixed("@", "@", "@")}미터는 별도로 손질하고, 나머지는 ${u("@", "@")}미터를 한 작업 단위로 정한 기계에 넣는다. 마지막 작업 단위의 일부도 분수로 셀 때 기계에서 몇 작업 단위를 처리하는지 구하고, 몫에 한 작업 단위의 길이를 곱해 검산하시오.`,
    editions: [
      [3, 1, 4, 1, 3, 4, 2, 3],
      [4, 1, 5, 2, 4, 5, 3, 4],
      [5, 2, 7, 2, 6, 7, 4, 5],
      [4, 1, 6, 1, 5, 6, 3, 7],
    ],
    explain([a, b, d, c, e, g, p, q]) {
      const k = lcm(d, g),
        x = a * k + (b * k) / d,
        y = c * k + (e * k) / g,
        remain = x - y;
      const ans = f(remain * q, k * p);
      return response(
        `${ans}작업 단위`,
        mark(
          `기계에는 별도로 손질한 길이를 빼고 넣는다. 두 대분수를 ${u(x, k)}, ${u(y, k)}미터로 고치면 분자끼리 빼서 ${mixed(remain, k)}미터가 남는다.`,
          "한 대분수를 가분수로 고쳤다.",
          "자연수 부분에서 일을 받아 내려 같은 분모의 분수로 빼도 된다.",
          "전체 나무판을 남김없이 기계에 넣는다고 보았다.",
        ),
        mark(
          `남은 길이는 ${u(remain, k)}미터이다. 이 길이를 한 작업 단위의 길이 ${u(p, q)}미터로 나누면 ${division(remain, k, p, q)}작업 단위이다.`,
          "남은 길이를 한 작업 단위의 길이로 나누는 식을 썼다.",
          "공통분모의 조각을 세는 나눗셈으로도 구할 수 있다.",
          "처리할 길이에 한 작업 단위의 길이를 곱했다.",
        ),
        mark(
          tex`구한 몫을 작업 단위의 길이에 곱하면 ${m(tex`${ans.slice(1, -1)}\times${u(p, q).slice(1, -1)}=${u(remain, k).slice(1, -1)}`)}미터가 된다. 실제 기계에 넣는 길이와 같으므로 몫이 맞다.`,
          "몫에 한 작업 단위의 길이를 곱하는 식을 세웠다.",
          "온 작업 단위와 마지막 일부의 실제 길이를 따로 더해도 된다.",
          "몫을 한 작업 단위의 길이로 한 번 더 나누었다.",
        ),
      );
    },
    check([a, b, d, c, e, g, p, q]) {
      const k = lcm(d, g),
        x = ((a * d + b) * k) / d,
        y = ((c * g + e) * k) / g;
      need(x > y && b < d && e < g);
      const answer = f((x - y) * q, k * p);
      return proof(
        `${answer}작업 단위`,
        [u(x, k), u(y, k), mixed(x - y, k)],
        equals((x - y) * q, k * p),
        `=${u(x - y, k).slice(1, -1)}$`,
      );
    },
  }),
  family({
    key: "threshold-combined-crates",
    title: "두 번 모은 시료를 함께 옮길 때 필요한 통 수",
    difficulty: "심화중",
    insight:
      "오전과 오후의 대분수 양을 합칠 수 있을 때 최소 통 수를 정하고, 합치기 전과 비교해 통 수가 줄어드는 조건을 살핀다.",
    prerequisites: [earlier, "e5-1-5-2-c2", "e5-2-1-4-c3"],
    prompt: tex`오전에 ${inputMixed("@", "@", "@")}리터, 오후에 ${inputMixed("@", "@", "@")}리터의 시료를 모았다. 한 운반 통에는 최대 ${inputMixed("@", "@", "@")}리터를 담을 수 있다. 오전과 오후의 시료를 섞어 담아도 된다. 전부 옮기는 최소 통 수와, 오전용과 오후용 통을 따로 쓸 때 각각 필요한 최소 통 수를 구하시오.`,
    editions: [
      [2, 1, 4, 3, 1, 4, 1, 1, 2],
      [3, 1, 3, 4, 1, 3, 2, 1, 4],
      [4, 1, 4, 4, 1, 4, 1, 3, 4],
      [2, 1, 2, 5, 1, 2, 2, 2, 3],
    ],
    explain([a, b, c, d, e, g, w, r, s]) {
      const k = lcm(lcm(c, g), s),
        x = ((a * c + b) * k) / c,
        y = ((d * g + e) * k) / g,
        v = ((w * s + r) * k) / s;
      const first = Math.ceil(x / v),
        second = Math.ceil(y / v),
        both = Math.ceil((x + y) / v);
      return response(
        `한데 담으면 ${m(both)}개, 따로 담으면 오전 ${m(first)}개, 오후 ${m(second)}개`,
        mark(
          `세 대분수를 가분수로 바꾸어 ${u(1, k)}리터 단위로 통분한다. 오전은 ${u(x, k)}, 오후는 ${u(y, k)}, 한 통의 최대 용량은 ${u(v, k)}리터이다.`,
          "시료량과 통의 용량을 같은 단위로 바꿨다.",
          "각 양을 따로 가분수로 쓰고 뒤집어 곱해도 된다.",
          "시료의 정수 부분만 합쳤다.",
        ),
        mark(
          tex`시료 전체는 ${u(x + y, k)}리터이다. 한 통의 최대 용량으로 나누면 ${m(tex`${x + y}\div${v}=${f(x + y, v).slice(1, -1)}`)}이다. ${m(both - 1)}통의 최대 양은 ${u((both - 1) * v, k)}리터라 부족하고, ${m(both)}통의 최대 양은 ${u(both * v, k)}리터라 충분하다.`,
          "전체 양을 최대 용량으로 나누었다.",
          "한 통씩 채우며 마지막 통에도 들어가는지 확인해도 된다.",
          "마지막에 덜 찬 통을 빼고 셌다.",
        ),
        mark(
          tex`오전과 오후를 따로 담으면 각각 ${m(tex`${x}\div${v}=${f(x, v).slice(1, -1)}`)}, ${m(tex`${y}\div${v}=${f(y, v).slice(1, -1)}`)}통 분량이다. 따라서 오전은 ${m(first)}개, 오후는 ${m(second)}개가 필요하다. 따로 담은 마지막 두 통에는 각각 ${u(x % v, k)}, ${u(y % v, k)}리터가 든다. 두 양의 합은 ${u((x % v) + (y % v), k)}리터로 한 통의 최대 양 ${u(v, k)}리터${both < first + second ? "에 들어가므로 한 통을 줄일 수 있다." : "보다 많으므로 합쳐도 통 수가 줄지 않는다."}`,
          "오전이나 오후의 최소 통 수 중 하나만 구했다.",
          "각각 필요한 양을 운반 통의 배수와 비교해도 된다.",
          "합친 뒤의 통 수를 오전과 오후에 그대로 나누었다.",
        ),
      );
    },
    check([a, b, c, d, e, g, w, r, s]) {
      const k = c * g * s,
        x = (a * c + b) * g * s,
        y = (d * g + e) * c * s,
        v = (w * s + r) * c * g;
      const fit = (stock: number) =>
        range(1, Math.ceil(stock / v) + 1).find((n) => n * v >= stock)!;
      const n = fit(x + y),
        i = fit(x),
        j = fit(y);
      need(x % v !== 0 && y % v !== 0);
      const units = lcm(lcm(c, g), s);
      return proof(
        `한데 담으면 ${m(n)}개, 따로 담으면 오전 ${m(i)}개, 오후 ${m(j)}개`,
        [u((x * units) / k, units), "통분"],
        [equals(x + y, v), n],
        [equals(x, v), equals(y, v), i, j],
      );
    },
  }),
  family({
    key: "average-and-extra-team",
    title: "평균 납품량을 유지하며 새 팀까지 늘리기",
    difficulty: "심화중",
    insight:
      "대분수 평균을 총량으로 되돌려 새 평균을 맞출 추가량을 만들고, 그 추가량만 출고 단위로 환산한다.",
    prerequisites: [earlier, "e5-1-5-4-c2", "e5-2-2-1-c2"],
    prompt: tex`공방 ${m("@")}곳이 납품한 천은 한 곳당 평균 ${inputMixed("@", "@", "@")}미터였다. 공방 한 곳이 추가로 납품한 뒤에는 한 곳당 평균이 ${inputMixed("@", "@", "@")}미터가 되었다. 추가한 공방의 천만 ${inputMixed("@", "@", "@")}미터가 한 묶음인 기준으로 세면 몇 묶음인가? 묶음의 일부도 분수로 센다.`,
    editions: [
      [3, 2, 1, 4, 2, 3, 4, 1, 1, 2],
      [4, 3, 1, 5, 3, 3, 5, 1, 3, 4],
      [5, 2, 1, 3, 2, 1, 2, 1, 2, 5],
      [2, 4, 1, 6, 4, 5, 6, 2, 1, 3],
    ],
    explain([n, a, b, c, d, e, g, w, r, s]) {
      const k = lcm(lcm(c, g), s),
        x = (((a * c + b) * k) / c) * n,
        y = (((d * g + e) * k) / g) * (n + 1),
        v = ((w * s + r) * k) / s;
      const extra = y - x;
      const answer = f(extra, v);
      return response(
        `${answer}묶음 몫`,
        mark(
          `평균에 공방 수를 곱해야 전체 길이가 된다. 처음 평균을 가분수 ${u(a * c + b, c)}로 고쳐 ${m(n)}을 곱하면 ${u(x, k)}미터이다. 나중 평균 ${u(d * g + e, g)}에는 ${m(n + 1)}을 곱해야 하므로 나중 전체는 ${u(y, k)}미터이다.`,
          "처음이나 나중 총량 중 하나를 올바르게 구했다.",
          "평균 길이를 공방 수만큼 더해도 된다.",
          "추가된 뒤의 평균에도 처음 공방 수를 곱했다.",
        ),
        mark(
          `추가로 납품한 공방의 양은 총량의 차이다. 분모를 ${m(k)}으로 맞추어 ${u(y, k)}에서 ${u(x, k)}를 빼면 ${u(extra, k)}미터이다.`,
          "두 총량의 차를 구하는 식을 세웠다.",
          "평균이 오른 양을 처음 공방 수만큼 모은 뒤 새 평균과 더해도 된다.",
          "평균의 차를 새 공방의 전체 납품량으로 삼았다.",
        ),
        mark(
          tex`한 묶음의 길이를 가분수로 고쳐 ${u(v, k)}미터로 쓴다. 두 가분수는 분모가 같으므로 분자끼리 나누어 ${m(tex`${extra}\div${v}=${answer.slice(1, -1)}`)}묶음 몫을 얻는다.`,
          "새 공방의 길이를 묶음 하나의 길이로 나누었다.",
          "묶음의 길이를 뒤집어 곱하여 구해도 된다.",
          "나중 전체 길이를 한 묶음의 길이로 나누었다.",
        ),
      );
    },
    check([n, a, b, c, d, e, g, w, r, s]) {
      const t = c * g,
        first = (a * c + b) * g * n,
        last = (d * g + e) * c * (n + 1);
      const extra = last - first;
      need(extra > 0);
      const k = lcm(lcm(c, g), s);
      return proof(
        `${f(extra * s, t * (w * s + r))}묶음 몫`,
        [u((first * k) / t, k), u((last * k) / t, k)],
        u((extra * k) / t, k),
        equals(extra * s, t * (w * s + r)),
      );
    },
  }),
  family({
    key: "two-rails-two-lengths",
    title: "두 레일에 긴 부품을 나누어 배치한 뒤 짧은 부품 늘리기",
    difficulty: "심화상",
    insight:
      "긴 부품의 고정 주문을 두 원재료에 배치한 뒤 남는 길이를 따로 나누어 짧은 부품 합을 최대로 한다.",
    prerequisites: [earlier, "e5-2-1-5-c3", "e5-1-5-4-c2"],
    prompt: tex`가 레일은 ${inputMixed("@", "@", "@")}미터, 나 레일은 ${inputMixed("@", "@", "@")}미터이다. 긴 부품은 한 개에 ${inputMixed("@", "@", "@")}미터이고 모두 ${m("@")}개가 반드시 필요하다. 그 뒤 남은 레일에서 ${u("@", "@")}미터짜리 짧은 부품을 최대한 많이 자른다. 레일을 자를 때 줄어드는 길이는 없으나 떨어진 두 토막을 이을 수 없다. 짧은 부품을 가장 많이 얻으려면 각 레일에서 긴 부품을 몇 개씩 잘라야 하는가? 그때의 짧은 부품 수를 구하시오.`,
    editions: [
      [5, 3, 4, 6, 2, 4, 1, 1, 4, 5, 2, 3],
      [8, 1, 3, 7, 1, 3, 2, 1, 3, 4, 3, 4],
      [6, 4, 5, 9, 4, 5, 2, 1, 5, 5, 4, 5],
      [8, 4, 6, 10, 1, 6, 2, 1, 6, 6, 5, 6],
    ],
    explain([a, b, c, d, e, g, h, j, k, n, p, q]) {
      const t = lcm(lcm(lcm(c, g), k), q);
      const x = ((a * c + b) * t) / c,
        y = ((d * g + e) * t) / g,
        long = ((h * k + j) * t) / k,
        short = (p * t) / q;
      const lo = Math.max(0, n - Math.floor(y / long)),
        hi = Math.min(n, Math.floor(x / long));
      const rows = range(lo, hi).map((i) => {
        const left = x - i * long,
          right = y - (n - i) * long;
        return {
          i,
          left,
          right,
          count: Math.floor(left / short) + Math.floor(right / short),
        };
      });
      const { i, count } = only(
        rows.filter((r) => r.count === Math.max(...rows.map((x) => x.count))),
      );
      return response(
        `긴 부품 가 ${m(i)}개, 나 ${m(n - i)}개. 짧은 부품 총 ${m(count)}개`,
        mark(
          `세 대분수와 짧은 부품 길이를 ${u(1, t)}미터 단위로 고치면 가와 나 레일은 ${m(x)}, ${m(y)}조각, 긴 부품과 짧은 부품은 각각 ${m(long)}, ${m(short)}조각이다. 한 레일에서 긴 부품은 가에서 최대 ${m(Math.floor(x / long))}개, 나에서 최대 ${m(Math.floor(y / long))}개 나온다. 둘의 합이 ${m(n)}개여야 하므로 가에서 자를 긴 부품 수는 ${m(lo)}개부터 ${m(hi)}개까지이다.`,
          "양쪽 레일에서 자를 수 있는 긴 부품 수의 상한을 구했다.",
          "긴 부품의 길이를 차례로 빼며 배치 가능한 양을 확인해도 된다.",
          "두 레일의 길이를 합해 어느 레일에서도 원하는 만큼 자를 수 있다고 했다.",
        ),
        mark(
          tex`${rows.map(({ i, left, right, count }) => tex`가에서 긴 부품을 ${m(i)}개 자르면 나에서는 ${m(n - i)}개를 잘라야 한다. 남은 조각은 가 ${m(left)}, 나 ${m(right)}이다. 각각 ${m(tex`${left}\div${short}`)}, ${m(tex`${right}\div${short}`)}의 온전한 몫을 더하면 짧은 부품은 ${m(count)}개이다.`).join(" ")}`,
          "가능한 배치 중 한 가지에서 두 레일의 짧은 부품 수를 구했다.",
          "짧은 부품 길이를 남은 레일에서 여러 번 빼 보아도 된다.",
          "남은 레일을 먼저 합쳐 자를 수 있는 것으로 보았다.",
        ),
        mark(
          `모든 배치의 짧은 부품 합은 ${m(rows.map((r) => r.count).join(", "))}개이다. 가장 큰 ${m(count)}개는 가에서 긴 부품 ${m(i)}개, 나에서 ${m(n - i)}개를 자르는 경우에만 나온다.`,
          "짧은 부품이 가장 많은 배치를 골랐다.",
          "최댓값 배치에서 실제 길이가 넘지 않는지 곱하여 확인해도 된다.",
          "배치마다 긴 부품 총수가 같은데 긴 부품 수로 비교했다.",
        ),
      );
    },
    check([a, b, c, d, e, g, h, j, k, n, p, q]) {
      const t = c * g * k * q;
      const x = ((a * c + b) * t) / c,
        y = ((d * g + e) * t) / g,
        long = ((h * k + j) * t) / k,
        short = (p * t) / q;
      const rows = range(0, n).flatMap((i) => {
        const left = x - i * long,
          right = y - (n - i) * long;
        if (left < 0 || right < 0) return [];
        const count = Math.floor(left / short) + Math.floor(right / short);
        return [{ i, count }];
      });
      need(rows.length >= 2);
      const { i, count } = only(
        rows.filter((r) => rows.every((s) => r.count >= s.count)),
      );
      const units = lcm(lcm(lcm(c, g), k), q);
      return proof(
        `긴 부품 가 ${m(i)}개, 나 ${m(n - i)}개. 짧은 부품 총 ${m(count)}개`,
        [u(1, units), rows[0].i, rows.at(-1)!.i],
        [
          count,
          m(((x - i * long) * units) / t),
          m(((y - (n - i) * long) * units) / t),
        ],
        m(rows.map((r) => r.count).join(", ")),
      );
    },
  }),
  family({
    key: "two-resource-limits",
    title: "천과 끈 중 어느 쪽이 먼저 부족해지는지 따지는 생산안",
    difficulty: "심화상",
    insight:
      "각 생산안에서 두 대분수 자원의 나눗셈을 따로 하고 더 작은 온전한 몫을 골라 가능한 완성 개수를 비교한다.",
    prerequisites: [earlier, "e5-2-1-5-c3", "e5-1-4-4-c2"],
    prompt: tex`천은 ${inputMixed("@", "@", "@")}미터, 끈은 ${inputMixed("@", "@", "@")}미터 있다. 아래 세 방법 중 하나만 골라 장식품을 만든다. 가의 한 개에는 천 ${inputMixed("@", "@", "@")}미터와 끈 ${u("@", "@")}미터, 나의 한 개에는 천 ${inputMixed("@", "@", "@")}미터와 끈 ${u("@", "@")}미터, 다의 한 개에는 천 ${inputMixed("@", "@", "@")}미터와 끈 ${u("@", "@")}미터가 필요하다. 장식품을 가장 많이 만들 수 있는 방법과 완성 개수를 구하고, 그 방법으로 한 개 더 만들 수 없는 까닭을 설명하시오.`,
    editions: [
      [8, 3, 4, 5, 1, 2, 1, 1, 4, 5, 6, 1, 1, 2, 2, 3, 1, 3, 4, 1, 2],
      [10, 1, 2, 5, 1, 2, 1, 1, 4, 5, 6, 1, 1, 2, 2, 3, 1, 3, 4, 1, 2],
      [12, 1, 2, 4, 1, 4, 1, 1, 4, 5, 6, 1, 1, 2, 2, 3, 1, 3, 4, 1, 2],
      [13, 1, 2, 5, 1, 2, 1, 1, 4, 5, 6, 1, 1, 2, 2, 3, 1, 3, 4, 1, 2],
    ],
    explain([a, b, c, d, e, g, h, j, k, p, q, l, n, v, r, s, w, x, y, z, t]) {
      const u1 = a * c + b,
        u2 = d * g + e;
      const rows = [
        [h, j, k, p, q],
        [l, n, v, r, s],
        [w, x, y, z, t],
      ].map(([whole, num, den, rope, rd], i) => {
        const cloth = whole * den + num;
        const limit1 = Math.floor((u1 * den) / (c * cloth)),
          limit2 = Math.floor((u2 * rd) / (g * rope));
        return {
          name: ["가", "나", "다"][i],
          cloth,
          den,
          rope,
          rd,
          limit1,
          limit2,
          count: Math.min(limit1, limit2),
        };
      });
      const chosen = only(
        rows.filter((r) => rows.every((x) => r.count >= x.count)),
      );
      const limiting = chosen.limit1 < chosen.limit2 ? "천" : "끈";
      return response(
        `${chosen.name} 방법, ${m(chosen.count)}개`,
        mark(
          `재고를 가분수로 고치면 천은 ${u(u1, c)}미터, 끈은 ${u(u2, g)}미터이다. 방법별로 천 한 개의 사용량도 ${rows.map(({ cloth, den }) => u(cloth, den)).join(", ")}미터로 고친다. 두 재료는 따로 나누어야 한다.`,
          "한 재고와 한 방법의 소요량을 가분수로 고쳤다.",
          "두 재료의 공통분모를 따로 잡아 자연수 조각 수로 환산해도 된다.",
          "천과 끈의 양을 합쳐 한 재료처럼 보았다.",
        ),
        mark(
          `${rows.map(({ name, cloth, den, rope, rd, limit1, limit2, count }) => `${name}는 ${division(u1, c, cloth, den)}에서 천으로 ${m(limit1)}개까지, ${division(u2, g, rope, rd)}에서 끈으로 ${m(limit2)}개까지 만들 수 있다. 따라서 두 재료를 함께 쓰면 ${m(count)}개까지이다.`).join(" ")}`,
          "한 가지 방법에서 더 적게 만들 수 있는 재료의 개수 제한을 구했다.",
          "한 개당 소요량을 반복해 더하여 각 재료가 먼저 부족해지는 수를 확인해도 된다.",
          "두 재료가 허용하는 개수 중 큰 값을 골랐다.",
        ),
        mark(
          `세 방법의 가능 개수는 ${m(rows.map((r) => r.count).join(", "))}개이므로 ${chosen.name} 방법이 가장 많이 만든다. ${m(chosen.count + 1)}개를 만들려면 ${limiting}이 ${limiting === "천" ? f((chosen.count + 1) * chosen.cloth, chosen.den) : f((chosen.count + 1) * chosen.rope, chosen.rd)}미터 필요하여 재고 ${limiting === "천" ? u(u1, c) : u(u2, g)}미터를 넘는다.`,
          "가장 많이 만드는 방법을 고르고 부족해지는 재료를 찾았다.",
          "한 개를 더 만들기 위해 필요한 추가 양을 계산해도 된다.",
          "다른 방법이 덜 만드는 이유를 수치 없이 순서만으로 판단했다.",
        ),
      );
    },
    check([a, b, c, d, e, g, ...data]) {
      const stock1 = a * c + b,
        stock2 = d * g + e;
      const rows = range(0, 2).map((i) => {
        const [whole, num, den, p, q] = data.slice(i * 5, i * 5 + 5);
        const cloth = whole * den + num;
        const fits = (n: number) =>
          n * cloth * c <= stock1 * den && n * p * g <= stock2 * q;
        const count = range(1, stock1 * den + stock2 * q).filter(fits).length;
        return { name: ["가", "나", "다"][i], count, cloth, den, p, q };
      });
      const winner = only(
        rows.filter((r) => rows.every((x) => r.count >= x.count)),
      );
      const failCloth =
        (winner.count + 1) * winner.cloth * c > stock1 * winner.den;
      const failRope = (winner.count + 1) * winner.p * g > stock2 * winner.q;
      need(failCloth !== failRope);
      return proof(
        `${winner.name} 방법, ${m(winner.count)}개`,
        [u(stock1, c), u(stock2, g)],
        rows.map((r) => `${m(r.count)}개까지이다`),
        [
          m(rows.map((r) => r.count).join(", ")),
          failCloth
            ? f((winner.count + 1) * winner.cloth, winner.den)
            : f((winner.count + 1) * winner.p, winner.q),
        ],
      );
    },
  }),
];
