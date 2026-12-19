import { mkdir, readFile, unlink, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";

// local folder in dev, a mounted Railway volume in production
const uploadDir =
  process.env.UPLOAD_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), "uploads");

function filePath(name: string) {
  return path.join(/* turbopackIgnore: true */ uploadDir, name);
}

const namePattern = /^[a-f0-9-]{36}\.(png|jpg|webp)$/;

const contentTypes: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
};

// check the real file signature, not the type the browser claims
export function detectImageType(bytes: Uint8Array) {
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return "png";
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpg";
  }
  const riff = String.fromCharCode(...bytes.slice(0, 4));
  const webp = String.fromCharCode(...bytes.slice(8, 12));
  if (riff === "RIFF" && webp === "WEBP") {
    return "webp";
  }
  return null;
}

export async function saveImage(bytes: Uint8Array, ext: string) {
  const name = `${randomUUID()}.${ext}`;
  await mkdir(uploadDir, { recursive: true });
  await writeFile(filePath(name), bytes);
  return name;
}

export async function deleteImage(name: string) {
  if (!namePattern.test(name)) {
    return;
  }
  await unlink(filePath(name)).catch(() => {});
}

export async function readImage(name: string) {
  if (!namePattern.test(name)) {
    return null;
  }
  try {
    const data = await readFile(filePath(name));
    const ext = name.split(".")[1];
    return { data, contentType: contentTypes[ext] };
  } catch {
    return null;
  }
}
