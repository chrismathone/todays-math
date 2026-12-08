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
