/** 지면은 «하시오», 학습실은 해요체다. 엔진의 «반지름를» 같은 조사도 여기서 맞춘다. */
export const speak = (text: string) =>
  text
    // 중1 · 중3 교과서에 없는 말
    .replace(/실근/g, "해")
    .replace(/(점 \$P[^$]*\$)를 (.+?에 대하여) 대칭이동한/g, "$1와 $2 대칭인")
    .replace(/시오(?=\.|$)/g, "세요")
    .replace(
      /([가-힣])[을를](?= 구하)/g,
      (_, last: string) =>
        last + ((last.charCodeAt(0) - 0xac00) % 28 ? "을" : "를"),
    );
