"use server";

import { revalidatePath } from "next/cache";
import { Prisma, type Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/authz";
import { adminEmail } from "@/lib/access";
import { LEADER_CAP } from "@/lib/constants";
import { exceedsLeaderCap } from "@/lib/policy";
import { parseEmailList } from "@/lib/validation";
import { recordSecurityEvent } from "@/lib/security";

type Result = { ok: boolean; error?: string; added?: number };

const CAP_ERROR = `There are already ${LEADER_CAP} leaders. Remove one before adding another.`;

class UserError extends Error {}

/** Security event log: who did what, without email addresses. */
function audit(event: string, actorId: string, detail: Record<string, string | number | boolean | null> = {}) {
  return recordSecurityEvent(event, actorId, detail);
}

/** Admins (bootstrap or designated) are never changed by these actions. */
async function adminEmails(tx: Prisma.TransactionClient, emails: string[]): Promise<Set<string>> {
  const entries = await tx.allowlistEntry.findMany({
    where: { email: { in: emails }, designatedRole: "ADMIN" },
    select: { email: true },
  });
  const set = new Set(entries.map((e) => e.email));
  if (adminEmail() && emails.includes(adminEmail())) set.add(adminEmail());
  return set;
}

/** Leaders after the change must not exceed LEADER_CAP. */
async function assertLeaderCap(tx: Prisma.TransactionClient, newLeaders: string[]) {
  const others = await tx.allowlistEntry.count({
    where: { designatedRole: "LEADER", email: { notIn: newLeaders } },
  });
  if (exceedsLeaderCap(others, newLeaders.length, LEADER_CAP)) throw new UserError(CAP_ERROR);
}

async function inTransaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  return prisma.$transaction(fn, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

function fail(e: unknown): Result {
  if (e instanceof UserError) return { ok: false, error: e.message };
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2034") {
    return { ok: false, error: "Someone else changed access at the same time. Try again." };
  }
  throw e;
}

export async function addAllowlistEmails(formData: FormData): Promise<Result> {
  const admin = await requireAdmin();
  const emails = parseEmailList((formData.get("emails") as string) || "");
  const asLeader = formData.get("asLeader") === "on";
  if (emails.length === 0) {
    return { ok: false, error: "No valid email addresses found. Check the list and try again." };
  }

  try {
    await inTransaction(async (tx) => {
      const admins = await adminEmails(tx, emails);
      const targets = emails.filter((e) => !admins.has(e));
      const role: Role = asLeader ? "LEADER" : "MEMBER";
      if (asLeader) await assertLeaderCap(tx, targets);

      for (const email of targets) {
        await tx.allowlistEntry.upsert({
          where: { email },
          update: { designatedRole: role, invitedByEmail: admin.email },
          create: { email, designatedRole: role, invitedByEmail: admin.email },
        });
      }
      await tx.user.updateMany({ where: { email: { in: targets } }, data: { role } });
    });
  } catch (e) {
    return fail(e);
  }

  await audit("allowlist_add", admin.id, { count: emails.length, asLeader });
  revalidatePath("/admin");
  return { ok: true, added: emails.length };
}

export async function removeAllowlistEmail(email: string): Promise<Result> {
  const admin = await requireAdmin();
  const normalized = email.trim().toLowerCase();
  if (normalized === admin.email.toLowerCase()) {
    return { ok: false, error: "You can't remove your own admin access." };
  }
  if (normalized === adminEmail()) {
    return { ok: false, error: "That admin is set in the app's environment settings and can't be removed here." };
  }
  await prisma.$transaction([
    prisma.allowlistEntry.deleteMany({ where: { email: normalized } }),
    prisma.user.updateMany({ where: { email: normalized }, data: { role: "MEMBER" } }),
  ]);
  await audit("allowlist_remove", admin.id);
  revalidatePath("/admin");
  return { ok: true };
}

/** Appoint or unset a team leader. The person must already be on the allowlist. */
export async function setLeader(email: string, makeLeader: boolean): Promise<Result> {
  const admin = await requireAdmin();
  const normalized = email.trim().toLowerCase();

  try {
    await inTransaction(async (tx) => {
      if ((await adminEmails(tx, [normalized])).size > 0) {
        throw new UserError("Admins can already review. Leave their role as is.");
      }
      const entry = await tx.allowlistEntry.findUnique({ where: { email: normalized } });
      if (!entry) throw new UserError(`${normalized} isn't on the allowlist. Add them first.`);
      if (makeLeader) await assertLeaderCap(tx, [normalized]);

      const role: Role = makeLeader ? "LEADER" : "MEMBER";
      await tx.allowlistEntry.update({ where: { email: normalized }, data: { designatedRole: role } });
      await tx.user.updateMany({ where: { email: normalized }, data: { role } });
    });
  } catch (e) {
    return fail(e);
  }

  await audit(makeLeader ? "leader_set" : "leader_unset", admin.id);
  revalidatePath("/admin");
  return { ok: true };
}
