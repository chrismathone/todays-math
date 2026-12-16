import { constants } from "node:fs";
import { mkdir, open, unlink } from "node:fs/promises";
import { dirname } from "node:path";
import { z } from "zod";

const studentCredential = z.strictObject({
  id: z.uuid(),
  login: z.string(),
  password: z.string().min(8),
});

export const credentialsSchema = z.strictObject({
  version: z.literal(1),
  ownerId: z.uuid(),
  branchId: z.uuid(),
  grade: z.string(),
  teacher: z.strictObject({
    id: z.uuid(),
    login: z.email(),
    password: z.string().min(8),
  }),
  classId: z.uuid(),
  students: z.tuple([studentCredential, studentCredential]),
});
export type Credentials = z.infer<typeof credentialsSchema>;

export class SetupError extends Error {}

export async function readCredentials(file: string) {
  const handle = await open(
    file,
    constants.O_RDONLY | constants.O_NOFOLLOW,
  ).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return null;
    throw new SetupError("계정 파일을 안전하게 열 수 없습니다.");
  });
  if (!handle) return null;
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || (stat.mode & 0o777) !== 0o600)
      throw new SetupError("계정 파일은 권한 600인 일반 파일이어야 합니다.");
    try {
      return credentialsSchema.parse(JSON.parse(await handle.readFile("utf8")));
    } catch {
      throw new SetupError("계정 파일 형식을 확인해 주세요.");
    }
  } finally {
    await handle.close();
  }
}

export async function saveCredentials(file: string, credentials: Credentials) {
  const handle = await open(file, "wx", 0o600);
  try {
    await handle.writeFile(JSON.stringify(credentials, null, 2) + "\n");
    await handle.sync();
  } finally {
    await handle.close();
  }
}

export async function withSetupLock<T>(file: string, run: () => Promise<T>) {
  await mkdir(dirname(file), { recursive: true, mode: 0o700 });
  const lock = `${file}.lock`;
  const handle = await open(lock, "wx", 0o600).catch(
    (error: NodeJS.ErrnoException) => {
      if (error.code === "EEXIST")
        throw new SetupError(
          "다른 준비 작업이 진행 중입니다. 계정 파일의 잠금을 확인해 주세요.",
        );
      throw error;
    },
  );
  try {
    return await run();
  } finally {
    await handle.close();
    await unlink(lock);
  }
}
