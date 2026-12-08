const listeningForm = document.querySelector("#listen-question");
const feedback = document.querySelector("#listen-feedback");
listeningForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const place = new FormData(listeningForm).get("place");
  feedback.textContent =
    place === "box"
      ? "맞았어요. 오늘은 음악실 옆 파란 상자에 넣으라고 안내했어요."
      : "다시 들어보세요. 오늘 반납할 곳은 ‘the blue box next to the music room’입니다.";
});
listeningForm.addEventListener("change", () => {
  feedback.textContent = "";
});
document
  .querySelector(".plan-print")
  .addEventListener("click", () => window.print());
const menu = document.querySelector(".desk-menu");
menu.addEventListener("click", (event) => {
  if (event.target.closest("a")) menu.open = false;
});
