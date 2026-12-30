"use client";

import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  formatCirclesCredentials,
  getCirclesUrl,
} from "@/lib/supabase/circles-accounts";

export type CirclesCredentials = {
  personName: string;
  loginId: string;
  temporaryPassword: string;
};

export function CredentialsDialog({
  credentials,
  onClose,
}: {
  credentials: CirclesCredentials | null;
  onClose: () => void;
}) {
  const copy = async () => {
    if (!credentials) return;
    try {
      await navigator.clipboard.writeText(
        formatCirclesCredentials(
          credentials.loginId,
          credentials.temporaryPassword,
          getCirclesUrl(),
        ),
      );
      toast.success("Sign-in details copied");
    } catch {
      toast.error("Could not copy. Select the details and copy them manually.");
    }
  };

  return (
    <Dialog
      open={Boolean(credentials)}
      onOpenChange={open => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className="sm:max-w-md"
        // The password cannot be shown again, so a stray click must not lose it.
        onInteractOutside={event => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>
            Sign-in details for {credentials?.personName}
          </DialogTitle>
          <DialogDescription>
            Copy these now. The temporary password is shown only once, and they
            will choose a new one when they first sign in.
          </DialogDescription>
        </DialogHeader>
        <dl className="space-y-3 rounded-lg border bg-muted/40 p-4">
          <div>
            <dt className="text-sm text-muted-foreground">Member ID</dt>
            <dd className="select-all font-mono font-medium">
              {credentials?.loginId}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">
              Temporary password
            </dt>
            <dd className="select-all break-all font-mono font-medium">
              {credentials?.temporaryPassword}
            </dd>
          </div>
        </dl>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Done
          </Button>
          <Button type="button" variant="accent" onClick={() => void copy()}>
            <Copy /> Copy sign-in details
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
