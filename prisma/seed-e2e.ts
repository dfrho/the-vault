// Fixture data for end-to-end tests. Wipes every table, so it refuses to run
// anywhere except a local database.
import { PrismaClient } from "@prisma/client";

const url = process.env.DATABASE_URL ?? "";
if (process.env.NODE_ENV === "production" || !/@(localhost|127\.0\.0\.1)[:/]/.test(url)) {
  console.error("seed-e2e only runs against a local database.");
  process.exit(1);
}

const prisma = new PrismaClient();
const DOMAIN = "example.com";
export const email = (name: string) => `${name}@${DOMAIN}`;

async function main() {
  await prisma.securityEvent.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.review.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.rating.deleteMany();
  await prisma.attachment.deleteMany();
  await prisma.post.deleteMany();
  await prisma.user.deleteMany();
  await prisma.allowlistEntry.deleteMany();

  const people = [
    { name: "admin", display: "Admin", role: "ADMIN" as const },
    { name: "grace", display: "Grace H.", role: "LEADER" as const },
    { name: "kofi", display: "Kofi A.", role: "LEADER" as const },
    { name: "ada", display: "Ada L.", role: "MEMBER" as const },
    { name: "kwame", display: "Kwame O.", role: "MEMBER" as const },
  ];
  const ids: Record<string, string> = {};
  for (const p of people) {
    await prisma.allowlistEntry.create({ data: { email: email(p.name), designatedRole: p.role } });
    const u = await prisma.user.create({ data: { email: email(p.name), name: p.display, role: p.role } });
    ids[p.name] = u.id;
  }
  await prisma.allowlistEntry.create({ data: { email: email("removable") } });

  await prisma.post.create({
    data: {
      type: "PROJECT",
      title: "Claude Code onboarding starter",
      summary: "A ready-to-clone project with CLAUDE.md, skills and hooks preconfigured.",
      markdownBody: "## Overview\n\nClone it and run `npm install`.",
      tags: ["onboarding"],
      status: "APPROVED",
      authorId: ids.grace,
      approvedById: ids.kofi,
      approvedAt: new Date(),
    },
  });
  console.log("e2e fixture ready");
}

main().finally(() => prisma.$disconnect());
