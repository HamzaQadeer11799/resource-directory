import { Prisma } from "@prisma/client";
import { escapeLike } from "@/lib/utils";

// matches name, address, category names and any answer text on a resource aliased as r
export function searchResources(q: string) {
  const like = `%${escapeLike(q)}%`;
  return Prisma.sql`(
    r."name" ILIKE ${like}
    OR r."address" ILIKE ${like}
    OR EXISTS (
      SELECT 1 FROM "_CategoryToResource" cr
      JOIN "Category" c ON c."id" = cr."A"
      WHERE cr."B" = r."id" AND c."name" ILIKE ${like}
    )
    OR EXISTS (
      SELECT 1 FROM jsonb_each(r."answers") a
      WHERE a.value->>'value' ILIKE ${like} OR a.value->>'other' ILIKE ${like}
    )
  )`;
}
