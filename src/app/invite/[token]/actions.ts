"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { signIn } from "@/lib/auth";
import { hashToken } from "@/lib/invites";
import { prisma } from "@/lib/prisma";

export type AcceptState = {
  error: string;
  errors: Record<string, string>;
  name?: string;
};

const acceptSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(100, "Use 100 characters or fewer"),
    // bcrypt only uses the first 72 bytes
    password: z.string().min(8, "Use at least 8 characters").max(72, "Use 72 characters or fewer"),
    confirm: z.string(),
  })
  .refine((data) => data.password === data.confirm, {
    path: ["confirm"],
    message: "Passwords don't match",
  });

const invalidLink = "This invite link is no longer valid. Ask a super admin to send a new one.";

export async function acceptInvite(
  token: string,
  _prev: AcceptState,
  formData: FormData,
): Promise<AcceptState> {
  const name = String(formData.get("name") ?? "");
  const parsed = acceptSchema.safeParse({
    name,
    password: String(formData.get("password") ?? ""),
    confirm: String(formData.get("confirm") ?? ""),
  });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    parsed.error.issues.forEach((issue) => {
      const key = String(issue.path[0]);
      if (!errors[key]) {
        errors[key] = issue.message;
      }
    });
    return { error: "Please fix the highlighted fields", errors, name };
  }

  let email = "";
  try {
    const invite = await prisma.adminInvite.findUnique({ where: { tokenHash: hashToken(token) } });
    if (!invite || invite.acceptedAt || invite.expiresAt < new Date()) {
      return { error: invalidLink, errors: {}, name };
    }

    const existing = await prisma.admin.count({ where: { email: invite.email } });
    if (existing > 0) {
      return {
        error: "An account with this email already exists. Try signing in instead.",
        errors: {},
        name,
      };
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 10);
    const isCreated = await prisma.$transaction(async (tx) => {
      // marking it used first means the same link can't create two accounts
      const used = await tx.adminInvite.updateMany({
        where: { id: invite.id, acceptedAt: null },
        data: { acceptedAt: new Date() },
      });
      if (used.count === 0) {
        return false;
      }
      await tx.admin.create({
        data: {
          email: invite.email,
          name: parsed.data.name,
          role: invite.role,
          passwordHash,
        },
      });
      return true;
    });
    if (!isCreated) {
      return { error: invalidLink, errors: {}, name };
    }
    email = invite.email;
  } catch (err) {
    console.error(err);
    return { error: "Something went wrong", errors: {}, name };
  }

  await signIn("credentials", { email, password: parsed.data.password, redirectTo: "/admin" });
  return { error: "", errors: {} };
}
