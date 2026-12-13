import type { DevAiResponse } from "@/lib/dev-ai/contracts";

/**
 * 경명여고 공수1 기말 시연. 쪽 인식 뒤 손으로 조정한 영역이 원래 쪽 응답에 남지 않아
 * 자동으로 자르면 서로 다른 문항이 매칭되거나 새 AI 요청으로 빠졌다.
 * 첫 추출 20개의 이미지 SHA-256과 일치하는 영역만 복원했다. 지문은 저장된 쪽 요청의
 * 이미지 지문이다. 쪽 순서나 이름에 의존하지 않고 다른 녹화본에는 적용하지 않는다.
 */
type RecordedCrop = {
  number: number;
  pixels: [x: number, y: number, width: number, height: number];
  descriptive?: true;
};

const PAGE_HEIGHT = 2_200;
const pages: { image: string; width: number; crops: RecordedCrop[] }[] = [
  {
    image: "267530c6e83fe6aa700f59c2df0401674504b702da29fd615b09be348165dac5",
    width: 1531,
    crops: [
      { number: 1, pixels: [114, 388, 659, 199] },
      { number: 2, pixels: [122, 979, 644, 220] },
      { number: 3, pixels: [131, 1555, 616, 266] },
      { number: 4, pixels: [783, 402, 645, 484] },
      { number: 5, pixels: [793, 1240, 628, 308] },
    ],
  },
  {
    image: "41c863344d9da408d35bc10429e9eb17210acaa1a0f24801699c837e9e9864f2",
    width: 1577,
    crops: [
      { number: 6, pixels: [110, 125, 676, 370] },
      { number: 7, pixels: [110, 1137, 673, 209] },
      { number: 8, pixels: [793, 125, 689, 232] },
      { number: 9, pixels: [800, 1137, 688, 264] },
    ],
  },
  {
    image: "cbd8f6f40b3e8ea29509084c05d9f1e353b0770792fc08597c3afd10a7c47bd4",
    width: 1549,
    crops: [
      { number: 10, pixels: [101, 154, 681, 335] },
      { number: 11, pixels: [100, 1136, 675, 302] },
      { number: 12, pixels: [786, 158, 658, 227] },
      { number: 13, pixels: [776, 1109, 680, 315] },
    ],
  },
  {
    image: "394d4dda55cc2d66309fcc21e7a11f78b0c57787d8fbb5d843b775515af354e2",
    width: 1560,
    crops: [
      { number: 14, pixels: [89, 157, 693, 307] },
      { number: 15, pixels: [91, 1081, 698, 261] },
      { number: 1, pixels: [793, 153, 638, 189], descriptive: true },
    ],
  },
  {
    image: "8eda30c7a6be8b913ec750fba76f225dc38ac6cc32e602f53217b6b1a81decbf",
    width: 1557,
    crops: [
      { number: 2, pixels: [90, 155, 693, 186], descriptive: true },
      { number: 3, pixels: [787, 152, 680, 275], descriptive: true },
    ],
  },
  {
    image: "4e6cce6005a2119d6d67684ac924a9cbba942f138d8313327ca0b1a9687bc13d",
    width: 1585,
    crops: [
      { number: 4, pixels: [79, 152, 701, 191], descriptive: true },
      { number: 5, pixels: [792, 174, 698, 353], descriptive: true },
    ],
  },
];

/** 재생기에서 붙인 쪽 지문과 문항 순서·유형이 모두 맞을 때만 녹화 당시 영역을 쓴다. */
export function studioDemoPageBoxes(
  response: DevAiResponse & { studioDemoPage?: string },
) {
  if (
    response.action !== "page-ocr" ||
    !response.studioDemoPage ||
    !response.result.detectionOnly
  )
    return null;
  const page = pages.find(({ image }) => image === response.studioDemoPage);
  const problems = response.result.problems;
  if (
    !page ||
    !problems ||
    problems.length !== page.crops.length ||
    problems.some((problem, i) => {
      const { number, descriptive } = page.crops[i];
      return (
        number !== problem.number ||
        Boolean(descriptive) !== (problem.questionType === "descriptive")
      );
    })
  )
    return null;

  // studioPixelRect가 좌상단은 내리고 우하단은 올린다. 경계 안쪽 ¼픽셀에서
  // 0~1000 좌표로 바꿔 부동소수점 오차로 한 픽셀이 덧붙는 것을 막는다.
  return page.crops.map(({ pixels: [x, y, width, height] }) => ({
    left: ((x + 0.25) * 1_000) / page.width,
    top: ((y + 0.25) * 1_000) / PAGE_HEIGHT,
    width: ((width - 0.5) * 1_000) / page.width,
    height: ((height - 0.5) * 1_000) / PAGE_HEIGHT,
  }));
}
