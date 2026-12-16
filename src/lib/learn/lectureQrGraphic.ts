import QRCode from "qrcode";

export const LECTURE_QR_OPTIONS = {
  errorCorrectionLevel: "M",
  margin: 4,
} as const;

/** A white quiet zone and square modules survive resizing and PDF printing. */
export function lectureQrSvg(url: string): string {
  const { modules } = QRCode.create(url, LECTURE_QR_OPTIONS);
  const quiet = LECTURE_QR_OPTIONS.margin;
  const size = modules.size + 2 * quiet;
  const path: string[] = [];
  for (let row = 0; row < modules.size; row++)
    for (let col = 0; col < modules.size; col++)
      if (modules.get(row, col))
        path.push(`M${col + quiet} ${row + quiet}h1v1h-1z`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${size}v${size}H0z"/><path fill="#000" d="${path.join("")}"/></svg>`;
}
