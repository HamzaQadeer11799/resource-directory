import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";
import { AdminRowActions, InviteRowActions } from "@/components/admin-actions";
import { InviteForm } from "@/components/invite-form";
import { NotifyToggle } from "@/components/notify-toggle";
import { ActiveBadge } from "@/components/status-badge";
import { badgeVariants } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium" });

function RoleBadge({ isSuper }: { isSuper: boolean }) {
  return (
    <span
      className={cn(
        badgeVariants({ variant: "secondary" }),
        isSuper && "bg-violet-100 text-violet-900",
      )}
    >
      {isSuper ? "Super admin" : "Admin"}
    </span>
  );
}

export default async function AdminsPage() {
  const session = await requireAdmin();
  const isSuper = session.user.role === "SUPER_ADMIN";

  const [admins, invites] = await Promise.all([
    prisma.admin.findMany({
      orderBy: [{ status: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        notifyOnResponse: true,
        createdAt: true,
      },
    }),
    prisma.adminInvite.findMany({
      where: { acceptedAt: null },
      orderBy: { createdAt: "desc" },
      include: { invitedBy: { select: { name: true } } },
    }),
  ]);

  const now = new Date();
  const me = admins.find((admin) => admin.id === session.user.id);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Admins</h1>
        <p className="text-muted-foreground">
          {isSuper
            ? "Invite people to help manage the directory, and control who has access."
            : "People who can manage the directory. Only super admins can invite or change admins."}
        </p>
      </div>

      <NotifyToggle enabled={me?.notifyOnResponse ?? true} />

      {isSuper && <InviteForm />}

      <section aria-labelledby="admins-heading" className="flex flex-col gap-3">
        <h2 id="admins-heading" className="text-lg font-semibold">
          Admins ({admins.length})
        </h2>
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="px-4">Name</TableHead>
                <TableHead className="px-4">Role</TableHead>
                <TableHead className="px-4">Status</TableHead>
                <TableHead className="px-4">Joined</TableHead>
                {isSuper && (
                  <TableHead className="px-4">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {admins.map((admin) => {
                const isMe = admin.id === session.user.id;
                return (
                  <TableRow key={admin.id}>
                    <TableCell className="max-w-72 px-4 py-3 whitespace-normal">
                      <p className="font-medium break-words">
                        {admin.name}
                        {isMe && <span className="text-muted-foreground font-normal"> (you)</span>}
                      </p>
                      <p className="text-muted-foreground text-sm break-all">{admin.email}</p>
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <RoleBadge isSuper={admin.role === "SUPER_ADMIN"} />
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <ActiveBadge isActive={admin.status === "ACTIVE"} />
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      {dateFormat.format(admin.createdAt)}
                    </TableCell>
                    {isSuper && (
                      <TableCell className="px-4 py-3">
                        {!isMe && (
                          <AdminRowActions
                            id={admin.id}
                            name={admin.name}
                            role={admin.role}
                            status={admin.status}
                          />
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </section>

      <section aria-labelledby="invites-heading" className="flex flex-col gap-3">
        <h2 id="invites-heading" className="text-lg font-semibold">
          Pending invites ({invites.length})
        </h2>
        {invites.length === 0 ? (
          <p className="text-muted-foreground rounded-xl border border-dashed p-6 text-center text-sm">
            No pending invites.
          </p>
        ) : (
          <div className="rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="px-4">Email</TableHead>
                  <TableHead className="px-4">Role</TableHead>
                  <TableHead className="px-4">Invited by</TableHead>
                  <TableHead className="px-4">Expires</TableHead>
                  {isSuper && (
                    <TableHead className="px-4">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {invites.map((invite) => {
                  const isExpired = invite.expiresAt < now;
                  return (
                    <TableRow key={invite.id}>
                      <TableCell className="max-w-72 px-4 py-3 whitespace-normal">
                        <p className="break-all">{invite.email}</p>
                        {invite.name && (
                          <p className="text-muted-foreground text-sm break-words">{invite.name}</p>
                        )}
                      </TableCell>
                      <TableCell className="px-4 py-3">
                        <RoleBadge isSuper={invite.role === "SUPER_ADMIN"} />
                      </TableCell>
                      <TableCell className="px-4 py-3">
                        {invite.invitedBy?.name ?? "A removed admin"}
                      </TableCell>
                      <TableCell className={cn("px-4 py-3", isExpired && "text-destructive")}>
                        {isExpired ? "Expired" : dateFormat.format(invite.expiresAt)}
                      </TableCell>
                      {isSuper && (
                        <TableCell className="px-4 py-3">
                          <InviteRowActions id={invite.id} email={invite.email} />
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </div>
  );
}
