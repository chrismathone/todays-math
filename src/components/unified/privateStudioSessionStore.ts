import type {
  StudioSessionData,
  StudioSessionStoreOptions,
} from "./studioSessionStore";
import type {
  DocumentSharing,
  DocumentVisibility,
} from "@/contracts/privateWorkspace.contract";
import {
  PrivateCloudClient,
  PrivateCloudError,
  privateDocumentId,
} from "./privateCloudClient";

type Session = { data: StudioSessionData; originals: Map<string, Blob> };
type Recovery = Session & {
  id: string;
  revision: number | null;
  pending: boolean;
  title: string;
  assets: Record<string, string>;
};
// Component replacement must not restore a pending cache while the departing
// instance is still acknowledging its save. This registry is confined to this
// JS realm; another tab/device must still pass the server's revision check.
const pendingSessionSaves = new Map<string, Set<Promise<void>>>();
export interface SessionRecovery {
  get<T>(key: string): Promise<T | undefined>;
  put(key: string, value: unknown): Promise<void>;
}
/** 작업의 종류 — 수학 «추출한 자료» 또는 오늘 영어 «문제 추출»의 작업(2026-12-08). */
export type StudioDocumentKind = "extraction" | "englishExtraction";
/**
 * 이 브라우저 복구 사본의 이름 — 영어 작업은 수학과 다른 이름에 둔다. 같은 이름이면 «지금 작업»(`current`) ·
 * 지운 표시가 수학 작업과 섞인다. 수학은 지금 이름 그대로다(바꾸면 남아 있던 복구 사본을 못 읽는다).
 */
export function studioRecoveryScope(
  scope: string,
  kind: StudioDocumentKind = "extraction",
) {
  return kind === "englishExtraction" ? `english:${scope}` : scope;
}
export function sessionRecovery(scope: string): SessionRecovery {
  async function access<T>(
    key: string,
    value?: unknown,
  ): Promise<T | undefined> {
    if (typeof indexedDB === "undefined") return undefined;
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(
        `today-math-studio-cloud-v1:${encodeURIComponent(scope)}`,
        1,
      );
      request.onupgradeneeded = () =>
        request.result.createObjectStore("recovery");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      request.onblocked = () =>
        reject(new Error("자료 복구 저장소를 열지 못했습니다."));
    });
    return new Promise((resolve, reject) => {
      const tx = db.transaction(
        "recovery",
        value === undefined ? "readonly" : "readwrite",
      );
      const store = tx.objectStore("recovery");
      const request =
        value === undefined ? store.get(key) : store.put(value, key);
      tx.oncomplete = () => {
        db.close();
        resolve(request.result as T);
      };
      tx.onabort = tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  }
  return {
    get: access,
    put: async (key, value) => {
      await access(key, value);
    },
  };
}
export async function forgetPrivateExtraction(
  scope: string,
  id: string,
  recovery = sessionRecovery(scope),
) {
  const current = await recovery.get<{ id: string | null }>("current");
  await recovery.put(`deleted:${id}`, true);
  if (current?.id === id) await recovery.put("current", { id: null });
}
function validate(value: unknown): StudioSessionData {
  const data = value as StudioSessionData;
  if (
    !data ||
    !Array.isArray(data.sources) ||
    !Array.isArray(data.crops) ||
    !["upload", "order", "crop", "review"].includes(data.step) ||
    data.sources.some(
      (source) =>
        !source.id ||
        !source.name ||
        !["pdf", "image", "sample"].includes(source.kind),
    ) ||
    data.crops.some(
      (crop) =>
        !crop.id ||
        !crop.sourceId ||
        typeof crop.content !== "string" ||
        !crop.rect,
    )
  )
    throw new Error(
      "저장된 자료 내용을 읽지 못했습니다. 기존 자료는 그대로 보관됩니다.",
    );
  return data;
}

/** 옛 작업을 계정으로 옮긴 표시 — 고른 자료 id 를 먼저 적고, 계정 저장이 서면 `done`. */
type LegacyImport = { id: string; done: boolean };

/** Each extraction owns a document ID. Reset only changes the local current selection. */
export class PrivateStudioSessionStore {
  visibility: DocumentVisibility = "private";
  sharedBranchId: string | null = null;
  private id?: string;
  private revision: number | null = null;
  private title = "";
  private assets: Record<string, string> = {};
  private tail: Promise<unknown> = Promise.resolve();
  private loading?: Promise<Session | null>;
  private lastError: unknown;
  private conflictError?: PrivateCloudError;
  private lastSaved = "";
  private lifecycle = 0;
  private released = false;
  private readonly kind: StudioDocumentKind;
  /** 복구 사본 · 저장 대기의 이름 — 영어 작업은 수학과 따로(`studioRecoveryScope`). */
  private readonly space: string;
  private readonly recovery: SessionRecovery;
  constructor(
    scope: string,
    private readonly selectedId?: string,
    private readonly legacy?: () => Promise<Session | null>,
    private readonly client = new PrivateCloudClient(scope),
    recovery?: SessionRecovery,
    private readonly options: StudioSessionStoreOptions = {},
  ) {
    this.kind = options.kind ?? "extraction";
    this.space = studioRecoveryScope(scope, this.kind);
    this.recovery = recovery ?? sessionRecovery(this.space);
  }
  get documentId() {
    return this.id;
  }
  retain() {
    this.lifecycle++;
    this.released = false;
    this.client.retain();
  }
  release() {
    this.released = true;
    const lifecycle = this.lifecycle;
    void Promise.resolve(this.loading)
      .catch(() => {})
      .then(() => this.tail.catch(() => {}))
      .then(() =>
        setTimeout(() => {
          if (lifecycle === this.lifecycle) this.client.dispose();
        }, 0),
      );
  }
  load(): Promise<Session | null> {
    return (this.loading ??= this.restore().catch((cause) => {
      this.loading = undefined;
      throw cause;
    }));
  }
  private async restore(): Promise<Session | null> {
    // No selection means a new extraction. Leave current, cached originals,
    // pending revisions and legacy stores untouched until explicitly resumed.
    if (this.options.autoResume === false && !this.selectedId)
      return this.options.importLegacyOnce ? this.importLegacyOnce() : null;
    while (pendingSessionSaves.get(this.space)?.size)
      await Promise.allSettled(pendingSessionSaves.get(this.space)!);
    const current = await this.recovery.get<{ id: string | null }>("current");
    this.id = this.selectedId ?? current?.id ?? undefined;
    // Import only the account-scoped old extraction, once, preserving its original IDB data.
    if (
      !this.selectedId &&
      !current &&
      this.legacy &&
      typeof indexedDB !== "undefined"
    ) {
      const previous = await this.legacy();
      if (previous?.data.sources.length) {
        this.id = privateDocumentId();
        await this.save(previous.data, previous.originals);
        return previous;
      }
    }
    if (!this.id) {
      if (current?.id === null) return null;
      const latest = (await this.client.list(this.kind))[0];
      if (!latest) {
        if (!this.released) await this.keep("current", { id: null });
        return null;
      }
      this.id = latest.id;
    }
    const createIfMissing = Boolean(
      this.selectedId && this.options.createIfMissing,
    );
    const deleted = Boolean(await this.recovery.get(`deleted:${this.id}`));
    if (deleted && !createIfMissing) {
      if (this.selectedId)
        throw new Error(
          "삭제한 자료입니다. 내 시험지에서 다른 자료를 열어 주세요.",
        );
      this.id = undefined;
      return null;
    }
    // 지운 자료의 이 브라우저 사본은 되살리지 않는다 — 시험지에서 다시 열면 서버에 있는 것만 본다.
    const cached = deleted
      ? undefined
      : await this.recovery.get<Recovery>(this.id);
    if (cached?.pending) {
      this.revision = cached.revision;
      this.title = cached.title;
      this.assets = cached.assets;
      // Autosave retries against the original revision; a changed server remains a conflict.
      return {
        data: await this.client.materialize(validate(cached.data)),
        originals: cached.originals,
      };
    }
    let document;
    try {
      document = await this.client.get<StudioDocumentKind>(this.id);
    } catch (cause) {
      if (
        createIfMissing &&
        cause instanceof PrivateCloudError &&
        cause.status === 404
      ) {
        // 아직 없는(또는 지운) 시험지의 자료 — 이 id 로 새로 시작한다. 지운 표시와 옛 사본은 걷는다:
        // 남겨 두면 첫 저장이 «삭제한 자료»로 막히고, 다음에 열 때 옛 사본이 되살아난다.
        if (deleted) {
          await this.keep(`deleted:${this.id}`, false);
          await this.keep(this.id, null);
        }
        return null;
      }
      if (
        !this.selectedId &&
        cause instanceof PrivateCloudError &&
        cause.status === 404
      ) {
        if (!this.released) await this.keep("current", { id: null });
        this.id = undefined;
        return null;
      }
      throw cause;
    }
    if (document.kind !== this.kind)
      throw new Error("추출한 자료 형식을 확인해 주세요.");
    const data = validate(document.payload.data);
    const assets = document.payload.assets as Record<string, string>;
    if (!assets || typeof assets !== "object" || Array.isArray(assets))
      throw new Error("원본 파일 목록을 읽지 못했습니다.");
    // Source originals and crop images are independent assets. Start both restore
    // paths together; PrivateCloudClient keeps network transfers bounded to 3.
    const [originalEntries, displayed] = await Promise.all([
      Promise.all(
        data.sources
          .filter((source) => source.kind !== "sample")
          .map(
            async (source) =>
              [
                source.id,
                await this.client.original(assets[source.id]),
              ] as const,
          ),
      ),
      this.client.materialize(data),
    ]);
    const originals = new Map(originalEntries);
    this.revision = document.revision;
    this.visibility = document.visibility ?? "private";
    this.sharedBranchId = document.sharedBranchId ?? null;
    this.title = document.title;
    this.assets = assets;
    this.lastSaved = JSON.stringify(displayed);
    if (!this.released) await this.keep("current", { id: this.id });
    return { data: displayed, originals };
  }
  /**
   * 이 브라우저에만 있던 작업을 한 번 계정으로 옮긴다(오늘 영어 «문제 추출» — 2026-12-08 «영어 작업도 계정에»).
   * 수학이 옛 작업을 한 번 가져오는 길(위 `legacy`)을 본뜨되, 고른 작업이 없는 새 화면에서도 한 번은 본다 — 영어는
   * 그동안 늘 이어 하던(`autoResume`) 작업이라 내 시험지에 아직 없다.
   *  - 옛 저장소는 지우지 않는다(수학과 같다 — «preserving its original IDB data»). 잃는 작업이 없게 한다.
   *  - 자료 id 를 먼저 적어 두고 계정 저장이 서야 «옮김»으로 친다 — 실패한 뒤 다시 시도해도 같은 자료 하나다.
   *  - 옛 저장소를 못 읽으면 «옮김»으로 치지 않는다 — 다음에 다시 본다(새 작업은 막지 않는다).
   */
  private async importLegacyOnce(): Promise<Session | null> {
    if (!this.legacy) return null;
    const marker = await this.recovery.get<LegacyImport>("legacy-import");
    if (marker?.done) return null;
    let previous: Session | null;
    try {
      previous = await this.legacy();
    } catch (cause) {
      console.warn("이 브라우저의 옛 문제 추출 작업을 읽지 못했습니다.", cause);
      return null;
    }
    if (!previous?.data.sources.length) {
      await this.keep("legacy-import", { id: "", done: true });
      return null;
    }
    this.id = marker?.id || privateDocumentId();
    await this.keep("legacy-import", { id: this.id, done: false });
    await this.save(previous.data, previous.originals);
    await this.keep("legacy-import", { id: this.id, done: true });
    return previous;
  }
  save(
    data: StudioSessionData,
    originals: Map<string, Blob>,
    sharing?: DocumentSharing,
  ): Promise<void> {
    if (!data.sources.length && !data.crops.length) return Promise.resolve();
    this.id ??= privateDocumentId();
    const id = this.id;
    const captured = structuredClone(data);
    const files = new Map(originals);
    const pending = this.tail
      .catch(() => {})
      .then(async () => {
        if (await this.recovery.get(`deleted:${id}`))
          throw new Error("삭제한 자료입니다. 새 자료로 시작해 주세요.");
        const signature = JSON.stringify(captured);
        if (signature === this.lastSaved && !this.lastError && !sharing) return;
        this.title ||= captured.sources[0]?.name || "추출한 자료";
        const portable = JSON.parse(
          this.client.recoveryText(JSON.stringify(captured)),
        ) as StudioSessionData;
        const cache: Recovery = {
          id,
          revision: this.revision,
          pending: true,
          title: this.title,
          assets: this.assets,
          data: portable,
          originals: files,
        };
        // Keep recoverable originals before sending any remote writes. The local copy is a
        // safety net only — a browser that refuses it («Failed to write blobs (IOError)»,
        // 원장님 웨일 2026-11-11) must not stop the account save.
        await this.keep(id, cache);
        if (!this.released) await this.keep("current", { id });
        // Preserve subsequent edits and originals locally without retrying a
        // revision the server has already rejected.
        if (this.conflictError) throw this.conflictError;
        const assets: Record<string, string> = {};
        for (const source of captured.sources) {
          if (source.kind === "sample") continue;
          if (this.assets[source.id])
            assets[source.id] = this.assets[source.id];
          else {
            const blob = files.get(source.id);
            if (!blob)
              throw new Error(
                "원본 파일을 찾지 못했습니다. 자료를 다시 불러와 주세요.",
              );
            const url = await this.client.upload(blob, source.name);
            assets[source.id] = url.split("/").at(-1)!;
          }
        }
        const externalized = await this.client.externalize(captured);
        const saved = await this.client.save(
          id,
          this.kind,
          this.title,
          { data: externalized, assets },
          this.revision,
          sharing,
        );
        this.assets = assets;
        this.revision = saved.revision;
        this.visibility = saved.visibility ?? "private";
        this.sharedBranchId = saved.sharedBranchId ?? null;
        this.lastSaved = signature;
        this.lastError = null;
        // Cache portable URLs after acknowledgment; no expiring object URLs are needed to recover.
        await this.keep(id, {
          ...cache,
          data: externalized,
          revision: saved.revision,
          assets,
          pending: false,
        });
      })
      .catch((cause) => {
        if (
          cause instanceof PrivateCloudError &&
          cause.status === 409 &&
          cause.code !== "BRANCH_CHANGED"
        )
          this.conflictError = cause;
        this.lastError = cause;
        throw cause;
      });
    this.tail = pending;
    const saves =
      pendingSessionSaves.get(this.space) ?? new Set<Promise<void>>();
    saves.add(pending);
    pendingSessionSaves.set(this.space, saves);
    void pending
      .finally(() => {
        saves.delete(pending);
        if (!saves.size) pendingSessionSaves.delete(this.space);
      })
      .catch(() => {});
    return pending;
  }
  /** 이 브라우저의 복구 사본 — 쓰지 못해도 계정 저장은 이어 간다. */
  private async keep(key: string, value: unknown) {
    try {
      await this.recovery.put(key, value);
    } catch (cause) {
      console.warn(
        "문제 추출 복구 사본을 이 브라우저에 쓰지 못했습니다.",
        cause,
      );
    }
  }
  async clear(): Promise<void> {
    await this.tail;
    if (this.lastError) throw this.lastError;
    await this.keep("current", { id: null });
    this.id = undefined;
    this.revision = null;
    this.visibility = "private";
    this.sharedBranchId = null;
    this.title = "";
    this.assets = {};
    this.lastSaved = "";
    this.loading = Promise.resolve(null);
  }
  get conflict() {
    return !!this.conflictError;
  }
}
