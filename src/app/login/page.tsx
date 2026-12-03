import { redirect } from "next/navigation";
import { auth, signIn, signOut } from "@/auth";
import { getCurrentUser } from "@/lib/authz";
import { devLoginEnabled } from "@/lib/env";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; callbackUrl?: string }>;
}) {
  if (await getCurrentUser()) redirect("/");
  // Signed in, but no longer on the allowlist: show the message, offer sign-out.
  const session = await auth();
  const revoked = Boolean(session?.user);

  const { error } = await searchParams;
  const denied = error === "AccessDenied" || revoked;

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

            {revoked ? (
              <form
                action={async () => {
                  "use server";
                  await signOut({ redirectTo: "/login" });
                }}
              >
                <button type="submit" className="btn btn-ghost w-full">
                  Sign out
                </button>
              </form>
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

            {devLoginEnabled ? (
              <form
                className="flex flex-col gap-2 border-t border-[color:var(--color-line)] pt-4"
                action={async (formData: FormData) => {
                  "use server";
                  await signIn("dev", {
                    email: String(formData.get("email") ?? ""),
                    redirectTo: "/",
                  });
                }}
              >
                <label className="label" htmlFor="dev-email">
                  Dev sign-in (local only)
                </label>
                <input id="dev-email" name="email" type="email" required className="field" />
                <button type="submit" className="btn btn-ghost w-full">
                  Sign in without Google
                </button>
              </form>
            ) : null}
          </div>
        </div>
      </div>
    </main>
  );
}
