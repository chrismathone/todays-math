import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  FILE_DESTINATIONS,
  bucketDecision,
  bucketMisfits,
  countRowsMentioning,
  effectiveMime,
  fileUrlKeys,
  manifestDigest,
  mimeAllowed,
  selectFiles,
  summarizeByBucket,
} from "@/lib/exam-analysis/copy/files";

const BASE =
  "https://srcproject00000000000.supabase.co/storage/v1/object/public/uploads/";

describe("파일 고르기", () => {
  it("시험지 원본은 비공개 버킷, 네이버 섹션 그림은 공개 버킷 — 키는 그대로", () => {
    expect(FILE_DESTINATIONS).toEqual([
      {
        prefix: "exam-analysis/",
        bucket: "exam-analysis-private",
        public: false,
      },
      {
        prefix: "naver-sections/",
        bucket: "exam-analysis-public",
        public: true,
      },
    ]);
  });

  it("file_urls 는 쉼표로 이은 공개 주소 — 원본 버킷 밖 주소는 세기만 한다", () => {
    expect(
      fileUrlKeys(
        `${BASE}exam-analysis/1-a.pdf, ${BASE}exam-analysis/2-b.pdf?t=1`,
        BASE,
      ),
    ).toEqual({
      keys: ["exam-analysis/1-a.pdf", "exam-analysis/2-b.pdf"],
      foreign: 0,
    });
    expect(
      fileUrlKeys(
        `https://elsewhere.example/x.pdf,${BASE}exam-analysis/%ED%95%9C.pdf`,
        BASE,
      ),
    ).toEqual({
      keys: ["exam-analysis/한.pdf"],
      foreign: 1,
    });
    expect(fileUrlKeys("", BASE)).toEqual({ keys: [], foreign: 0 });
    expect(fileUrlKeys(null, BASE)).toEqual({ keys: [], foreign: 0 });
  });

  it("고른 시험지가 가리키는 원본 · 고른 시험지의 섹션 그림만 옮기고, 나머지는 까닭별로 센다", () => {
    const objects = [
      { key: "exam-analysis/1-a.pdf", size: 100, mime: "application/pdf" },
      { key: "exam-analysis/2-demo.pdf", size: 20, mime: "application/pdf" },
      { key: "exam-analysis/3-nobody.pdf", size: 3, mime: "application/pdf" },
      { key: "naver-sections/p1/std_s1.png", size: 7, mime: "image/png" },
      { key: "naver-sections/pd/std_s1.png", size: 5, mime: "image/png" },
      { key: "naver-sections/gone/std_s1.png", size: 1, mime: "image/png" },
      { key: "question-images/q.png", size: 9, mime: "image/png" },
    ];
    const papers = [
      {
        id: "p1",
        fileUrls: `${BASE}exam-analysis/1-a.pdf,${BASE}exam-analysis/missing.pdf`,
      },
      { id: "pd", fileUrls: `${BASE}exam-analysis/2-demo.pdf` },
      { id: "p2", fileUrls: "" },
    ];
    const plan = selectFiles(objects, papers, new Set(["p1", "p2"]), BASE);
    expect(plan.copy).toEqual([
      {
        key: "exam-analysis/1-a.pdf",
        size: 100,
        mime: "application/pdf",
        bucket: "exam-analysis-private",
        public: false,
      },
      {
        key: "naver-sections/p1/std_s1.png",
        size: 7,
        mime: "image/png",
        bucket: "exam-analysis-public",
        public: true,
      },
    ]);
    expect(plan.skipped).toEqual({
      "exam-analysis/ 뺀 시험지": { count: 1, bytes: 20 },
      "exam-analysis/ 가리키는 행 없음": { count: 1, bytes: 3 },
      "naver-sections/ 뺀 시험지": { count: 1, bytes: 5 },
      "naver-sections/ 가리키는 행 없음": { count: 1, bytes: 1 },
      "question-images/ 옮기지 않음": { count: 1, bytes: 9 },
    });
    expect(plan.missing).toEqual([
      { paperId: "p1", key: "exam-analysis/missing.pdf" },
    ]);
    expect(plan.papersWithoutFile).toEqual(["p2"]);
    expect(summarizeByBucket(plan.copy)).toEqual([
      { bucket: "exam-analysis-private", public: false, count: 1, bytes: 100 },
      { bucket: "exam-analysis-public", public: true, count: 1, bytes: 7 },
    ]);
  });

  it("버킷마다 목록 지문 — 키 · 크기 · SHA-256 을 키 차례로 이은 것의 SHA-256(차례 · 다른 버킷과 무관)", () => {
    const a = { key: "exam-analysis/a.pdf", size: 3, sha256: "aa" };
    const b = { key: "exam-analysis/b.pdf", size: 4, sha256: "bb" };
    const expected = createHash("sha256")
      .update("exam-analysis/a.pdf\t3\taa\nexam-analysis/b.pdf\t4\tbb\n")
      .digest("hex");
    expect(manifestDigest([b, a])).toBe(expected);
    expect(manifestDigest([a, b])).toBe(expected);
    expect(manifestDigest([a, { ...b, sha256: "bc" }])).not.toBe(expected);
    expect(manifestDigest([a, { ...b, size: 5 }])).not.toBe(expected);
    expect(manifestDigest([])).toBe(
      createHash("sha256").update("").digest("hex"),
    );
  });

  it("형식이 비었거나 application/octet-stream 이면 확장자로 정한다 — 다른 형식은 소문자 · 매개변수 뗀 그대로", () => {
    expect(effectiveMime("exam-analysis/a.pdf", "")).toEqual({
      mime: "application/pdf",
      byExtension: true,
    });
    expect(
      effectiveMime("naver-sections/p/S.PNG", "application/octet-stream"),
    ).toEqual({ mime: "image/png", byExtension: true });
    expect(
      effectiveMime("exam-analysis/a.jpeg", "Application/Octet-Stream"),
    ).toEqual({ mime: "image/jpeg", byExtension: true });
    expect(effectiveMime("exam-analysis/a.webp", "")).toEqual({
      mime: "image/webp",
      byExtension: true,
    });
    expect(effectiveMime("exam-analysis/a.hwp", "")).toEqual({
      mime: "application/octet-stream",
      byExtension: false,
    });
    expect(
      effectiveMime("exam-analysis/a.pdf", "Application/PDF; charset=binary"),
    ).toEqual({ mime: "application/pdf", byExtension: false });
    // 원본이 형식을 말했으면 확장자와 달라도 그 형식(버킷 검사가 판단한다)
    expect(effectiveMime("exam-analysis/a.png", "image/jpeg")).toEqual({
      mime: "image/jpeg",
      byExtension: false,
    });
  });

  it("허용 형식 목록 — 비었으면 다 받고, «image/*» 같은 와일드카드를 안다", () => {
    expect(mimeAllowed("application/pdf", null)).toBe(true);
    expect(mimeAllowed("application/pdf", [])).toBe(true);
    expect(mimeAllowed("image/png", ["image/png"])).toBe(true);
    expect(mimeAllowed("image/webp", ["image/*"])).toBe(true);
    expect(mimeAllowed("image/jpeg", ["image/png"])).toBe(false);
    expect(mimeAllowed("application/pdf", ["image/*", "Application/PDF"])).toBe(
      true,
    );
    expect(mimeAllowed("imagex/png", ["image/*"])).toBe(false);
  });

  it("버킷 한도에 안 맞는 파일을 키 · 크기 · 형식 · 까닭으로 — 한도와 같은 크기는 맞는다 · 없는 버킷은 한도 없음", () => {
    const item = (
      key: string,
      size: number,
      mime: string,
      bucket = "exam-analysis-private",
    ) => ({
      key,
      size,
      mime,
      bucket,
      public: bucket === "exam-analysis-public",
    });
    const rules = new Map([
      [
        "exam-analysis-private",
        {
          public: false,
          fileSizeLimit: 100,
          allowedMimeTypes: ["application/pdf", "image/png"],
        },
      ],
      [
        "exam-analysis-public",
        { public: true, fileSizeLimit: null, allowedMimeTypes: ["image/png"] },
      ],
    ]);
    expect(
      bucketMisfits(
        [
          item("exam-analysis/ok.pdf", 100, "application/pdf"),
          item("exam-analysis/big.pdf", 101, "application/pdf"),
          item("exam-analysis/blank.pdf", 10, ""),
          item("exam-analysis/both.gif", 200, "image/gif"),
          item(
            "naver-sections/p/s.png",
            9_999_999,
            "image/png",
            "exam-analysis-public",
          ),
          item(
            "naver-sections/p/s.jpg",
            1,
            "image/jpeg",
            "exam-analysis-public",
          ),
        ],
        rules,
      ),
    ).toEqual([
      {
        bucket: "exam-analysis-private",
        key: "exam-analysis/big.pdf",
        size: 101,
        mime: "application/pdf",
        reasons: ["크기 101 > 한도 100"],
      },
      {
        bucket: "exam-analysis-private",
        key: "exam-analysis/both.gif",
        size: 200,
        mime: "image/gif",
        reasons: [
          "크기 200 > 한도 100",
          "형식 image/gif 은 허용 목록(application/pdf, image/png) 밖",
        ],
      },
      {
        bucket: "exam-analysis-public",
        key: "naver-sections/p/s.jpg",
        size: 1,
        mime: "image/jpeg",
        reasons: ["형식 image/jpeg 은 허용 목록(image/png) 밖"],
      },
    ]);
    expect(
      bucketMisfits(
        [item("exam-analysis/x.exe", 1e9, "application/x-msdownload")],
        new Map([["exam-analysis-private", null]]),
      ),
    ).toEqual([]);
  });

  it("🔴 버킷이 있으면 공개 · 비공개가 맞아야 한다 — 비공개여야 할 버킷이 공개면 멈춘다", () => {
    const [privateDest, publicDest] = FILE_DESTINATIONS;
    expect(bucketDecision(privateDest, null)).toBe("create");
    expect(bucketDecision(privateDest, { public: false })).toBe("ok");
    expect(() => bucketDecision(privateDest, { public: true })).toThrow(
      /exam-analysis-private.*비공개/,
    );
    expect(bucketDecision(publicDest, { public: true })).toBe("ok");
    expect(() => bucketDecision(publicDest, { public: false })).toThrow(
      /exam-analysis-public.*공개/,
    );
  });

  it("행 글 안에 낱말이 든 줄을 센다(question-images 를 가리키는 행이 정말 없는지)", () => {
    expect(
      countRowsMentioning(
        {
          A: [
            { id: "1", v: "x question-images/q.png" },
            { id: "2", v: null },
          ],
          B: [{ id: "3", w: "question-images" }],
        },
        "question-images/",
      ),
    ).toEqual({ A: 1 });
  });
});
