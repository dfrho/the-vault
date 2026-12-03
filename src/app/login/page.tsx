import { redirect } from "next/navigation";
import { auth, signIn } from "@/auth";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; callbackUrl?: string }>;
}) {
  const session = await auth();
  if (session?.user) redirect("/");

  const { error } = await searchParams;
  const denied = error === "AccessDenied";

  return (
    <main className="flex min-h-screen items-center justify-center px-5">
      <div className="w-full max-w-md">
        <div className="panel relative overflow-hidden p-8">
          {/* vault-door motif: a thick brass frame + rivets */}
          <span
            aria-hidden
            className="absolute inset-0 m-3 rounded border border-[color:var(--color-line)]"
          />
          <div className="relative flex flex-col gap-6 text-center">
            <div>
              <p className="eyebrow">Members only</p>
              <h1 className="display mt-2 text-3xl font-700 tracking-tight">
                THE VAULT
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-[color:var(--color-muted)]">
                The team&apos;s archive of Claude Code skills, prompts, and
                projects. Access is invite-only.
              </p>
            </div>

            {denied ? (
              <p className="mono rounded border border-[color:var(--color-danger)] bg-[color:var(--color-danger)]/10 px-3 py-2 text-xs text-[color:var(--color-danger)]">
                That account isn&apos;t on the allowlist. Ask an admin to add your
                work email, then try again.
              </p>
            ) : null}

            <form
              action={async () => {
                "use server";
                await signIn("google", { redirectTo: "/" });
              }}
            >
              <button type="submit" className="btn btn-primary w-full">
                Continue with Google
              </button>
            </form>

            <p className="mono text-[0.65rem] text-[color:var(--color-faint)]">
              Sign in with your work Google account.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
