import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/authz";
import { ALLOWED_UPLOAD_TYPES, MAX_UPLOAD_BYTES, uploadPrefix } from "@/lib/constants";

class UploadRefused extends Error {}

// Issues short-lived client tokens so the browser uploads straight to Vercel
// Blob (bypassing the 4.5 MB function body limit). Signed-in members only, and
// only into their own uploads/<userId>/ folder.
export async function POST(request: Request): Promise<NextResponse> {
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
        if (!pathname.startsWith(uploadPrefix(user.id)) || pathname.includes("..")) {
          throw new UploadRefused("Invalid upload path.");
        }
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
    const message = e instanceof UploadRefused ? e.message : "Upload failed.";
    console.error(JSON.stringify({ event: "upload_token_refused", error: (e as Error).name }));
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
