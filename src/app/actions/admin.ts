"use server";

import { revalidatePath } from "next/cache";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/authz";
import { parseEmailList } from "@/lib/validation";

export async function addAllowlistEmails(
  formData: FormData,
): Promise<{ ok: boolean; error?: string; added?: number }> {
  const admin = await requireAdmin();
  const raw = (formData.get("emails") as string) || "";
  const asLeader = formData.get("asLeader") === "on";
  const emails = parseEmailList(raw);
  if (emails.length === 0) {
    return { ok: false, error: "No valid email addresses found." };
  }

  const role: Role = asLeader ? "LEADER" : "MEMBER";
  await prisma.$transaction(
    emails.map((email) =>
      prisma.allowlistEntry.upsert({
        where: { email },
        update: { designatedRole: role, invitedByEmail: admin.email },
        create: { email, designatedRole: role, invitedByEmail: admin.email },
      }),
    ),
  );
  // Keep already-signed-in users' roles in sync with the designation.
  await prisma.user.updateMany({
    where: { email: { in: emails } },
    data: { role },
  });

  revalidatePath("/admin");
  return { ok: true, added: emails.length };
}

export async function removeAllowlistEmail(
  email: string,
): Promise<{ ok: boolean; error?: string }> {
  const admin = await requireAdmin();
  const normalized = email.trim().toLowerCase();
  if (normalized === admin.email.toLowerCase()) {
    return { ok: false, error: "You can't remove your own admin access." };
  }
  await prisma.allowlistEntry.deleteMany({ where: { email: normalized } });
  revalidatePath("/admin");
  return { ok: true };
}

/** Designate (or unset) a user as a team leader by email. */
export async function setLeader(
  email: string,
  makeLeader: boolean,
): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin();
  const normalized = email.trim().toLowerCase();
  const role: Role = makeLeader ? "LEADER" : "MEMBER";

  await prisma.allowlistEntry.upsert({
    where: { email: normalized },
    update: { designatedRole: role },
    create: { email: normalized, designatedRole: role },
  });
  await prisma.user.updateMany({
    where: { email: normalized, role: { not: "ADMIN" } },
    data: { role },
  });

  revalidatePath("/admin");
  return { ok: true };
}
