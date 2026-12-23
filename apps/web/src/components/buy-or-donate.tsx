import Link from "next/link";
import { cn } from "@/lib/utils";

const CHOICES = [
  { key: "buy", label: "Buy", href: "/listings" },
  { key: "donate", label: "Donate", href: "/preloved/donate" },
] as const;

/**
 * The brief's "Buy or donate" choice. Donated items are matched to families by
 * the team and never listed, so this moves between the shop and the donation
 * form rather than filtering the grid.
 */
export function BuyOrDonate({ current }: { current: (typeof CHOICES)[number]["key"] }) {
  return (
    <nav
      aria-label="Buy or donate"
      className="inline-flex rounded-full border border-border bg-surface p-1"
    >
      {CHOICES.map(({ key, label, href }) => (
        <Link
          key={key}
          href={href}
          aria-current={key === current ? "page" : undefined}
          className={cn(
            "inline-flex min-h-10 items-center rounded-full px-5 text-sm font-semibold transition-colors",
            key === current
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
