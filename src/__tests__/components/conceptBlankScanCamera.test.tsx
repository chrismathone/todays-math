import { describe, expect, it, vi } from "vitest";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { ScanCamera } from "@/components/concept-blank/scan/ScanCamera";
import type { ScanCameraFeed } from "@/components/concept-blank/scan/cameraFeed";
import type { ScanFrameReading } from "@/lib/concept-blank/scan/frame";
import type { ScanCapturePage } from "@/contracts/conceptBlankScanApi.contract";

const SHEET = "00000000-0000-4000-8000-000000000002";
const page = (number: number): ScanCapturePage => ({
  number,
  width: 210,
  height: 297,
  markers: [
    { id: "tl", x: 6.5, y: 6.5 },
    { id: "tr", x: 203.5, y: 6.5 },
    { id: "br", x: 203.5, y: 290.5 },
    { id: "bl", x: 6.5, y: 290.5 },
  ],
  qr: { x: 176.77, y: 6.35, width: 20, height: 20 },
});
const PAGES = [page(1), page(2)];
const all = [
  { x: 5, y: 5 },
  { x: 95, y: 5 },
  { x: 95, y: 135 },
  { x: 5, y: 135 },
];
const ready = (n: number): ScanFrameReading => ({
  corners: all,
  qr: "read",
  page: n,
  ready: true,
  paper: all,
});
const noCorner = (k: number): ScanFrameReading => ({
  corners: all.map((p, i) => (i === k ? null : p)),
  qr: "unchecked",
  page: null,
  ready: false,
  paper: null,
});

/** 영상 대신 — 프레임은 판정기에 넘길 표지뿐이고, 판정은 `now` 를 돌려준다. */
function fakeCamera(first: ScanFrameReading) {
  let now = first;
  const shot = vi.fn(
    async () => new File(["x"], "shot.jpg", { type: "image/jpeg" }),
  );
  const stop = vi.fn();
  const feed: ScanCameraFeed = {
    frame: () => ({
      small: { data: new Uint8ClampedArray(4), width: 100, height: 140 },
      scale: 1,
      crop: () => ({
        image: { data: new Uint8ClampedArray(4), width: 1, height: 1 },
        x: 0,
        y: 0,
      }),
    }),
    shot,
    stop,
  };
  return {
    open: vi.fn(async () => feed),
    read: () => now,
    show: (next: ScanFrameReading) => {
      now = next;
    },
    shot,
    stop,
  };
}
const shutter = () => screen.getByRole("button", { name: /^찍기/ });
const card = () => screen.getByRole("status");

function mount(
  camera: ReturnType<typeof fakeCamera>,
  props: Partial<Parameters<typeof ScanCamera>[0]> = {},
) {
  const onShot = vi.fn(async (_file: File, n: number) => ({
    status: "saved" as const,
    page: n,
  }));
  const onClose = vi.fn();
  const view = render(
    <ScanCamera
      pages={PAGES}
      sheetId={SHEET}
      saved={[]}
      onShot={onShot}
      onClose={onClose}
      onPickFile={vi.fn()}
      onNative={vi.fn()}
      open={camera.open}
      read={camera.read}
      interval={5}
      {...props}
    />,
  );
  return { onShot, onClose, ...view };
}

describe("the in-app camera (Wire B · H5 + H1)", () => {
  it("names the corner that is out of view and keeps the shutter off (P1)", async () => {
    const camera = fakeCamera(noCorner(2));
    mount(camera);
    await waitFor(() =>
      expect(card()).toHaveTextContent("오른쪽 아래 모서리가 안 보입니다"),
    );
    expect(card()).toHaveTextContent("3/4");
    expect(card()).toHaveTextContent("한 걸음 떨어져 종이 전체를 비춰 주세요");
    expect(screen.getByText(/오른쪽 아래 모서리 ↘/)).toBeInTheDocument();
    expect(shutter()).toBeDisabled();
    expect(shutter()).toHaveAccessibleName(
      "찍기 — 네 모서리가 보이면 켜집니다",
    );
  });

  it("turns the shutter on only when four corners and the QR are read, then keeps going to the next page (P2 → P3)", async () => {
    const camera = fakeCamera(ready(1));
    const { onShot, onClose } = mount(camera);
    await waitFor(() => expect(card()).toHaveTextContent("네 모서리 확인"));
    expect(card()).toHaveTextContent("QR 도 읽혔습니다. 지금 찍으면 됩니다");
    expect(shutter()).toBeEnabled();
    expect(shutter()).toHaveAccessibleName("찍기");
    fireEvent.click(shutter());
    await waitFor(() => expect(card()).toHaveTextContent("1쪽을 저장했습니다"));
    expect(onShot).toHaveBeenCalledWith(expect.any(File), 1);
    expect(card()).toHaveTextContent("종이를 넘겨 2쪽을 비춰 주세요");
    // 같은 1쪽이 아직 비치면 찍기는 꺼진 채
    expect(shutter()).toBeDisabled();
    expect(screen.getByText("2쪽을 찾는 중")).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    // 종이를 넘긴다 — 모서리가 잠깐 빠져도 파란 카드는 그대로
    act(() => camera.show(noCorner(0)));
    await waitFor(() => expect(shutter()).toBeDisabled());
    expect(card()).toHaveTextContent("1쪽을 저장했습니다");
    act(() => camera.show(ready(2)));
    await waitFor(() => expect(shutter()).toBeEnabled());
    fireEvent.click(shutter());
    // 모든 쪽을 찍으면 닫는다
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(onShot).toHaveBeenLastCalledWith(expect.any(File), 2);
  });

  it("shows why the server refused a shot and lets the same page be taken again", async () => {
    const camera = fakeCamera(ready(2));
    const { onShot } = mount(camera, {
      onShot: vi.fn(async () => ({
        status: "refused" as const,
        reason: "이 사진은 다른 지면입니다.",
      })),
    });
    await waitFor(() => expect(shutter()).toBeEnabled());
    fireEvent.click(shutter());
    await waitFor(() =>
      expect(card()).toHaveTextContent("사진을 저장하지 못했습니다"),
    );
    expect(card()).toHaveTextContent("이 사진은 다른 지면입니다.");
    expect(shutter()).toBeEnabled();
    void onShot;
  });

  it("asks for page 1 first while the name on page 1 picks the student", async () => {
    const camera = fakeCamera(ready(2));
    mount(camera, { needsFirst: true });
    await waitFor(() =>
      expect(card()).toHaveTextContent("1쪽부터 찍어 주세요"),
    );
    expect(shutter()).toBeDisabled();
    act(() => camera.show(ready(1)));
    await waitFor(() => expect(shutter()).toBeEnabled());
  });

  it("says another sheet or the answer key is in view, never turning the shutter on", async () => {
    const camera = fakeCamera({
      ...ready(1),
      qr: "other-sheet",
      page: null,
      ready: false,
    });
    mount(camera);
    await waitFor(() => expect(card()).toHaveTextContent("다른 지면입니다"));
    expect(shutter()).toBeDisabled();
    act(() =>
      camera.show({ ...ready(1), qr: "answer-key", page: null, ready: false }),
    );
    await waitFor(() => expect(card()).toHaveTextContent("채점표입니다"));
    act(() =>
      camera.show({ ...ready(1), qr: "unread", page: null, ready: false }),
    );
    await waitFor(() => expect(card()).toHaveTextContent("QR 확인 중"));
  });

  it("marks pages saved before it opened, allows retaking them, and closes once every page is in", async () => {
    const camera = fakeCamera(ready(1));
    const { onClose } = mount(camera, { saved: [2] });
    const chips = screen.getByRole("list", { name: "찍은 쪽" });
    expect(chips).toHaveTextContent("2쪽 저장함");
    await waitFor(() => expect(shutter()).toBeEnabled());
    fireEvent.click(shutter());
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("asks before retaking a page saved before the camera opened", async () => {
    const camera = fakeCamera(ready(1));
    const { onShot } = mount(camera, { saved: [1] });
    await waitFor(() => expect(card()).toHaveTextContent("1쪽은 저장했습니다"));
    expect(card()).toHaveTextContent("종이를 넘겨 2쪽을 비춰 주세요");
    expect(shutter()).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "1쪽 다시 찍기" }));
    await waitFor(() => expect(shutter()).toBeEnabled());
    fireEvent.click(shutter());
    await waitFor(() =>
      expect(onShot).toHaveBeenCalledWith(expect.any(File), 1),
    );
  });

  it("drops a stale ready state when a frame cannot be read", async () => {
    const camera = fakeCamera(ready(1));
    let broken = false;
    mount(camera, {
      read: () => {
        if (broken) throw new Error("bad frame");
        return ready(1);
      },
    });
    await waitFor(() => expect(shutter()).toBeEnabled());
    broken = true;
    await waitFor(() => expect(shutter()).toBeDisabled());
  });

  it("closes on Escape", async () => {
    const camera = fakeCamera(noCorner(0));
    const { onClose } = mount(camera);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });

  it("says items held for the name read were kept, not saved", async () => {
    const camera = fakeCamera(ready(1));
    mount(camera, {
      onShot: vi.fn(async (_f: File, n: number) => ({
        status: "held" as const,
        page: n,
      })),
    });
    await waitFor(() => expect(shutter()).toBeEnabled());
    fireEvent.click(shutter());
    await waitFor(() =>
      expect(card()).toHaveTextContent("1쪽을 담아 두었습니다"),
    );
    // 서버가 받기 전 — 초록 «저장함»이 아니라 «전송 대기»
    const chips = screen.getByRole("list", { name: "찍은 쪽" });
    expect(chips).toHaveTextContent("1쪽 · 전송 대기");
    expect(chips).not.toHaveTextContent("1쪽 저장함");
  });

  it("falls back to the phone camera or a file when the camera cannot start", async () => {
    const onNative = vi.fn();
    const onPickFile = vi.fn();
    const blocked = Object.assign(new Error("denied"), {
      name: "NotAllowedError",
    });
    render(
      <ScanCamera
        pages={PAGES}
        sheetId={SHEET}
        saved={[]}
        onShot={vi.fn()}
        onClose={vi.fn()}
        onPickFile={onPickFile}
        onNative={onNative}
        open={vi.fn(async () => {
          throw blocked;
        })}
      />,
    );
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("카메라 권한이 꺼져 있습니다");
    fireEvent.click(screen.getByRole("button", { name: "폰 카메라로 찍기" }));
    expect(onNative).toHaveBeenCalled();
    fireEvent.click(
      screen.getAllByRole("button", { name: "사진 파일 고르기" })[0],
    );
    expect(onPickFile).toHaveBeenCalled();
  });

  it("stops the camera when closed", async () => {
    const camera = fakeCamera(noCorner(0));
    const { onClose, unmount } = mount(camera);
    await waitFor(() => expect(camera.open).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    expect(onClose).toHaveBeenCalled();
    unmount();
    expect(camera.stop).toHaveBeenCalled();
  });
});
