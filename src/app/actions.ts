"use server";

import { cookies } from "next/headers";

export async function setView(view: string) {
  const cookieStore = await cookies();
  cookieStore.set("view", view === "list" ? "list" : "card", {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}
