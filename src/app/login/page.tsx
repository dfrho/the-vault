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
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <span
            aria-hidden
            className="mono inline-flex size-10 items-center justify-center rounded-[10px] bg-primary text-base text-on-primary"
          >
            V
          </span>
          <h1 className="display-md">The Vault.</h1>
          <p className="text-sm text-fg-2">
            The team&apos;s archive of Claude Code skills, prompts and projects. Invite only.
          </p>
        </div>

        <div className="panel flex flex-col gap-4 p-6">
          {denied ? (
            <p role="alert" className="alert-error">
              {revoked
                ? "Your account no longer has access. Ask an admin to add you back."
                : "That account isn't on the allowlist. Ask an admin to add your work email, then try again."}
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
          ) : (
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
          )}

          <p className="text-center text-xs text-fg-3">Use your work Google account.</p>

          {devLoginEnabled && !revoked ? (
            <form
              className="flex flex-col gap-2 border-t border-border pt-4"
              action={async (formData: FormData) => {
                "use server";
                await signIn("dev", {
                  email: String(formData.get("email") ?? ""),
                  redirectTo: "/",
                });
              }}
            >
              <label className="label mb-0" htmlFor="dev-email">
                Dev sign-in <span className="font-normal text-fg-3">(local only)</span>
              </label>
              <input id="dev-email" name="email" type="email" required className="field" />
              <button type="submit" className="btn btn-ghost w-full">
                Sign in without Google
              </button>
            </form>
          ) : null}
        </div>
      </div>
    </main>
  );
}
