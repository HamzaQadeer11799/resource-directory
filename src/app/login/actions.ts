"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth";

type State = { error: string } | null;

export async function login(_prev: State, formData: FormData): Promise<State> {
  const email = formData.get("email");
  const password = formData.get("password");

  if (!email || !password) {
    return { error: "Email and password are required" };
  }

  try {
    await signIn("credentials", { email, password, redirectTo: "/admin" });
  } catch (err) {
    if (err instanceof AuthError) {
      return { error: "Invalid email or password" };
    }
    throw err;
  }

  return null;
}
