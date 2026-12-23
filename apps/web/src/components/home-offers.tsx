import { ArrowRight } from "lucide-react";
import type { PartnerOffer } from "@nutrimom/shared";
import { Container } from "./ui/primitives";
import { buttonVariants } from "./ui/button";
import { OfferLogo } from "./offer-logo";
import { TrackedLink } from "./tracked-link";
import { cn } from "@/lib/utils";

/** The home page shows a few brands; the rest are one click away. */
const MAX_BRANDS = 4;

/**
 * Partner discounts on the home page, ending in "Explore All Offers".
 * Renders nothing while no offer is live, like the other admin-filled sections.
 */
export function HomeOffers({ offers }: { offers: readonly PartnerOffer[] }) {
  if (offers.length === 0) return null;

  return (
    <section aria-labelledby="offers-heading" className="bg-surface-2">
      <Container className="py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-widest text-accent-text">
              Discounts
            </p>
            <h2
              id="offers-heading"
              className="mt-2 font-display text-3xl font-semibold text-foreground sm:text-4xl"
            >
              Exclusive Offers for Moms
            </h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              Savings from baby and maternity brands, shared with our community.
            </p>
          </div>
          <TrackedLink
            event="offers_explore_click"
            eventProps={{ source: "home" }}
            href="/offers"
            className={cn(buttonVariants(), "gap-1.5")}
          >
            Explore All Offers <ArrowRight className="h-4 w-4" aria-hidden />
          </TrackedLink>
        </div>

        <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {offers.slice(0, MAX_BRANDS).map((offer) => (
            <li key={offer.id}>
              <TrackedLink
                event="offers_explore_click"
                eventProps={{ source: "home", brand: offer.brandName }}
                href={`/offers#${offer.id}`}
                className="flex h-full items-center gap-4 rounded-card border border-border bg-surface p-4 transition-[transform,border-color] duration-300 hover:-translate-y-0.5 hover:border-primary/45"
              >
                <OfferLogo offer={offer} className="h-14 w-14" />
                <span className="min-w-0">
                  <span className="block font-display text-lg font-semibold leading-tight text-foreground">
                    {offer.brandName}
                  </span>
                  <span className="mt-1 block text-sm font-semibold leading-snug text-accent-text">
                    {offer.benefit}
                  </span>
                </span>
              </TrackedLink>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
