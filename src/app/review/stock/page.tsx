import { redirect } from "next/navigation";
import ReviewShell from "@/components/review/ReviewShell";
import ReviewAccountMenu from "@/components/review/ReviewAccountMenu";
import { StockImport } from "@/components/review/StockImport";
import { choiceStockAdoptionRequestSchema } from "@/contracts/choiceStockAdoption.contract";
import { reasoningAdoptionRequestSchema } from "@/contracts/reasoningAdoption.contract";
import { getAccountAccess } from "@/lib/accountAccess";
import { accountRouteAllowed } from "@/lib/accountRouteAccess";
import release from "./release-20261214.json";

export default async function ReviewStockPage() {
  const account = await getAccountAccess();
  if (!account) redirect("/login?callbackUrl=%2Freview%2Fstock");
  if (
    account.role !== "director" ||
    account.approvalStatus !== "approved" ||
    !accountRouteAllowed(account, "GET", "/review") ||
    !accountRouteAllowed(account, "POST", "/api/problems/reasoning/adopt") ||
    !accountRouteAllowed(account, "POST", "/api/problems/choice-stock/adopt")
  )
    redirect("/review");

  return (
    <ReviewShell account={<ReviewAccountMenu />} subtitle="준비된 수학 문항">
      <StockImport
        choices={release.choices.map((item) =>
          choiceStockAdoptionRequestSchema.parse(item),
        )}
        written={release.written.map((item) =>
          reasoningAdoptionRequestSchema.parse(item),
        )}
      />
    </ReviewShell>
  );
}
