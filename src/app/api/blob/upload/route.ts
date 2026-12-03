import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/authz";
import { MAX_UPLOAD_BYTES, uploadPrefix } from "@/lib/constants";

// Issues short-lived client tokens so the browser uploads straight to Vercel
// Blob (bypassing the 4.5 MB function body limit). Signed-in members only, and
// only into their own uploads/<userId>/ folder.
export async function POST(request: Request): Promise<NextResponse> {
  const body = (await request.json()) as HandleUploadBody;
  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const user = await getCurrentUser();
        if (!user) throw new Error("Sign in to upload files.");
        if (!pathname.startsWith(uploadPrefix(user.id)) || pathname.includes("..")) {
          throw new Error("Invalid upload path.");
        }
        return {
          maximumSizeInBytes: MAX_UPLOAD_BYTES,
          addRandomSuffix: true,
          validUntil: Date.now() + 10 * 60 * 1000,
        };
      },
    });
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
