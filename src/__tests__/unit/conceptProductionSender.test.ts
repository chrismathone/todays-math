import { createHash, randomBytes } from "node:crypto";
import { mkdtemp, writeFile, mkdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import {
  collectProduction,
  sendProduction,
} from "../../../scripts/concept/production";
import { verifyProduction } from "@/lib/concept/productionSignature";
import { fakeEntry, fakeList } from "../helpers/conceptProduction";
let root: string;
const id = "m2-7-2",
  file = "예시 제작 영상";
const example = () => ({
  lessonTitle: fakeEntry().title,
  jobId: "lecture-pilot:" + id,
  unitCode: "J20702",
  disclosure: fakeEntry().disclosure,
  fps: 30,
  totalFrames: 30 * 60,
  video_url: "https://www.youtube.com/watch?v=MOCKVIDEO02",
});
beforeEach(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "concept-send-"));
  await mkdir(path.join(root, id));
  await mkdir(path.join(root, "youtube"));
  await writeFile(path.join(root, id, "meta.json"), JSON.stringify(example()));
  await writeFile(path.join(root, id, "E-board__mono-clear.mp4"), file);
  await writeFile(
    path.join(root, "youtube", "uploads.json"),
    JSON.stringify({ [id]: { ...fakeEntry().upload, videoId: "MOCKVIDEO01" } }),
  );
});
afterEach(async () => {
  vi.unstubAllGlobals();
  await rm(root, { recursive: true, force: true });
});
describe("제작 도구의 전송", () => {
  it("meta.json에 남은 옛 주소·길이를 무시하고 업로드 일지와 실물 영상의 지문을 따로 보낸다", async () => {
    const list = await collectProduction(root, async () => 410);
    expect(list.entries).toEqual([
      {
        ...fakeEntry(),
        videoSha256: createHash("sha256").update(file).digest("hex"),
      },
    ]);
    await writeFile(path.join(root, "youtube", "uploads.json"), "{}");
    expect(
      (await collectProduction(root, async () => 410)).entries[0]?.upload,
    ).toBeNull();
  });
  it("다른 폴더의 작업이나 제작 중 영상은 보내지 않는다", async () => {
    await writeFile(
      path.join(root, id, "meta.json"),
      JSON.stringify({ ...example(), jobId: "lecture-pilot:another" }),
    );
    await expect(collectProduction(root, async () => 410)).rejects.toThrow();
    await writeFile(
      path.join(root, id, "meta.json"),
      JSON.stringify(example()),
    );
    await writeFile(path.join(root, id, ".capture-E-board.html"), "");
    await expect(collectProduction(root, async () => 410)).rejects.toThrow();
  });
  it("목록 한 벌을 정해진 HTTPS 경로로만 보내고 리디렉션을 따라가지 않는다", async () => {
    const key = randomBytes(32).toString("hex");
    const list = fakeList();
    const stub = vi
      .fn()
      .mockResolvedValue(
        Response.json({ data: { count: 1, receivedAt: list.generatedAt } }),
      );
    vi.stubGlobal("fetch", stub);
    await expect(
      sendProduction(list, key, "http://invalid.test"),
    ).rejects.toThrow();
    await expect(
      sendProduction(list, key, "https://invalid.test/other"),
    ).rejects.toThrow();
    expect(stub).not.toHaveBeenCalled();
    await sendProduction(list, key, "https://example.test");
    const [url, opts] = stub.mock.calls[0]!;
    expect(url).toBe("https://example.test/api/concept/production");
    expect(opts.redirect).toBe("error");
    expect(opts.method).toBe("POST");
    expect(
      verifyProduction(JSON.parse(opts.body), key, new Date(list.generatedAt)),
    ).toEqual(list);
  });
});
