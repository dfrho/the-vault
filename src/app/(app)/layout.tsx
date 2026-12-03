import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/authz";
import { NavBar } from "@/components/NavBar";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <>
      <NavBar />
      <div className="mx-auto w-full max-w-6xl flex-1 px-5 py-8">{children}</div>
      <footer className="border-t border-[color:var(--color-line)] px-5 py-6 text-center">
        <p className="mono text-[0.65rem] text-[color:var(--color-faint)]">
          The Vault · internal team archive · keep entries free of PII
        </p>
      </footer>
    </>
  );
}
