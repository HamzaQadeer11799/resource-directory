import { readImage } from "@/lib/storage";

export async function GET(_req: Request, { params }: RouteContext<"/api/uploads/[name]">) {
  const { name } = await params;
  const image = await readImage(name);

  if (!image) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(new Uint8Array(image.data), {
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
