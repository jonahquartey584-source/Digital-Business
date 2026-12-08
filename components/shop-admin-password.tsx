"use client";

import { useActionState } from "react";
import { resetShopAdminPassword, type AdminPasswordState } from "@/lib/website/actions";
import { SubmitButton } from "@/components/submit-button";

export function ShopAdminPassword({ siteId }: { siteId: string }) {
  const [state, action] = useActionState<AdminPasswordState, FormData>(
    resetShopAdminPassword.bind(null, siteId),
    { error: null }
  );

  return (
    <div className="card mb-6 p-5">
      <h2 className="font-display text-lg font-bold text-cream">Shop admin password</h2>
      <p className="mt-1 text-sm text-cream-dim">
        You create your own password the first time you open the admin. For security it&apos;s stored
        scrambled, so it can&apos;t be displayed. If you&apos;ve forgotten it, set a new one here.
      </p>
      {state.password ? (
        <div className="mt-4 rounded-lg border border-gold-600/40 bg-gold-500/10 p-3">
          <p className="font-mono text-xl tracking-wider text-gold-300 select-all">{state.password}</p>
          <p className="mt-1 text-xs text-cream-dim">
            Your new password. Copy it now, it won&apos;t be shown again. Anyone signed in on another device
            will be signed out.
          </p>
        </div>
      ) : (
        <form action={action} className="mt-4">
          {state.error && <p className="mb-3 text-sm text-red-600">{state.error}</p>}
          <SubmitButton pendingText="Resetting…" className="btn-secondary">
            Set a new admin password
          </SubmitButton>
        </form>
      )}
    </div>
  );
}
