import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { auth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { AdminNav, AdminNavLinks } from "@/components/admin-nav";
import { AdminMobileNav } from "@/components/admin-mobile-nav";
import { logout } from "./actions";

async function AdminUser() {
  const session = await auth();
  if (!session) {
    redirect("/login");
  }

  return (
    <div className="flex items-center gap-3">
      <span className="text-muted-foreground hidden truncate text-sm sm:block">
        {session.user.name}
      </span>
      <form action={logout}>
        <Button type="submit" variant="outline" className="h-11">
          <LogOut className="size-4" aria-hidden="true" />
          Log out
        </Button>
      </form>
    </div>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex flex-1">
      <aside className="sticky top-0 hidden h-svh w-64 shrink-0 border-r lg:block">
        <div className="flex h-16 items-center border-b px-6">
          <Link href="/admin" className="font-semibold">
            Resource Directory
          </Link>
        </div>
        <Suspense fallback={<AdminNavLinks pathname="" />}>
          <AdminNav />
        </Suspense>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="bg-background sticky top-0 z-10 flex h-16 items-center gap-2 border-b px-4 sm:px-6">
          <AdminMobileNav />
          <span className="font-semibold lg:hidden">Admin</span>
          <div className="ml-auto">
            <Suspense fallback={null}>
              <AdminUser />
            </Suspense>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
