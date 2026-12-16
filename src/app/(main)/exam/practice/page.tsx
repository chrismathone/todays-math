import { redirect } from "next/navigation";
import { getAccountAccess } from "@/lib/accountAccess";
import { accountRouteAllowed } from "@/lib/accountRouteAccess";
import { routeAccessFor } from "@/lib/routeAccess";
import {
  examPracticeHref,
  readReasoningScope,
} from "@/lib/examStudy/reasoningScope";

export default async function ExamPracticePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const account = await getAccountAccess();
  if (!account) redirect("/login");
  if (
    account.role !== "director" ||
    routeAccessFor(account.role, "GET", "/exam/practice") !== "allow" ||
    !accountRouteAllowed(account, "GET", "/exam/practice")
  )
    redirect("/");
  const scope = readReasoningScope(await searchParams);
  redirect(examPracticeHref(scope));
}
