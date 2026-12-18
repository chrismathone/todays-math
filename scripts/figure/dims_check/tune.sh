#!/bin/zsh
# 거절된 확인용 요청문에 덧칸 후보를 차례로 대어 본다 — 제품 글자 폭(label_metrics)으로.
#   scripts/figure/dims_check/tune.sh <코드> <fig> <치수> '<덧칸 json>' ['<덧칸 json>' …]
# 먼저 render.ts 가 한 번 돌아 f<n>.final.json(숫자 배율이 곱해진 요청문)이 있어야 한다.
set -e
code=$1 fig=$2 dim=$3; shift 3
T=${TMPDIR:-/tmp}/dims-tune-$code.json
npx tsx scripts/figure/dims_check/with-metrics.ts output/engine-dims-check/items/$code/$fig.final.json $T
for extra in "$@"; do
  echo "$extra → $(python scripts/figure/dims_check/trace.py $T "$extra" $dim | tr '\n' ' ' | cut -c1-160)"
done
