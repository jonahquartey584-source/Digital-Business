import Link from "next/link";
import { MarketingNav } from "@/components/marketing-nav";
import { LogoWordmark } from "@/components/logo-wordmark";

/**
 * The business details every legal page needs. Placeholders in [brackets]
 * must be filled in before launch — see README "Legal pages".
 */
export const LEGAL = {
  business: "Qp Digital",
  entity: "[Legal entity name, e.g. Qp Digital Ltd]",
  companyNumber: "[Company number]",
  address: "[Registered address]",
  email: "[privacy@your-domain]",
  icoNumber: "[ICO registration number]",
  updated: "25 September 2026",
};

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <MarketingNav />
      <main className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="font-display text-3xl font-bold text-cream">{title}</h1>
        <p className="mt-2 text-sm text-cream-dim">Last updated {LEGAL.updated}</p>
        <div className="legal mt-10 space-y-4 text-sm leading-relaxed text-cream-dim [&_a]:text-gold-300 [&_a]:underline [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-cream [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-cream">
          {children}
        </div>
      </main>
      <LegalFooter />
    </>
  );
}

export function LegalFooter() {
  return (
    <footer className="border-t border-ink-border bg-ink-soft">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <Link href="/" aria-label="Qp Digital home">
            <LogoWordmark />
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-cream-dim">
            Websites, CRM, booking and more for growing businesses, built and kept running by one
            specialist team.
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold text-cream">Product</p>
          <ul className="mt-4 space-y-2.5 text-sm text-cream-dim">
            <li><Link href="/#services" className="hover:text-gold-300">Services</Link></li>
            <li><Link href="/pricing" className="hover:text-gold-300">Pricing</Link></li>
            <li><Link href="/#faq" className="hover:text-gold-300">FAQ</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-cream">Account</p>
          <ul className="mt-4 space-y-2.5 text-sm text-cream-dim">
            <li><Link href="/login" className="hover:text-gold-300">Log in</Link></li>
            <li><Link href="/signup" className="hover:text-gold-300">Create account</Link></li>
            <li><Link href="/access" className="hover:text-gold-300">Use an access code</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-ink-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-6 py-5 text-xs text-cream-dim">
          <span>© {new Date().getFullYear()} Qp Digital. All rights reserved.</span>
          <span className="flex gap-5">
            <Link href="/privacy" className="hover:text-gold-300">Privacy</Link>
            <Link href="/terms" className="hover:text-gold-300">Terms</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
