const canvas = document.querySelector("#model");
const context = canvas.getContext("2d");
const levels = document.querySelector("#levels");
const columns = 3;
const rows = 2;

// Keep the unit edges aligned as the three visible faces of a cube meet.
function project(x, y, z) {
  return [264 + 66 * (x - y), 248 + 30 * (x + y) - 60 * z];
}

function polygon(points, fill, outline) {
  context.beginPath();
  for (const [index, point] of points.entries()) {
    if (index === 0) context.moveTo(...point);
    else context.lineTo(...point);
  }
  context.closePath();
  context.fillStyle = fill;
  context.fill();
  context.strokeStyle = outline;
  context.lineWidth = 1.5;
  context.stroke();
}

function tile(points, light, dark) {
  const gradient = context.createLinearGradient(...points[0], ...points[2]);
  gradient.addColorStop(0, light);
  gradient.addColorStop(1, dark);
  polygon(points, gradient, "#455a37");
  // A narrow highlight separates the unit cubes even along a shared edge.
  context.beginPath();
  context.moveTo(points[0][0] + 1, points[0][1] - 1.7);
  context.lineTo(points[1][0], points[1][1] - 1.7);
  context.strokeStyle = "rgba(247,255,204,.32)";
  context.lineWidth = 1;
  context.stroke();
}

function drawCube(x, y, z) {
  const nearX = x + 1;
  const nearY = y + 1;
  const top = z + 1;
  const corner = project(nearX, nearY, top);
  tile(
    [
      project(x, nearY, z),
      project(nearX, nearY, z),
      corner,
      project(x, nearY, top),
    ],
    "#91b557",
    "#bbdd70",
  );
  tile(
    [
      project(nearX, nearY, z),
      project(nearX, y, z),
      project(nearX, y, top),
      corner,
    ],
    "#596f3d",
    "#829a51",
  );
  tile(
    [
      project(x, y, top),
      project(nearX, y, top),
      corner,
      project(x, nearY, top),
    ],
    "#efffb6",
    "#c7e77b",
  );
}

function renderModel(height) {
  const scale = Math.max(1, Math.min(window.devicePixelRatio || 1, 3));
  canvas.width = Math.round(600 * scale);
  canvas.height = Math.round(420 * scale);
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.lineJoin = "round";

  // The faint grid on the floor shows where each layer sits.
  context.strokeStyle = "#5b75543f";
  context.lineWidth = 1;
  for (let line = -4; line <= 6; line++) {
    context.beginPath();
    context.moveTo(...project(line, -4, 0));
    context.lineTo(...project(line, 6, 0));
    context.moveTo(...project(-4, line, 0));
    context.lineTo(...project(6, line, 0));
    context.stroke();
  }
  context.save();
  context.shadowColor = "#020804";
  context.shadowBlur = 18;
  context.shadowOffsetX = 16;
  context.shadowOffsetY = 4;
  polygon(
    [
      project(0, 0, 0),
      project(columns, 0, 0),
      project(columns, rows, 0),
      project(0, rows, 0),
    ],
    "#0c100c",
    "#0c100c",
  );
  context.restore();
  for (let z = 0; z < height; z++) {
    for (let x = 0; x < columns; x++) {
      for (let y = 0; y < rows; y++) drawCube(x, y, z);
    }
  }
}

function update() {
  const height = Number(levels.value);
  const count = columns * rows * height;
  document.querySelector("#height").textContent = String(height);
  document.querySelector("#volume").textContent = String(count);
  document.querySelector("#level-label").value = height + "층";
  levels.setAttribute(
    "aria-valuetext",
    height + "층, 부피 " + count + "세제곱센티미터",
  );
  canvas.setAttribute(
    "aria-label",
    "정육면체 " + count + "개를 한 층에 6개씩 " + height + "층으로 쌓은 모형",
  );
  if (context) renderModel(height);
}

levels.addEventListener("input", update);
update();
