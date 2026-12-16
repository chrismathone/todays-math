import { notFound } from "next/navigation";
import { LectureWatchTeacherHiFi } from "./LectureWatchTeacherHiFi";
import { HIFI_KEYS } from "./variants";

export default async function LectureWatchTeacherHiFiPage({
  searchParams,
}: {
  searchParams: Promise<{ hifi?: string | string[] }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const { hifi } = await searchParams;
  return (
    <LectureWatchTeacherHiFi
      variant={HIFI_KEYS.find((key) => key === hifi) ?? "1"}
    />
  );
}
