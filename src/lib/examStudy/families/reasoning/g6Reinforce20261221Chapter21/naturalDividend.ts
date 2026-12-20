import { lcm } from "@/lib/elementary/math";
import {
  equals,
  f,
  forLesson,
  fraction as u,
  mark,
  math as m,
  only,
  proof,
  range,
  requireCondition as need,
  response,
  tex,
} from "./shared";

const family = forLesson(3);
const earlier = "e6-2-1-1-c1";

export const naturalDividend = [
  family({
    key: "whole-cups-per-row",
    title: "가득 채운 컵을 여러 줄에 같은 수로 놓기",
    difficulty: "심화하",
    insight:
      "분수 용량을 기준으로 가득 찬 컵을 먼저 센 뒤, 그 컵만 자연수 줄 수로 등분한다.",
    prerequisites: [earlier, "e6-1-1-1-c1"],
    prompt: tex`차 ${m("@")}리터를 컵 하나에 ${u("@", "@")}리터씩 담는다. 가득 찬 컵만 사용하여 ${m("@")}줄에 같은 수로 가능한 많이 놓는다. 한 줄의 컵 수와 줄에 놓지 못한 가득 찬 컵 수를 구하시오. 차를 담고 난 뒤 가득 찬 컵을 더 만들 수 없는 까닭도 설명하시오.`,
    editions: [
      [4, 3, 5, 4],
      [5, 4, 7, 3],
      [6, 5, 8, 4],
      [7, 4, 9, 4],
    ],
    explain([n, p, d, r]) {
      const x = n * d,
        q = Math.floor(x / p),
        s = x % p,
        per = Math.floor(q / r);
      return response(
        `한 줄 ${m(per)}개, 놓지 못한 가득 찬 컵 ${m(q % r)}개`,
        mark(
          tex`차 ${m(n)}리터를 ${u(1, d)}리터 조각으로 세면 ${m(x)}조각이다. 한 컵에 ${m(p)}조각씩 들므로 ${m(tex`${x}=${p}\times${q}+${s}`)}에서 가득 찬 컵은 ${m(q)}개이다.`,
          "자연수를 단위분수 조각 수로 바꿨다.",
          "양쪽을 분모가 같은 분수로 쓰고 분자끼리 나누어도 된다.",
          "자연수 리터 수를 한 컵의 분자로 바로 나누었다.",
        ),
        mark(
          `남은 차는 ${u(s, d)}리터이다. 한 컵의 ${u(p, d)}리터보다 적으므로 가득 찬 컵을 더 만들 수 없다.`,
          "남은 조각 수를 구했다.",
          "완전히 채울 수 있는 컵 수의 바로 다음 수에 필요한 양과 비교해도 된다.",
          "남은 조각들을 가득 찬 컵 한 개로 셌다.",
        ),
        mark(
          tex`줄에 놓을 수 있는 가득 찬 컵만 ${m(r)}줄로 나눈다. ${m(tex`${q}=${r}\times${per}+${q % r}`)}이므로 한 줄에 ${m(per)}개가 놓이고 가득 찬 컵 ${m(q % r)}개는 줄 밖에 남는다.`,
          "가득 찬 컵을 줄 수로 나누었다.",
          "줄에 한 개씩 돌려 놓고 남은 컵을 세어도 된다.",
          "남은 차의 조각 수를 줄에 놓지 못한 컵 수로 썼다.",
        ),
      );
    },
    check([n, p, d, r]) {
      need(p < d && (n * d) % p > 0);
      const q = only(
        range(0, n * d).filter((k) => p * k <= n * d && p * (k + 1) > n * d),
      );
      const per = only(
        range(0, q).filter((k) => r * k <= q && r * (k + 1) > q),
      );
      need(q - r * per > 0);
      return proof(
        `한 줄 ${m(per)}개, 놓지 못한 가득 찬 컵 ${m(q - r * per)}개`,
        [n * d, q],
        u(n * d - p * q, d),
        [per, q - r * per],
      );
    },
  }),
  family({
    key: "retained-samples",
    title: "시료 몇 통을 꺼낸 뒤 남는 전체 시료의 몫",
    difficulty: "심화하",
    insight:
      "자연수 리터를 분수 용량으로 나눈 개수를 새 전체로 삼아 보관용의 분수를 구한다.",
    prerequisites: [earlier, "e3-2-4-3-c3"],
    prompt: tex`물 ${m("@")}리터를 통마다 ${u("@", "@")}리터씩 남김없이 담았다. 가득 채운 통 중 ${m("@")}개를 검사실로 보냈다. 보관실에 남은 통 수와, 그 안의 물이 처음 전체 물의 몇 분의 몇인지 구하시오.`,
    editions: [
      [4, 2, 7, 5],
      [6, 3, 8, 7],
      [8, 4, 9, 5],
      [10, 5, 11, 9],
    ],
    explain([n, p, d, k]) {
      const all = (n * d) / p,
        kept = all - k;
      return response(
        `남은 통 ${m(kept)}개, 처음 물의 ${f(kept, all)}`,
        mark(
          tex`자연수 ${m(n)}을 분수 ${u(n * d, d)}로 나타내면 한 통의 분모와 같다. ${m(tex`${n * d}\div${p}=${all}`)}이므로 처음 가득 찬 통은 ${m(all)}개이다.`,
          "물의 전체를 통과 같은 분수 단위로 고쳤다.",
          "한 통을 계속 더해 전체와 같아지는 횟수를 구해도 된다.",
          "전체 물의 리터 수를 통 수로 삼았다.",
        ),
        mark(
          `검사실로 ${m(k)}개를 보냈다. ${m(all + "-" + k + "=" + kept)}이므로 보관실에 ${m(kept)}개가 남는다.`,
          "보낸 통 수와 남을 통 수를 구별했다.",
          "전체를 보낸 통과 남은 통으로 나누어 생각해도 된다.",
          "검사실에 보낸 통 수를 답했다.",
        ),
        mark(
          `통 한 개의 물의 양은 모두 같다. 처음 ${m(all)}통 중 ${m(kept)}통이 남으므로 그 물은 처음 물의 ${f(kept, all)}이다.`,
          "기준 전체를 통 수로 놓았다.",
          "남은 물의 리터 수를 구하고 처음 리터 수로 나누어도 된다.",
          "남은 통 수를 처음 리터 수와 비교했다.",
        ),
      );
    },
    check([n, p, d, k]) {
      need(p < d && (n * d) % p === 0 && k * p < n * d);
      const volume = n * d - k * p;
      const kept = volume / p;
      return proof(
        `남은 통 ${m(kept)}개, 처음 물의 ${f(volume, n * d)}`,
        (n * d) / p,
        equals(kept),
        f(volume, n * d),
      );
    },
  }),
  family({
    key: "litre-boundaries",
    title: "통을 바꾸기 전에 컵이 가득 차는 양",
    difficulty: "심화중",
    insight:
      "누적된 두 자연수 양에서 각각 온 컵과 분수 컵을 구하고, 처음 통을 넘긴 뒤에 완성되는 컵만 분리한다.",
    prerequisites: [earlier, "e5-2-1-5-c3"],
    prompt: tex`앞 통에 ${m("@")}리터, 뒤 통에 ${m("@")}리터의 물이 있다. 앞 통부터 쓰고, 컵 한 개에 ${u("@", "@")}리터씩 차례로 담는다. 앞 통이 비었을 때 덜 찬 컵이 있으면 뒤 통의 물을 먼저 그 컵에 이어 채운다. 앞 통이 비는 순간까지 가득 찬 컵 수와, 그 뒤에 가득 차는 컵 수를 각각 구하시오. 앞 통과 뒤 통의 물이 한 컵에 함께 들어가는지도 설명하시오.`,
    editions: [
      [2, 2, 3, 7],
      [3, 2, 4, 9],
      [5, 3, 5, 8],
      [3, 4, 5, 9],
    ],
    explain([a, b, p, d]) {
      const before = a * d,
        total = (a + b) * d,
        first = Math.floor(before / p),
        all = Math.floor(total / p);
      const rest = before % p;
      return response(
        `앞 통이 빌 때까지 ${m(first)}개, 그 뒤 ${m(all - first)}개, 두 통의 물이 ${rest ? "한 컵에 함께 들어간다" : "한 컵에 함께 들어가지 않는다"}`,
        mark(
          tex`한 조각을 ${u(1, d)}리터로 잡으면 앞 통은 ${m(before)}조각이고 컵 한 개는 ${m(p)}조각이다. ${m(tex`${before}=${p}\times${first}+${rest}`)}이므로 앞 통이 비기까지 ${m(first)}개가 가득 찬다.`,
          "앞 통의 양을 한 컵의 양으로 나누었다.",
          "컵을 채울 때마다 앞 통에서 줄어드는 조각을 세어도 된다.",
          "덜 찬 컵을 가득 찬 컵에 넣었다.",
        ),
        mark(
          `앞 통에서 가득 찬 컵을 만들고 남은 양은 ${u(rest, d)}리터이다. ${rest ? `컵 하나의 ${u(p, d)}리터보다 적어 다음 컵에 뒤 통의 물을 이어 붓는다.` : "나머지가 없으므로 뒤 통은 새 컵부터 담는다."}`,
          "나머지가 있는지 확인했다.",
          "앞 통의 양이 한 컵 용량의 자연수 배인지 확인해도 된다.",
          "두 통이 있으면 항상 경계에서 섞인다고 했다.",
        ),
        mark(
          tex`두 통을 모두 쓰면 조각이 ${m(total)}개이다. ${m(tex`${total}\div${p}`)}의 자연수 부분이 ${m(all)}이므로 모두 ${m(all)}개를 가득 채운다. 여기서 앞 통이 빌 때까지 채운 컵을 빼면 그 뒤에 채운 컵은 ${m(all - first)}개이다.`,
          "두 통을 합한 양으로 전체 가득 찬 컵 수를 구했다.",
          "앞 통에서 덜 찬 컵 안의 물과 뒤 통 전체를 합한 뒤 나누어도 된다.",
          "뒤 통만 나누어 앞 통에서 덜 찬 컵에 남아 있던 물을 빼먹었다.",
        ),
      );
    },
    check([a, b, p, d]) {
      need(p < d);
      const boundaries = range(1, (a + b) * d).filter((n) => n % p === 0);
      const first = boundaries.filter((n) => n <= a * d).length;
      const rest = a * d - p * first;
      const later = boundaries.length - first;
      return proof(
        `앞 통이 빌 때까지 ${m(first)}개, 그 뒤 ${m(later)}개, 두 통의 물이 ${rest ? "한 컵에 함께 들어간다" : "한 컵에 함께 들어가지 않는다"}`,
        [a * d, first],
        u(rest, d),
        [boundaries.length, later],
      );
    },
  }),
  family({
    key: "full-trays-only",
    title: "통과 운반판에 모두 빈자리가 없는 최소 양",
    difficulty: "심화중",
    insight:
      "자연수 리터를 같은 분수 조각으로 바꾸고 한 운반판에 필요한 조각의 배수에서 처음 온 리터를 찾는다.",
    prerequisites: [earlier, "e5-1-2-5-c2"],
    prompt: tex`한 통에는 ${u("@", "@")}리터씩 꼭 채우고 운반판 한 장에는 통을 ${m("@")}개씩 빈자리 없이 올린다. 원액은 리터 수가 자연수가 되게만 살 수 있으며 모두 사용해야 한다. 운반판을 한 장 이상 마련하려 할 때 사야 할 원액의 최소 양과 그때 쓰는 운반판 수를 구하시오.`,
    editions: [
      [2, 7, 3],
      [3, 8, 4],
      [4, 9, 3],
      [5, 12, 6],
    ],
    explain([p, d, k]) {
      const row = p * k,
        total = lcm(d, row);
      return response(
        `${m(total / d)}리터, 운반판 ${m(total / row)}장`,
        mark(
          `분모가 ${m(d)}인 조각으로 세면 $1$리터에 ${m(d)}조각, 한 통에 ${m(p)}조각이 있다. 운반판 하나를 가득 채우는 양은 ${m(tex`${p}\times${k}=${row}`)}조각이다.`,
          "한 통에 드는 조각 수를 구했다.",
          "분수에 운반판 하나의 통 수를 곱해도 된다.",
          "통의 수만 세고 물의 양으로 바꾸지 않았다.",
        ),
        mark(
          `사 온 양의 조각 수는 ${m(d)}의 배수이다. 나누고 남기지 않으려면 ${m(row)}의 배수이기도 해야 한다. 처음 만나는 양의 공배수는 ${m(total)}이므로 최소량은 ${m(total / d)}리터이다.`,
          "사 온 양과 쓸 양이 모두 배수 조건을 만족해야 함을 설명했다.",
          "운반판 한 장씩 늘리면서 리터 수가 처음으로 자연수가 되는 때를 찾아도 된다.",
          "두 수의 합을 최소로 샀다.",
        ),
        mark(
          tex`그 양을 통 크기로 나누면 같은 분모의 분자끼리 나눈 ${m(tex`${total}\div${p}=${total / p}`)}통이 나온다. 운반판 수는 ${m(tex`${total / p}\div${k}=${total / row}`)}장이다.`,
          "정한 리터 수에서 통 수를 구했다.",
          "전체 조각 수를 운반판 한 장의 조각 수로 바로 나누어도 된다.",
          "최소 리터 수를 운반판 수로 그대로 썼다.",
        ),
      );
    },
    check([p, d, k]) {
      need(p < d && (p * k) % d !== 0 && d % (p * k) !== 0);
      const litres = range(1, p * k).find((n) => (n * d) % (p * k) === 0)!;
      return proof(
        `${m(litres)}리터, 운반판 ${m((litres * d) / (p * k))}장`,
        equals(p * k),
        litres * d,
        [equals((litres * d) / p), equals((litres * d) / (p * k))],
      );
    },
  }),
  family({
    key: "split-from-count-and-residue",
    title: "두 소분실의 완성 기록으로 복원하는 정수 리터 배정",
    difficulty: "심화상",
    insight:
      "한 리터씩 배정을 이동시키며 두 소분량의 온전한 개수 합을 조사하고 남은 양으로 동률을 가른다.",
    prerequisites: [earlier, "e5-2-1-5-c3", "e5-1-4-4-c2"],
    prompt: tex`기름 ${m("@")}리터를 가와 나에 모두 나누어 보냈다. 두 곳 모두 양의 자연수 리터를 받았다. 가는 한 병에 ${u("@", "@")}리터씩, 나는 한 병에 ${u("@", "@")}리터씩 자기 몫을 최대한 담았다. 가득 찬 병은 두 곳을 합쳐 ${m("@")}병이며, 남은 기름은 가가 나보다 더 많다. 각 소분실이 받은 리터 수를 구하고 가능한 배정이 하나뿐임을 설명하시오.`,
    editions: [
      [6, 2, 5, 4, 7, 12],
      [7, 2, 5, 3, 8, 17],
      [8, 2, 5, 3, 7, 18],
      [10, 2, 5, 4, 9, 24],
    ],
    explain([n, p, d, q, e, count]) {
      const counts = range(1, n - 1).map(
        (a) => Math.floor((a * d) / p) + Math.floor(((n - a) * e) / q),
      );
      const options = range(1, n - 1).filter((a) => counts[a - 1] === count);
      const residual = (a: number) => [(a * d) % p, ((n - a) * e) % q] as const;
      const a = only(
        options.filter((x) => {
          const [left, right] = residual(x);
          return left * e > right * d;
        }),
      );
      return response(
        `가 ${m(a)}리터, 나 ${m(n - a)}리터`,
        mark(
          tex`가가 받는 양은 ${m(1)}리터부터 ${m(n - 1)}리터까지이고, 나에 보낸 양은 전체에서 가의 양을 뺀 것이다. 가는 ${u(1, d)}리터 단위로 바꿔 ${m(p)}조각씩, 나는 ${u(1, e)}리터 단위로 바꿔 ${m(q)}조각씩 나누어 온전한 병만 센다.`,
          "가의 범위와 나의 양을 구하는 방법을 밝혔다.",
          "나의 양을 먼저 하나씩 정해도 된다.",
          "한쪽에 전부 보내는 경우도 후보에 넣었다.",
        ),
        mark(
          `가가 받는 리터 수를 작은 것부터 살펴보면 가득 찬 병의 합은 ${m(counts.join(", "))}병이다. 합이 ${m(count)}병인 가의 배정은 ${m(options.join(", "))}리터이다.`,
          "각 배정에서 가득 찬 병만 세었다.",
          "두 소분실의 병 수를 각각 기록한 뒤 더해도 된다.",
          "덜 찬 병도 포함해 병 수의 합을 판단했다.",
        ),
        mark(
          `${options
            .map((x) => {
              const [left, right] = residual(x);
              const k = lcm(d, e);
              return `가가 ${m(x)}리터일 때 두 곳의 나머지는 ${u((left * k) / d, k)}, ${u((right * k) / e, k)}리터이다.`;
            })
            .join(
              " ",
            )} 가의 나머지가 더 많은 배정은 가 ${m(a)}리터, 나 ${m(n - a)}리터뿐이다.`,
          "양쪽의 나머지를 같은 단위로 비교했다.",
          "분모의 곱을 공통분모로 택해 두 나머지를 비교해도 된다.",
          "가와 나의 나머지 조각 크기가 다른데 조각 개수만 비교했다.",
        ),
      );
    },
    check([n, p, d, q, e, count]) {
      const candidates = range(1, n - 1).map((a) => {
        const x = range(1, a * d).filter((v) => v % p === 0).length;
        const y = range(1, (n - a) * e).filter((v) => v % q === 0).length;
        return {
          a,
          bottles: x + y,
          left: a * d - x * p,
          right: (n - a) * e - y * q,
        };
      });
      const options = candidates.filter((v) => v.bottles === count);
      need(options.length > 1);
      const { a, left, right } = only(
        options.filter((v) => v.left * e > v.right * d),
      );
      return proof(
        `가 ${m(a)}리터, 나 ${m(n - a)}리터`,
        [u(1, d), u(1, e)],
        m(candidates.map((v) => v.bottles).join(", ")),
        [
          u((left * lcm(d, e)) / d, lcm(d, e)),
          u((right * lcm(d, e)) / e, lcm(d, e)),
          a,
        ],
      );
    },
  }),
  family({
    key: "capacity-from-two-yields",
    title: "두 정수 리터 시험에서 복원하는 계량통 규격",
    difficulty: "심화상",
    insight:
      "첫 시험의 온전한 몫과 다음 몫 사이로 용량 후보를 제한하고 둘째 시험의 별도 단위 기록을 대조한다.",
    prerequisites: [earlier, "e5-2-1-3-c3", "e5-2-1-5-c3"],
    prompt: tex`계량통 하나의 용량은 ${u(1, "@")}리터의 자연수 배이며 $1$리터보다 작다. 물 ${m("@")}리터를 최대한 담았더니 가득 찬 통이 ${m("@")}개였다. 같은 크기의 빈 통에 물 ${m("@")}리터를 처음부터 담았더니 가득 찬 통이 ${m("@")}개였다. 계량통의 용량을 구하고 두 기록을 모두 만족하는지 확인하시오.`,
    editions: [
      [30, 2, 2, 5, 7],
      [36, 2, 4, 3, 7],
      [42, 3, 6, 5, 11],
      [48, 2, 5, 3, 7],
    ],
    explain([d, a, p, b, q]) {
      const x = a * d,
        y = b * d;
      const options = range(
        Math.floor(x / (p + 1)) + 1,
        Math.min(d - 1, Math.floor(x / p)),
      );
      const good = only(options.filter((k) => Math.floor(y / k) === q));
      return response(
        `${f(good, d)}리터`,
        mark(
          tex`첫 시험에는 ${u(1, d)}리터 조각이 ${m(x)}개 있다. 통 하나의 조각 수를 ${m(p)}번 모으면 ${m(x)}개 이하, ${m(p + 1)}번 모으면 ${m(x)}개를 넘어야 한다. 그래야 가득 찬 통이 정확히 ${m(p)}개이다.`,
          "가득 찬 통 수와 다음 통 수의 양을 비교했다.",
          "첫 시험의 몫의 자연수 부분이 통 수라고 해석해도 된다.",
          "다음 통까지 가득 찰 수 있는 경계를 포함했다.",
        ),
        mark(
          `한 통 조각 수는 ${m(floorList(options))}개 중 하나이다. 둘째 시험의 ${m(y)}조각을 각각 이 수로 나누면 온전한 통 수는 차례로 ${m(options.map((n) => Math.floor(y / n)).join(", "))}개이다. ${m(q)}개와 맞는 것은 ${m(good)}조각이다.`,
          "첫 시험으로 가능한 조각 수를 빠짐없이 얻었다.",
          "두 시험에서 가능한 용량 목록을 따로 만들어 겹치는 값을 찾아도 된다.",
          "첫 시험에 맞는 것 중 하나를 임의로 골랐다.",
        ),
        mark(
          tex`용량은 ${f(good, d)}리터이다. ${m(tex`${x}=${good}\times${p}+${x % good}`)}이고 ${m(tex`${y}=${good}\times${q}+${y % good}`)}이며 두 나머지 모두 한 통의 ${m(good)}조각보다 적으므로 두 기록과 맞다.`,
          "용량을 리터로 나타내고 한 시험을 확인했다.",
          "각 시험에서 한 통을 더 채우기 모자라는 양을 확인해도 된다.",
          "통 안에 들어가는 조각 수 자체를 리터로 썼다.",
        ),
      );
    },
    check([d, a, p, b, q]) {
      const options = range(1, d - 1).filter(
        (k) => p * k <= a * d && (p + 1) * k > a * d,
      );
      const second = range(1, d - 1).filter(
        (k) => q * k <= b * d && (q + 1) * k > b * d,
      );
      need(options.length > 1 && second.length > 1);
      const k = only(options.filter((n) => second.includes(n)));
      return proof(
        `${f(k, d)}리터`,
        [a * d, p, p + 1],
        [m(floorList(options)), k],
        f(k, d),
      );
    },
  }),
];

function floorList(values: readonly number[]) {
  return values.join(", ");
}
