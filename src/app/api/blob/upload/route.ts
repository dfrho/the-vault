import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/authz";
import { ALLOWED_UPLOAD_TYPES, MAX_UPLOAD_BYTES, UPLOAD_TOKENS_PER_HOUR } from "@/lib/constants";
import { isOwnUploadPath } from "@/lib/policy";
import { recordSecurityEvent, uploadLimitReached } from "@/lib/security";

class UploadRefused extends Error {}
class UploadLimited extends Error {}

// Issues short-lived client tokens so the browser uploads straight to Vercel
// Blob (bypassing the 4.5 MB function body limit). Signed-in members only, and
// only into their own uploads/<userId>/ folder, and at most
// UPLOAD_TOKENS_PER_HOUR tokens per member per hour.
export async function POST(request: Request): Promise<NextResponse> {
  let actorId: string | null = null;
  try {
    const body = (await request.json()) as HandleUploadBody;
    if (body?.type !== "blob.generate-client-token") {
      return NextResponse.json({ error: "Upload failed." }, { status: 400 });
    }
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const user = await getCurrentUser();
        if (!user) throw new UploadRefused("Sign in to upload files.");
        actorId = user.id;
        if (!isOwnUploadPath(user.id, pathname)) {
          throw new UploadRefused("Invalid upload path.");
        }
        if (await uploadLimitReached(user.id)) {
          throw new UploadLimited(
            `You've uploaded ${UPLOAD_TOKENS_PER_HOUR} files in the last hour. Try again later.`,
          );
        }
        await recordSecurityEvent("upload_token_issued", user.id);
        return {
          maximumSizeInBytes: MAX_UPLOAD_BYTES,
          allowedContentTypes: ALLOWED_UPLOAD_TYPES,
          addRandomSuffix: true,
          validUntil: Date.now() + 10 * 60 * 1000,
        };
      },
    });
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof UploadLimited) {
      await recordSecurityEvent("upload_rate_limited", actorId);
      return NextResponse.json({ error: e.message }, { status: 429 });
    }
    const message = e instanceof UploadRefused ? e.message : "Upload failed.";
    await recordSecurityEvent("upload_token_refused", actorId, { error: (e as Error).name });
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
