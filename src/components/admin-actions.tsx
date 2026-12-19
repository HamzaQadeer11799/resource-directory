"use client";

import { useState, useTransition } from "react";
import type { AdminRole, AdminStatus } from "@prisma/client";
import {
  resendInvite,
  revokeInvite,
  setAdminRole,
  setAdminStatus,
} from "@/app/admin/admins/actions";
import { Button } from "@/components/ui/button";

type Result = { ok: true } | { ok: false; error: string };

function useAction() {
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isPending, startTransition] = useTransition();

  function run(action: () => Promise<Result>, doneText = "") {
    setError("");
    setNotice("");
    startTransition(async () => {
      const res = await action();
      if (!res.ok) {
        setError(res.error);
      } else if (doneText) {
        setNotice(doneText);
      }
    });
  }

  return { error, notice, isPending, run };
}

function Messages({ error, notice }: { error: string; notice: string }) {
  return (
    <>
      {error && (
        <p role="alert" className="text-destructive max-w-xs text-right text-sm">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-right text-sm text-green-700">
          {notice}
        </p>
      )}
    </>
  );
}

type AdminProps = {
  id: string;
  name: string;
  role: AdminRole;
  status: AdminStatus;
};

export function AdminRowActions({ id, name, role, status }: AdminProps) {
  const { error, notice, isPending, run } = useAction();

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={() => run(() => setAdminRole(id, role === "ADMIN" ? "SUPER_ADMIN" : "ADMIN"))}
          className="h-11"
        >
          {role === "ADMIN" ? "Make super admin" : "Make admin"}
          <span className="sr-only"> ({name})</span>
        </Button>
        <Button
          type="button"
          variant={status === "ACTIVE" ? "ghost" : "outline"}
          disabled={isPending}
          onClick={() => run(() => setAdminStatus(id, status === "ACTIVE" ? "INACTIVE" : "ACTIVE"))}
          className={status === "ACTIVE" ? "text-destructive h-11" : "h-11"}
        >
          {status === "ACTIVE" ? "Deactivate" : "Activate"}
          <span className="sr-only"> {name}</span>
        </Button>
      </div>
      <Messages error={error} notice={notice} />
    </div>
  );
}

export function InviteRowActions({ id, email }: { id: string; email: string }) {
  const { error, notice, isPending, run } = useAction();

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={() => run(() => resendInvite(id), "New link sent")}
          className="h-11"
        >
          Resend<span className="sr-only"> invite to {email}</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={isPending}
          onClick={() => run(() => revokeInvite(id))}
          className="text-destructive h-11"
        >
          Revoke<span className="sr-only"> invite to {email}</span>
        </Button>
      </div>
      <Messages error={error} notice={notice} />
    </div>
  );
}
