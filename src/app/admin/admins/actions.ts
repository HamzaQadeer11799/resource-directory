"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AdminRole, AdminStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { createToken, getInviteExpiry, hashToken, inviteDays } from "@/lib/invites";
import { escapeHtml, getBaseUrl, sendMail } from "@/lib/mail";
import { prisma } from "@/lib/prisma";

type Result = { ok: true } | { ok: false; error: string };

export type InviteState = {
  error: string;
  errors: Record<string, string>;
  sentTo: string;
  values?: Record<string, string>;
};

const inviteSchema = z.object({
  email: z.email("Enter a valid email address").max(200),
  name: z.string().trim().max(100, "Use 100 characters or fewer"),
  role: z.enum(AdminRole),
});

const onlySuperAdmins = "Only super admins can manage admins";

async function requireSuperAdmin() {
  const session = await requireAdmin();
  if (session.user.role !== "SUPER_ADMIN") {
    return null;
  }
  return session;
}

async function sendInvite(email: string, name: string, token: string, inviterName: string) {
  const link = `${await getBaseUrl()}/invite/${token}`;
  const greeting = name ? `Hi ${name},` : "Hi,";
  const text = [
    greeting,
    "",
    `${inviterName} invited you to help manage the Resource Directory.`,
    `Set up your account here: ${link}`,
    "",
    `This link works once and expires in ${inviteDays} days. If you weren't expecting this, you can ignore it.`,
  ].join("\n");
  const html = `<p>${escapeHtml(greeting)}</p>
<p>${escapeHtml(inviterName)} invited you to help manage the Resource Directory.</p>
<p><a href="${escapeHtml(link)}">Set up your account</a></p>
<p>This link works once and expires in ${inviteDays} days. If you weren't expecting this, you can ignore it.</p>`;

  return sendMail({ to: email, subject: "You're invited to the Resource Directory", text, html });
}

function refresh() {
  revalidatePath("/admin/admins");
}

export async function inviteAdmin(_prev: InviteState, formData: FormData): Promise<InviteState> {
  const session = await requireSuperAdmin();
  const values = {
    email: String(formData.get("email") ?? ""),
    name: String(formData.get("name") ?? ""),
    role: String(formData.get("role") ?? ""),
  };
  if (!session) {
    return { error: onlySuperAdmins, errors: {}, sentTo: "", values };
  }

  const parsed = inviteSchema.safeParse({ ...values, email: values.email.toLowerCase().trim() });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    parsed.error.issues.forEach((issue) => {
      const key = String(issue.path[0]);
      if (!errors[key]) {
        errors[key] = issue.message;
      }
    });
    return { error: "Please fix the highlighted fields", errors, sentTo: "", values };
  }

  const { email, name, role } = parsed.data;
  try {
    const existing = await prisma.admin.count({ where: { email } });
    if (existing > 0) {
      return {
        error: "",
        errors: { email: "This email already belongs to an admin" },
        sentTo: "",
        values,
      };
    }

    const token = createToken();
    // a new invite replaces any pending one for the same email
    await prisma.$transaction([
      prisma.adminInvite.deleteMany({ where: { email, acceptedAt: null } }),
      prisma.adminInvite.create({
        data: {
          email,
          name,
          role,
          tokenHash: hashToken(token),
          expiresAt: getInviteExpiry(),
          invitedById: session.user.id,
        },
      }),
    ]);

    const isSent = await sendInvite(email, name, token, session.user.name ?? "An admin");
    refresh();
    if (!isSent) {
      return {
        error: "The invite was saved, but the email couldn't be sent. Try resending it.",
        errors: {},
        sentTo: "",
      };
    }
  } catch (err) {
    console.error(err);
    return { error: "Something went wrong", errors: {}, sentTo: "", values };
  }

  return { error: "", errors: {}, sentTo: email };
}

export async function resendInvite(id: string): Promise<Result> {
  const session = await requireSuperAdmin();
  if (!session) {
    return { ok: false, error: onlySuperAdmins };
  }

  try {
    const invite = await prisma.adminInvite.findUnique({ where: { id } });
    if (!invite || invite.acceptedAt) {
      return { ok: false, error: "Not found" };
    }

    // a fresh token, so the old link stops working
    const token = createToken();
    await prisma.adminInvite.update({
      where: { id },
      data: { tokenHash: hashToken(token), expiresAt: getInviteExpiry() },
    });

    const isSent = await sendInvite(
      invite.email,
      invite.name,
      token,
      session.user.name ?? "An admin",
    );
    refresh();
    if (!isSent) {
      return { ok: false, error: "The email couldn't be sent" };
    }
  } catch (err) {
    console.error(err);
    return { ok: false, error: "Something went wrong" };
  }

  return { ok: true };
}

export async function revokeInvite(id: string): Promise<Result> {
  const session = await requireSuperAdmin();
  if (!session) {
    return { ok: false, error: onlySuperAdmins };
  }

  try {
    const deleted = await prisma.adminInvite.deleteMany({ where: { id, acceptedAt: null } });
    if (deleted.count === 0) {
      return { ok: false, error: "Not found" };
    }
  } catch (err) {
    console.error(err);
    return { ok: false, error: "Something went wrong" };
  }

  refresh();
  return { ok: true };
}

async function updateAdmin(
  id: string,
  data: { role?: AdminRole; status?: AdminStatus },
): Promise<Result> {
  const session = await requireSuperAdmin();
  if (!session) {
    return { ok: false, error: onlySuperAdmins };
  }
  // the person acting is always an active super admin, so blocking self changes keeps one around
  if (id === session.user.id) {
    return { ok: false, error: "You can't change your own account" };
  }

  try {
    const updated = await prisma.admin.updateMany({ where: { id }, data });
    if (updated.count === 0) {
      return { ok: false, error: "Not found" };
    }
  } catch (err) {
    console.error(err);
    return { ok: false, error: "Something went wrong" };
  }

  refresh();
  return { ok: true };
}

export async function setAdminRole(id: string, role: AdminRole): Promise<Result> {
  await requireAdmin();
  if (role !== "SUPER_ADMIN" && role !== "ADMIN") {
    return { ok: false, error: "Invalid role" };
  }
  return updateAdmin(id, { role });
}

export async function setAdminStatus(id: string, status: AdminStatus): Promise<Result> {
  await requireAdmin();
  if (status !== "ACTIVE" && status !== "INACTIVE") {
    return { ok: false, error: "Invalid status" };
  }
  return updateAdmin(id, { status });
}

export async function setNotifyOnResponse(enabled: boolean): Promise<Result> {
  const session = await requireAdmin();

  try {
    await prisma.admin.update({
      where: { id: session.user.id },
      data: { notifyOnResponse: enabled === true },
    });
  } catch (err) {
    console.error(err);
    return { ok: false, error: "Something went wrong" };
  }

  refresh();
  return { ok: true };
}
