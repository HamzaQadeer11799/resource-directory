import type { Metadata } from "next";
import Link from "next/link";
import { acceptInvite } from "./actions";
import { AcceptInviteForm } from "@/components/accept-invite-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { hashToken } from "@/lib/invites";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Accept invite",
  robots: { index: false },
};

export default async function InvitePage({ params }: PageProps<"/invite/[token]">) {
  const { token } = await params;
  const invite = await prisma.adminInvite.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { email: true, name: true, acceptedAt: true, expiresAt: true },
  });
  const isValid = invite && !invite.acceptedAt && invite.expiresAt > new Date();

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>
            <h1 className="text-xl">{isValid ? "Set up your account" : "Invite not valid"}</h1>
          </CardTitle>
          <CardDescription>
            {isValid
              ? `You're joining the Resource Directory as ${invite.email}.`
              : "This link has expired or was already used. Ask a super admin to send a new invite."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isValid ? (
            <AcceptInviteForm action={acceptInvite.bind(null, token)} name={invite.name} />
          ) : (
            <Link href="/login" className="text-sm underline underline-offset-4">
              Go to admin login
            </Link>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
