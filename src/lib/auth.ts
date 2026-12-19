import { redirect } from "next/navigation";
import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import type { AdminRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";

declare module "next-auth" {
  interface User {
    role: AdminRole;
  }
  interface Session {
    user: { id: string; role: AdminRole } & DefaultSession["user"];
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id: string;
    role: AdminRole;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  providers: [
    Credentials({
      credentials: {
        email: {},
        password: {},
      },
      async authorize(credentials) {
        const email = credentials.email;
        const password = credentials.password;

        if (typeof email !== "string" || typeof password !== "string") {
          return null;
        }

        const admin = await prisma.admin.findUnique({
          where: { email: email.toLowerCase().trim() },
        });

        if (!admin || admin.status !== "ACTIVE") {
          return null;
        }

        const isValid = await bcrypt.compare(password, admin.passwordHash);
        if (!isValid) {
          return null;
        }

        return {
          id: admin.id,
          email: admin.email,
          name: admin.name,
          role: admin.role,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user?.id) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id;
      session.user.role = token.role;
      return session;
    },
  },
});

// sessions last a while, so check the database for deactivated admins and role changes
export async function requireAdmin() {
  const session = await auth();
  if (!session) {
    redirect("/login");
  }

  const admin = await prisma.admin.findUnique({
    where: { id: session.user.id },
    select: { role: true, status: true },
  });
  if (!admin || admin.status !== "ACTIVE") {
    redirect("/login");
  }

  session.user.role = admin.role;
  return session;
}
