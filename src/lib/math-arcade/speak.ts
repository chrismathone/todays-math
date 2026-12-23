/** 지면은 «하시오», 오락실은 해요체다. 엔진의 «반지름를» 같은 조사도 여기서 맞춘다. */
export const speak = (text: string) =>
  text
    .replace(/시오(?=\.|$)/g, "세요")
    .replace(
      /([가-힣])[을를](?= 구하)/g,
      (_, last: string) =>
        last + ((last.charCodeAt(0) - 0xac00) % 28 ? "을" : "를"),
    );
