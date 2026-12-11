import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { guard } from '@/lib/server';

/** Issues a short-lived token so the phone uploads a PDF or picture straight to the private Blob store. */
export async function POST(req: Request) {
  const body = (await req.json()) as HandleUploadBody;
  try {
    const json = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (_path, clientPayload) => {
        if (guard(clientPayload)) throw new Error('bad passcode');
        return { allowedContentTypes: ['application/pdf', 'image/*'], maximumSizeInBytes: 25 * 1024 * 1024, addRandomSuffix: true };
      },
      onUploadCompleted: async () => {},
    });
    return Response.json(json);
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
