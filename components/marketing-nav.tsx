import Link from "next/link";
import { LogoWordmark } from "@/components/logo-wordmark";

export function MarketingNav() {
  return (
    <header className="sticky top-0 z-30 border-b border-ink-border bg-ink/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-6 py-3.5">
        <Link href="/" aria-label="Qp Digital home">
          <LogoWordmark />
        </Link>
        <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
          <Link href="/#services" className="nav-link">Services</Link>
          <Link href="/#website" className="nav-link">Your website</Link>
          <Link href="/#how" className="nav-link">How it works</Link>
          <Link href="/pricing" className="nav-link">Pricing</Link>
          <Link href="/#faq" className="nav-link">FAQ</Link>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/access" className="nav-link hidden px-3 sm:inline">Have an access code?</Link>
          <Link href="/login" className="btn-secondary">Log in</Link>
          <Link href="/signup" className="btn-primary hidden sm:inline-flex">Get started</Link>
        </div>
      </div>
    </header>
  );
}
