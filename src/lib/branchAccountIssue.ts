import "server-only";
import { randomBytes } from "node:crypto";
import { hash } from "bcryptjs";
import type { BranchRole } from "@prisma/client";
import {
  ALL_WORKSPACE_MENUS,
  type WorkspaceMenu,
} from "@/contracts/accountAccess.contract";
import { recordAudit } from "./audit";
import { db } from "./db";

export const generateBranchAccountPassword = () =>
  randomBytes(12).toString("base64url");

/** Shared issuance for the branch console and the review-account tool. */
export async function issueBranchAccount(
  actor: { id: string; branchId: string; branchRole: BranchRole },
  input: { email: string; name: string; role: BranchRole },
  options: {
    id?: string;
    password?: string;
    menus?: readonly WorkspaceMenu[];
  } = {},
) {
  if (
    actor.branchRole !== "owner" &&
    (actor.branchRole !== "manager" || input.role !== "teacher")
  )
    throw new Error("지점 계정을 발급할 권한이 없습니다.");

  const initialPassword = options.password ?? generateBranchAccountPassword();
  const { id, menus } = options;
  const user = await db.user.create({
    data: {
      ...(id ? { id } : {}),
      email: input.email,
      name: input.name,
      passwordHash: await hash(initialPassword, 10),
      approvalStatus: "approved",
      branchId: actor.branchId,
      branchRole: input.role,
      isAdmin: input.role !== "teacher",
      isSuperAdmin: false,
      ...(menus
        ? {
            disabledMenus: ALL_WORKSPACE_MENUS.filter(
              (menu) => !menus.includes(menu),
            ),
          }
        : {}),
    },
    select: { id: true, email: true, name: true, branchRole: true },
  });
  await recordAudit({
    userId: user.id,
    actorId: actor.id,
    action: "branch.account_created",
    outcome: "success",
    details: { branchId: actor.branchId, role: input.role },
  });
  return { ...user, initialPassword };
}
