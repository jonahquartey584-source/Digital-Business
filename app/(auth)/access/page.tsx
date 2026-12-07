"use client";

import Link from "next/link";
import { useActionState } from "react";
import { redeemAccessCode } from "@/lib/website/actions";
import { SubmitButton } from "@/components/submit-button";

export default function AccessPage() {
  const [state, formAction] = useActionState(redeemAccessCode, { error: null });

  return (
    <>
      <h1 className="font-display text-xl font-bold text-cream">Manage your website</h1>
      <p className="mt-1 text-sm text-cream-dim">
        Enter the access code Qp Digital gave you.
      </p>

      <form action={formAction} className="mt-6 space-y-4">
        <div>
          <label className="label" htmlFor="code">Access code</label>
          <input
            className="input font-mono uppercase tracking-widest"
            id="code"
            name="code"
            placeholder="QP-XXXX-XXXX-XXXX"
            autoComplete="off"
            autoCapitalize="characters"
            required
          />
        </div>
        {state.error && (
          <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-400">{state.error}</p>
        )}
        <SubmitButton pendingText="Checking…">Open my website controls</SubmitButton>
      </form>

      <p className="mt-6 text-center text-sm text-cream-dim">
        Have an account instead?{" "}
        <Link href="/login" className="font-medium text-gold-300 hover:underline">
          Log in
        </Link>
      </p>
    </>
  );
}
