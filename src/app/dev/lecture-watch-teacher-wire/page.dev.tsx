import { notFound } from "next/navigation";
import {
  LectureWatchTeacherWire,
  type Variant,
} from "./LectureWatchTeacherWire";

export default async function LectureWatchTeacherWirePage({
  searchParams,
}: {
  searchParams: Promise<{ wire?: string | string[] }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const { wire } = await searchParams;
  const variants: readonly Variant[] = ["a", "b", "c", "d", "e"];
  return (
    <LectureWatchTeacherWire
      variant={variants.find((key) => key === wire) ?? "a"}
    />
  );
}
