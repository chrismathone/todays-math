(() => {
  const cover = document.querySelector(".fold");
  const stage = cover.querySelector(".fold-stage");
  const photo = document.querySelector(".sound-frame");
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  let scheduled = 0;

  function clamp(value) {
    return Math.max(0, Math.min(1, value));
  }

  function draw() {
    scheduled = 0;
    if (!motion.matches) return;
    const rect = cover.getBoundingClientRect();
    const picture = photo.getBoundingClientRect();
    const stageHeight = stage.offsetHeight;
    if (rect.top <= window.innerHeight && rect.bottom >= 0) {
      const travel = rect.height - stageHeight || stageHeight;
      const progress = clamp(-rect.top / travel);
      stage.style.setProperty("--fold-zoom", (1 + 0.14 * progress).toFixed(3));
      stage.style.setProperty(
        "--fold-art-y",
        (-12 * progress).toFixed(1) + "px",
      );
      stage.style.setProperty(
        "--fold-copy-y",
        (-58 * progress).toFixed(1) + "px",
      );
    }
    if (picture.top < window.innerHeight && picture.bottom > 0) {
      const position = clamp(
        (window.innerHeight - picture.top) /
          (window.innerHeight + picture.height),
      );
      photo.style.setProperty(
        "--sound-zoom",
        (1.085 - 0.075 * position).toFixed(3),
      );
    }
  }

  function schedule() {
    if (!scheduled) scheduled = requestAnimationFrame(draw);
  }
  function layout() {
    document.documentElement.classList.toggle("scroll-story", motion.matches);
    window.removeEventListener("scroll", schedule);
    if (motion.matches)
      window.addEventListener("scroll", schedule, { passive: true });
    schedule();
  }
  motion.addEventListener("change", layout);
  window.addEventListener("resize", schedule);
  layout();

  // On a touch-sized screen the chapters flow vertically. Lift each work sample
  // into view once while leaving the whole document readable before JS runs.
  if ("IntersectionObserver" in window) {
    const visible = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("story-entered");
          visible.unobserve(entry.target);
        }
      },
      { threshold: 0.15 },
    );
    for (const sample of document.querySelectorAll(
      ".workshop-source, .workshop-press-papers, .iexplore-recall, .sound-materials",
    )) {
      visible.observe(sample);
    }
  }

  const menu = document.querySelector(".story-mobile-nav");
  menu
    .querySelector("nav")
    .addEventListener("click", () => (menu.open = false));
  menu.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.open) {
      menu.open = false;
      menu.querySelector("summary").focus();
    }
  });
  const audio = document.querySelector(".sound-listen audio");
  document
    .querySelector(".sound-switch")
    .addEventListener("change", () => audio.pause());
})();
