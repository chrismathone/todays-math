import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { PrismaClient, type Prisma } from "@prisma/client";
import type { ScanDatabase, ScanSql } from "@/lib/concept-blank/scan/database";

/** 이 시험이 띄운 임시 소켓 안의 PostgreSQL만 쓴다. DB 주소를 외부에서 받지 않는다. */
export async function openScanPostgres(
  options: { serviceClient?: boolean } = {},
) {
  const dir = realpathSync(mkdtempSync("/tmp/cb-rows-"));
  const data = join(dir, "db"),
    port = "54877";
  const env: NodeJS.ProcessEnv = {
    PATH: process.env.PATH,
    LC_ALL: "C",
    NODE_ENV: "test",
  };
  const run = (name: string, args: string[]) =>
    execFileSync(name, args, {
      env,
      stdio: ["pipe", "pipe", "pipe"],
      timeout: 40_000,
    });
  let running = false;
  const clients: PrismaClient[] = [];
  const databaseUrl = (limit: number) =>
    `postgresql://postgres@socket.invalid:${port}/postgres?host=${encodeURIComponent(dir)}&connection_limit=${limit}&connect_timeout=3`;
  const close = async () => {
    try {
      await Promise.all(clients.map((c) => c.$disconnect()));
    } finally {
      if (running) run("pg_ctl", ["-D", data, "-m", "fast", "-w", "stop"]);
      rmSync(dir, { recursive: true, force: true });
    }
  };
  const connect = async (connectionLimit = 1): Promise<ScanDatabase> => {
    const client = new PrismaClient({
      datasources: {
        db: {
          url: databaseUrl(connectionLimit),
        },
      },
    });
    clients.push(client);
    const bind = (
      c: Pick<Prisma.TransactionClient, "$queryRawUnsafe">,
    ): ScanSql => ({
      query: <T extends object>(sql: string, values: readonly unknown[] = []) =>
        c.$queryRawUnsafe<T[]>(sql, ...values),
    });
    const db: ScanDatabase = {
      ...bind(client),
      transaction: (run) =>
        client.$transaction((tx) => run(bind(tx)), { timeout: 10_000 }),
    };
    const [check] = await db.query<{ local: boolean }>(
      `SELECT inet_server_addr() IS NULL AND current_setting('data_directory')=$1::text AS local`,
      [data],
    );
    if (!check?.local) throw new Error("시험 소켓을 확인할 수 없습니다.");
    return db;
  };
  try {
    run("initdb", [
      "-D",
      data,
      "-U",
      "postgres",
      "--encoding=UTF8",
      "--no-locale",
      "--auth-local=trust",
      "--auth-host=reject",
      "--no-sync",
    ]);
    run("pg_ctl", [
      "-D",
      data,
      "-w",
      "-l",
      join(dir, "server.log"),
      "-o",
      `-F -h '' -k ${dir} -p ${port} -c unix_socket_permissions=0700 -c log_min_error_statement=panic`,
      "start",
    ]);
    running = true;
    const root = join(process.cwd(), "prisma/migrations");
    const migrations = readdirSync(root, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !d.name.startsWith("."))
      .map((d) => d.name)
      .sort()
      .map(
        (n) =>
          "BEGIN;\n" +
          readFileSync(join(root, n, "migration.sql"), "utf8") +
          "\nCOMMIT;",
      );
    const script = join(dir, "setup.sql");
    writeFileSync(
      script,
      [
        "CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN;",
        ...migrations,
      ].join("\n"),
    );
    run("psql", [
      "-X",
      "-q",
      "-w",
      "-h",
      dir,
      "-p",
      port,
      "-U",
      "postgres",
      "-d",
      "postgres",
      "-v",
      "ON_ERROR_STOP=1",
      "-f",
      script,
    ]);
    const first = await connect();
    const second = await connect();
    if (options.serviceClient) await connect(2);
    return {
      first,
      second,
      prisma: clients.at(-1)!,
      databaseUrl: databaseUrl(4),
      close,
    };
  } catch (error) {
    await close();
    throw error;
  }
}
