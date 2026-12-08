/**
 * Text wordmark used in the site nav/headers: "Qp" in bold gold serif,
 * "Digital" in a dark serif, matching qp-digital.co.uk.
 */
export function LogoWordmark({ className = "text-2xl" }: { className?: string }) {
  return (
    <span className={`whitespace-nowrap font-serif ${className}`}>
      <span className="font-bold text-gold-300">Qp</span>{" "}
      <span className="font-semibold text-cream">Digital</span>
    </span>
  );
}
