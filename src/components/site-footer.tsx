import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="bg-muted/40 mt-auto border-t">
      <div className="text-muted-foreground mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-sm sm:flex-row sm:items-center sm:justify-between">
        <p>Listings are submitted by practices and reviewed before they are published.</p>
        <Link
          href="/login"
          className="flex min-h-11 items-center underline-offset-4 hover:underline"
        >
          Admin login
        </Link>
      </div>
    </footer>
  );
}
