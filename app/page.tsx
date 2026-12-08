import Link from "next/link";
import { MarketingNav } from "@/components/marketing-nav";
import { BackgroundDots } from "@/components/background-dots";
import { PRODUCTS, type ProductSlug } from "@/lib/stripe";
import { LegalFooter } from "@/components/legal-page";

const ICONS: Record<string, string> = {
  crm: "M16 11a4 4 0 1 0-8 0 4 4 0 0 0 8 0Zm-11 9a7 7 0 0 1 14 0",
  voice: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z",
  booking: "M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z",
  dealpro: "M4 20V10m6 10V4m6 16v-7m4 7H2",
  website: "M3 5h18v14H3zM3 9h18M7 7h.01M10 7h.01",
};

function Icon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

const SERVICE_ORDER: ProductSlug[] = ["crm", "booking", "voice", "dealpro"];

const FAQ = [
  ["Do I need to sign a contract?", "No. Every service is a monthly subscription you can cancel at any time from your billing page."],
  ["Can you build my website?", "Yes. Qp Digital builds and maintains websites for businesses. Once it's live, you can update your details, hours, prices, products and photos yourself from your Qp Digital login, with no developer needed."],
  ["How do I log in to manage my website?", "We give you a personal access code. Enter it on the access page, create your own password, and you're in. You can reset your password from your dashboard whenever you need to."],
  ["Is my customers' data safe?", "Your data is stored securely, kept separate from other businesses, and never sold. Payments are handled by Stripe, so we never see your card details."],
  ["Can I use more than one service?", "Yes. One account covers everything. Subscribe only to the services you need and add more whenever you like."],
];

export default function HomePage() {
  return (
    <>
      <MarketingNav />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-ink-border">
          <BackgroundDots />
          <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-6 py-20 lg:grid-cols-2 lg:py-28">
            <div>
              <span className="badge-gold">Websites, CRM and booking, in one place</span>
              <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-cream sm:text-5xl lg:text-[3.4rem]">
                Run your business online, <span className="text-gold-300">without the hassle.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-cream-dim">
                We build your website and give you simple tools to manage customers, bookings and
                your online shop, all from one login.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <Link href="/signup" className="btn-primary px-7 py-3.5 text-base">Get started free</Link>
                <Link href="/pricing" className="btn-secondary px-7 py-3.5 text-base">See pricing</Link>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-cream-dim">
                <li>✓ No contract</li>
                <li>✓ Cancel anytime</li>
                <li>✓ Secure payments via Stripe</li>
              </ul>
            </div>

            {/* Product preview */}
            <div className="relative" aria-hidden="true">
              <div className="card overflow-hidden">
                <div className="flex items-center gap-2 border-b border-ink-border bg-ink-soft px-4 py-3">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/70" />
                  <span className="ml-3 rounded-md bg-white px-3 py-1 text-xs text-cream-dim">qp-digital.co.uk/dashboard</span>
                </div>
                <div className="grid gap-4 p-5 sm:grid-cols-3">
                  {[["New enquiries", "12"], ["Bookings this week", "8"], ["Orders to collect", "5"]].map(([l, v]) => (
                    <div key={l} className="rounded-xl border border-ink-border bg-ink p-4">
                      <p className="text-xs text-cream-dim">{l}</p>
                      <p className="mt-1 font-display text-2xl font-bold text-cream">{v}</p>
                    </div>
                  ))}
                </div>
                <div className="space-y-3 px-5 pb-5">
                  {[["Cracked screen repair", "Today 14:30", "Confirmed"], ["Website enquiry", "Today 11:05", "New"], ["Order MX-4F2A", "Yesterday", "Ready"]].map(([t, w, s]) => (
                    <div key={t} className="flex items-center justify-between rounded-xl border border-ink-border bg-white px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-cream">{t}</p>
                        <p className="text-xs text-cream-dim">{w}</p>
                      </div>
                      <span className="badge-gold">{s}</span>
                    </div>
                  ))}
                </div>
              </div>
              <p className="mt-3 text-center text-xs text-cream-dim">Illustrative example of the dashboard</p>
            </div>
          </div>
        </section>

        {/* Services */}
        <section id="services" className="scroll-mt-20 py-24">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="font-display text-3xl font-bold tracking-tight text-cream sm:text-4xl">Everything you need, nothing you don&apos;t</h2>
              <p className="mt-4 text-lg text-cream-dim">Subscribe to the services your business needs and add more as you grow.</p>
            </div>
            <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {SERVICE_ORDER.map((slug) => (
                <div key={slug} className="card flex flex-col p-7 transition-shadow hover:shadow-lg">
                  <span className="grid h-12 w-12 place-items-center rounded-xl bg-gold-500/10 text-gold-300"><Icon name={slug} /></span>
                  <h3 className="mt-5 font-display text-lg font-bold text-cream">{PRODUCTS[slug].name}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-cream-dim">{PRODUCTS[slug].description}</p>
                  <p className="mt-5 text-sm font-semibold text-gold-300">{PRODUCTS[slug].priceLabel}</p>
                </div>
              ))}
              <div className="card flex flex-col p-7 transition-shadow hover:shadow-lg">
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-gold-500/10 text-gold-300"><Icon name="website" /></span>
                <h3 className="mt-5 font-display text-lg font-bold text-cream">Website control</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-cream-dim">
                  Update your hours, prices, products, photos and announcements yourself, and see orders and enquiries as they arrive.
                </p>
                <p className="mt-5 text-sm font-semibold text-gold-300">Included with your Qp Digital website</p>
              </div>
              <div className="card flex flex-col border-dashed p-7 opacity-70">
                <span className="badge-neutral self-start">Coming soon</span>
                <h3 className="mt-5 font-display text-lg font-bold text-cream">Invoicing</h3>
                <p className="mt-2 text-sm leading-relaxed text-cream-dim">Send invoices and track payments from your CRM contacts.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Website feature */}
        <section id="website" className="scroll-mt-20 border-y border-ink-border bg-ink-soft py-24">
          <div className="mx-auto grid max-w-6xl items-center gap-14 px-6 lg:grid-cols-2">
            <div>
              <span className="badge-gold">For Qp Digital website clients</span>
              <h2 className="mt-5 font-display text-3xl font-bold tracking-tight text-cream sm:text-4xl">Your website, in your hands</h2>
              <p className="mt-4 text-lg leading-relaxed text-cream-dim">
                We build it, host it and keep it running. You change what you need, whenever you need to, from any device.
              </p>
              <ul className="mt-8 space-y-4">
                {[
                  ["Update details instantly", "Opening hours, phone numbers, announcements and prices go live the moment you save."],
                  ["Manage your products", "Add items, change prices, mark things out of stock and upload photos."],
                  ["See every enquiry", "Bookings, orders and messages from your site land in one inbox."],
                  ["Sign in with your code", "Use the access code we give you, then choose your own password."],
                ].map(([t, d]) => (
                  <li key={t} className="flex gap-4">
                    <span className="mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gold-300 text-xs text-white">✓</span>
                    <span><b className="text-cream">{t}.</b> <span className="text-cream-dim">{d}</span></span>
                  </li>
                ))}
              </ul>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link href="/access" className="btn-primary px-6 py-3">Sign in with an access code</Link>
                <Link href="/signup" className="btn-secondary px-6 py-3">Ask about a website</Link>
              </div>
            </div>
            <div className="card p-6">
              <p className="text-sm font-semibold text-cream">Opening hours</p>
              <div className="mt-4 space-y-2.5">
                {["Monday", "Tuesday", "Wednesday", "Thursday"].map((d) => (
                  <div key={d} className="flex items-center justify-between rounded-lg border border-ink-border bg-ink px-4 py-2.5 text-sm">
                    <span className="text-cream-dim">{d}</span><span className="font-medium text-cream">9:00 – 18:00</span>
                  </div>
                ))}
              </div>
              <div className="mt-5 flex items-center justify-between rounded-xl bg-gold-500/10 px-4 py-3 text-sm">
                <span className="text-cream">Announcement banner</span><span className="badge-success">Live</span>
              </div>
              <p className="mt-4 text-center text-xs text-cream-dim">Illustrative example</p>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-20 py-24">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="font-display text-3xl font-bold tracking-tight text-cream sm:text-4xl">Up and running in three steps</h2>
            </div>
            <div className="mt-14 grid gap-6 md:grid-cols-3">
              {[
                ["1", "Create your account", "Sign up free, or use the access code we gave you. It takes a minute."],
                ["2", "Choose your services", "Subscribe to what you need. Cancel or change plan whenever you like."],
                ["3", "Start running your business", "Manage customers, bookings, orders and your website from one dashboard."],
              ].map(([n, t, d]) => (
                <div key={n} className="card p-8">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-gold-300 font-display text-lg font-bold text-white">{n}</span>
                  <h3 className="mt-5 font-display text-lg font-bold text-cream">{t}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-cream-dim">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 border-t border-ink-border bg-ink-soft py-24">
          <div className="mx-auto max-w-3xl px-6">
            <h2 className="text-center font-display text-3xl font-bold tracking-tight text-cream sm:text-4xl">Questions, answered</h2>
            <div className="mt-12 space-y-3">
              {FAQ.map(([q, a]) => (
                <details key={q} className="group card px-6 py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-cream">
                    {q}
                    <span className="text-gold-300 transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-cream-dim">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-24">
          <div className="mx-auto max-w-4xl px-6">
            <div className="rounded-3xl bg-gold-300 px-8 py-16 text-center shadow-xl">
              <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">Ready to get started?</h2>
              <p className="mx-auto mt-4 max-w-xl text-lg text-white/85">Create your free account today. Pay only for the services you use.</p>
              <div className="mt-9 flex flex-wrap justify-center gap-3">
                <Link href="/signup" className="btn bg-white px-7 py-3.5 text-base text-gold-700 hover:bg-ink">Get started free</Link>
                <Link href="/pricing" className="btn border border-white/60 px-7 py-3.5 text-base text-white hover:bg-white/10">See pricing</Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <LegalFooter />
    </>
  );
}
