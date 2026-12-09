const model = document.querySelector("#model");
const controls = document.querySelector("#levels");
const heightReading = document.querySelector("#height");
const volumeReading = document.querySelector("#volume");
const width = 3;
const depth = 2;

function modelSource(layerCount) {
  return `media/lab-volume-${layerCount}.webp`;
}

function updateModel() {
  const height = Number(controls.querySelector("input:checked").value);
  const volume = width * depth * height;

  heightReading.textContent = height;
  volumeReading.textContent = volume;
  model.alt = `가로 ${width}개, 세로 ${depth}개씩 ${height}층으로 쌓인 정육면체 ${volume}개`;

  const source = modelSource(height);
  if (model.getAttribute("src") !== source) model.src = source;
}

controls.addEventListener("change", updateModel);
window.addEventListener("pageshow", updateModel);

// Warm the other views once the opening specimen has loaded.
function preloadModels() {
  for (const control of controls.querySelectorAll("input:not(:checked)")) {
    const image = new Image();
    image.src = modelSource(control.value);
  }
}

if (model.complete) preloadModels();
else model.addEventListener("load", preloadModels, { once: true });

const board = document.querySelector("#area-board");
const areaControls = document.querySelector("#area-controls");
const areaSlide = document.querySelector("#area-slide");
const areaReset = document.querySelector("#area-reset");
const areaResult = document.querySelector("#area-result");
const plot = board.querySelector(".plot");
const triangleWidthCm = 2;

const areaMessages = {
  start: "왼쪽 삼각형을 오른쪽 끝에 붙이면 직사각형이 됩니다.",
  moving: "삼각형을 오른쪽의 줄무늬 자리까지 밀어 보세요.",
  complete:
    "직사각형이 됐어요. 겹치거나 버린 조각이 없어 넓이는 그대로 6 × 3 = 18 cm²입니다.",
};

function moveTriangle() {
  const distance = areaSlide.valueAsNumber;
  const complete = distance === Number(areaSlide.max);
  const position = distance === 0 ? "start" : complete ? "complete" : "moving";
  const positionLabel = {
    start: "출발 위치",
    moving: `${distance} cm 옮김`,
    complete: "도착 위치",
  };

  plot.style.setProperty(
    "--shape-shift",
    `${(distance / triangleWidthCm) * 100}%`,
  );
  plot.style.setProperty("--base-shift", complete ? "25%" : "0%");
  areaSlide.style.setProperty(
    "--area-progress",
    `${(distance / Number(areaSlide.max)) * 100}%`,
  );
  areaSlide.setAttribute("aria-valuetext", positionLabel[position]);
  areaResult.toggleAttribute("data-complete", complete);
  if (areaResult.textContent.trim() !== areaMessages[position]) {
    areaResult.textContent = areaMessages[position];
  }
}

areaControls.hidden = false;
areaSlide.addEventListener("input", moveTriangle);
areaReset.addEventListener("click", () => {
  areaSlide.value = "0";
  moveTriangle();
});
window.addEventListener("pageshow", moveTriangle);
moveTriangle();

const printWorksheet = document.querySelector("#print-worksheet");
printWorksheet.hidden = false;
printWorksheet.addEventListener("click", () => {
  document.body.classList.add("printing-worksheet");
  window.print();
});
window.addEventListener("afterprint", () => {
  document.body.classList.remove("printing-worksheet");
});
