(() => {
  const section = document.querySelector(".workshop-root");
  if (!section) return;

  const stylesheet = new URL(
    "integrated-workshop.css",
    document.currentScript.src,
  );
  const room = section.querySelector(".workshop-room");
  const viewport = section.querySelector(".workshop-viewport");
  const stages = Array.from(section.querySelectorAll(".workshop-stage"));
  const stageLinks = Array.from(section.querySelectorAll(".workshop-nav-link"));
  const motion = window.matchMedia(
    "(min-width: 1000px) and (min-height: 620px) and (prefers-reduced-motion: no-preference)",
  );
  const lastStage = stages.length - 1;
  let horizontal = false;
  let layoutPending = false;
  let frame = 0;
  let currentStage = -1;
  let progress = 0;
  let inChapter = false;

  function travel() {
    return (
      section.getBoundingClientRect().height -
      room.getBoundingClientRect().height
    );
  }

  function scrollToProgress(position) {
    if (!horizontal) {
      const stage = stages[Math.round(position * lastStage)];
      window.scrollTo({
        top: window.scrollY + stage.getBoundingClientRect().top,
        behavior: "instant",
      });
      return;
    }

    viewport.scrollLeft = 0;
    window.scrollTo({
      top:
        window.scrollY +
        section.getBoundingClientRect().top +
        travel() * position,
      behavior: "instant",
    });
  }

  function setCurrentStage(index) {
    if (index === currentStage) return;
    currentStage = index;
    stageLinks.forEach((link, linkIndex) => {
      if (linkIndex === index) link.setAttribute("aria-current", "step");
      else link.removeAttribute("aria-current");
    });
  }

  function readScroll() {
    const bounds = section.getBoundingClientRect();
    if (horizontal) {
      const distance = travel();
      inChapter = bounds.top <= 1 && bounds.top >= -distance - 1;
      progress = Math.max(0, Math.min(1, -bounds.top / distance));
      room.style.setProperty(
        "--workshop-shift",
        `${-100 * lastStage * progress}%`,
      );
      setCurrentStage(Math.round(progress * lastStage));
      return;
    }

    const readingLine = window.innerHeight * 0.32;
    inChapter = bounds.top <= 0 && bounds.bottom > readingLine;
    const index = stages.reduce(
      (visible, stage, stageIndex) =>
        stage.getBoundingClientRect().top <= readingLine ? stageIndex : visible,
      0,
    );
    progress = index / lastStage;
    setCurrentStage(index);
  }

  function updateLayout() {
    const wasHorizontal = horizontal;
    horizontal = motion.matches;
    section.toggleAttribute("data-horizontal", horizontal);

    // Larger type and unusual window sizes can exceed even a tall sticky viewport.
    if (
      horizontal &&
      stages.some((stage) => stage.scrollHeight > viewport.clientHeight + 1)
    ) {
      horizontal = false;
      section.removeAttribute("data-horizontal");
    }

    if (!horizontal) room.style.removeProperty("--workshop-shift");
    if (inChapter && (horizontal || wasHorizontal)) scrollToProgress(progress);
  }

  function schedule() {
    if (frame) return;
    frame = window.requestAnimationFrame(() => {
      frame = 0;
      if (layoutPending) {
        layoutPending = false;
        updateLayout();
      }
      readScroll();
    });
  }

  function scheduleLayout() {
    layoutPending = true;
    schedule();
  }

  function indexFromHash(hash) {
    return stages.findIndex((stage) => hash === `#${stage.id}`);
  }

  function restoreStageHash() {
    const index = indexFromHash(window.location.hash);
    if (index === -1) return;
    scrollToProgress(index / lastStage);
    readScroll();
  }

  section.addEventListener("click", (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return;

    const link = event.target.closest(".workshop-nav-link, .workshop-jump");
    if (!link) return;
    const index = indexFromHash(link.hash);
    if (index === -1) return;

    event.preventDefault();
    if (window.location.hash !== link.hash)
      history.pushState(null, "", link.hash);
    scrollToProgress(index / lastStage);
    readScroll();
    stages[index]
      .querySelector(".workshop-headline")
      .focus({ preventScroll: true });
  });

  section.addEventListener("focusin", (event) => {
    if (!horizontal) return;
    const index = stages.indexOf(event.target.closest(".workshop-stage"));
    if (index === -1) return;

    // overflow:hidden is the fallback for browsers without overflow:clip.
    // Keep their native focus scrolling from competing with the vertical position.
    scrollToProgress(index / lastStage);
    readScroll();
  });

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", scheduleLayout);
  window.addEventListener("hashchange", restoreStageHash);
  window.addEventListener("load", restoreStageHash, { once: true });
  motion.addEventListener("change", scheduleLayout);
  document.fonts.ready.then(scheduleLayout);
  updateLayout();
  restoreStageHash();
  readScroll();

  const printButton = section.querySelector(".workshop-print-button");
  const papers = section.querySelector(".workshop-press-papers");
  const fonts = new URL("../../../../public/fonts/", stylesheet);
  let printFrame;

  printButton.hidden = false;
  printButton.addEventListener("click", () => {
    printFrame?.remove();
    const frame = document.createElement("iframe");
    frame.className = "workshop-print-frame";
    frame.title = "인쇄용 사다리꼴 학습지";
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    frame.srcdoc = `<!doctype html>
      <html lang="ko">
      <head>
        <meta charset="utf-8">
        <title>사다리꼴의 넓이 · 오늘 수학</title>
        <link rel="stylesheet" href="${stylesheet.href}">
        <style>
          @font-face {
            font-family: "Story Serif";
            src: url("${fonts.href}NotoSerifKR-subset.woff2") format("woff2");
            font-weight: 100 900;
          }
          @font-face {
            font-family: Pretendard;
            src: url("${fonts.href}PretendardVariable.woff2") format("woff2");
            font-weight: 45 920;
          }
        </style>
      </head>
      <body class="workshop-root workshop-print-document">${papers.outerHTML}</body>
      </html>`;
    frame.addEventListener(
      "load",
      async () => {
        await frame.contentDocument.fonts.ready;
        if (!frame.isConnected) return;
        const printable = frame.contentWindow;
        printable.addEventListener("afterprint", () => frame.remove(), {
          once: true,
        });
        printable.print();
      },
      { once: true },
    );
    printFrame = frame;
    section.append(frame);
  });
})();
