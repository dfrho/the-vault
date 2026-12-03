// Optional convenience seed: ensure the bootstrap admin is on the allowlist.
// The admin is also auto-granted on first sign-in (see src/auth.ts), so this is
// not strictly required — handy for local demos.
import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  if (!adminEmail) {
    console.log("ADMIN_EMAIL not set — nothing to seed.");
    return;
  }

  await prisma.allowlistEntry.upsert({
    where: { email: adminEmail },
    update: { designatedRole: Role.ADMIN },
    create: { email: adminEmail, designatedRole: Role.ADMIN },
  });

  console.log(`Allowlisted admin: ${adminEmail}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
