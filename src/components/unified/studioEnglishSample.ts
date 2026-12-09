/**
 * 오늘 영어 «문제 추출»의 연습용 예제 지면 — 수학 `drawStudioSample` 과 같은 자리 · 같은 크기 · 같은 방식(브라우저에서
 * 그린 한 장)이다. 원장님 2026-12-08 «예제 지면 둘러보기를 수학은 수학 예제 지면으로, 영어는 영어 예제 지면으로».
 *
 * 글은 이 파일을 위해 새로 쓴 것이다 — 실제 학교 시험지 · 교재의 글을 옮기지 않는다(시험 내용은 저장소에 두지 않는다).
 * 영어 추출이 다루는 꼴을 한 장에 담았다: 홀로 선 문항(1) · 같이 쓰는 머리 [2~3](발문 + 공통 지문) · 그 머리를 쓰는 두 문항.
 */
const WIDTH = 1200;
const HEIGHT = 1600;
const LEFT = 90;
const RIGHT = 1110;
const KOREAN = '"Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
const ENGLISH = '"Times New Roman", Times, serif';

const PASSAGE_ONE =
  "Many students believe that long hours at the desk are the key to good grades. However, short and regular breaks help the brain store new information. While we rest, the brain replays what we have just learned and links it to what we already know. So instead of studying for five hours without stopping, try working for forty minutes and then taking a short walk. You may remember more and feel less tired.";
const CHOICES_ONE = [
  "the benefits of taking breaks while studying",
  "the history of modern school systems",
  "ways to fall asleep more quickly",
  "reasons to study in small groups",
  "the importance of a balanced diet",
];
const PASSAGE_TWO =
  "Every spring, the small town of Maple Creek holds a seed exchange. Residents bring seeds from their own gardens and trade them with their neighbors. The event began twenty years ago, when a retired teacher noticed that local vegetable varieties were disappearing. Today more than three hundred people take part, and the town library keeps a __________ of seeds that anyone can borrow. Gardeners return new seeds at the end of the season, so it grows larger every year.";
const CHOICES_TWO = [
  "collection",
  "warning",
  "painting",
  "schedule",
  "machine",
];
const CHOICES_THREE = [
  "매년 봄에 열린다.",
  "주민들이 자기 정원의 씨앗을 가져온다.",
  "은퇴한 교사가 처음 시작했다.",
  "오늘날 300명 넘게 참여한다.",
  "빌린 씨앗은 돌려주지 않아도 된다.",
];
const MARKS = ["①", "②", "③", "④", "⑤"];

/** 폭에 맞춰 낱말 단위로 줄을 나눈다. */
function wrap(
  ctx: CanvasRenderingContext2D,
  text: string,
  width: number,
): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export function drawStudioEnglishSample(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("이 브라우저에서 예제 지면을 그릴 수 없습니다.");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = "#9f1f3a";
  ctx.font = `600 22px ${KOREAN}`;
  ctx.fillText("오늘 영어  /  직접 잘라 보는 예제", LEFT, 85);
  ctx.fillStyle = "#2b2124";
  ctx.font = `700 46px ${KOREAN}`;
  ctx.fillText("한 장으로 시작하는 영어", LEFT, 160);
  ctx.font = `22px ${KOREAN}`;
  ctx.fillStyle = "#75686c";
  ctx.fillText(
    "이름 ___________________        날짜 ___________________",
    LEFT,
    215,
  );
  const rule = (y: number) => {
    ctx.strokeStyle = "#ead9dd";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(LEFT, y);
    ctx.lineTo(RIGHT, y);
    ctx.stroke();
  };
  rule(255);

  let y = 320;
  const instruction = (text: string) => {
    ctx.fillStyle = "#2b2124";
    ctx.font = `600 25px ${KOREAN}`;
    ctx.fillText(text, LEFT, y);
    y += 50;
  };
  const passage = (text: string) => {
    ctx.fillStyle = "#2b2124";
    ctx.font = `25px ${ENGLISH}`;
    for (const line of wrap(ctx, text, RIGHT - LEFT - 40)) {
      ctx.fillText(line, LEFT + 20, y);
      y += 36;
    }
    y += 14;
  };
  const choices = (items: readonly string[], font: string) => {
    ctx.fillStyle = "#2b2124";
    ctx.font = font;
    for (const [index, item] of items.entries()) {
      ctx.fillText(`${MARKS[index]} ${item}`, LEFT + 20, y);
      y += 36;
    }
  };
  /** 보기 다섯을 한 줄에 — 낱말 하나짜리 보기 */
  const inlineChoices = (items: readonly string[]) => {
    ctx.fillStyle = "#2b2124";
    ctx.font = `25px ${ENGLISH}`;
    const step = (RIGHT - LEFT - 20) / items.length;
    for (const [index, item] of items.entries())
      ctx.fillText(`${MARKS[index]} ${item}`, LEFT + 20 + step * index, y);
    y += 36;
  };

  instruction("1. 다음 글의 주제로 가장 적절한 것은?");
  passage(PASSAGE_ONE);
  choices(CHOICES_ONE, `25px ${ENGLISH}`);
  y += 34;
  rule(y - 20);
  y += 40;

  instruction("[2~3] 다음 글을 읽고, 물음에 답하시오.");
  passage(PASSAGE_TWO);
  y += 10;
  instruction("2. 윗글의 빈칸에 들어갈 말로 가장 적절한 것은?");
  inlineChoices(CHOICES_TWO);
  y += 40;
  instruction(
    "3. Maple Creek의 씨앗 교환 행사에 관한 윗글의 내용과 일치하지 않는 것은?",
  );
  choices(CHOICES_THREE, `24px ${KOREAN}`);

  ctx.fillStyle = "#8f8286";
  ctx.font = `19px ${KOREAN}`;
  ctx.fillText(
    "브라우저에서 그린 연습용 예제 · 영역을 드래그해 문제를 잘라 보세요.",
    LEFT,
    1540,
  );
  return canvas;
}
