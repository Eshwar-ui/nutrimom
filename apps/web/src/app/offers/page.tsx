import Image from "next/image";
import { ExternalLink, Gift, Info, Instagram, MessageCircle } from "lucide-react";
import { DEFAULT_OFFER_BUTTON_LABEL, type PartnerOffer } from "@nutrimom/shared";
import { Container } from "@/components/ui/primitives";
import { buttonVariants } from "@/components/ui/button";
import { TrackedExternalLink } from "@/components/tracked-link";
import { OfferCopyButton } from "@/components/offer-copy-button";
import { OfferLogo } from "@/components/offer-logo";
import { JsonLd } from "@/components/json-ld";
import { getPartnerOffers, getSiteContent } from "@/lib/content";
import { isOptimizableImage } from "@/lib/content-image";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/structured-data";
import { SOCIAL_LINKS, WHATSAPP_COMMUNITY_URL } from "@/lib/site-nav";
import { cn } from "@/lib/utils";

export const metadata = pageMetadata({
  title: "Exclusive Offers for Moms",
  description:
    "Verified discounts and coupon codes on baby, kids and maternity brands, shared with The Nurture Moms community. Copy a code and shop on the brand's own site.",
  path: "/offers",
});

// IST whatever the server's zone, so an offer valid until midnight in India
// never reads as a day early on a UTC render.
const fmtValidUntil = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

function OfferCard({ offer }: { offer: PartnerOffer }) {
  const buttonLabel = offer.buttonLabel || DEFAULT_OFFER_BUTTON_LABEL;
  return (
    // The id is where a brand tile on the home page lands.
    <article
      id={offer.id}
      className="flex h-full scroll-mt-28 flex-col rounded-card border border-border bg-surface p-5 card-shadow sm:p-6"
    >
      {offer.imageUrl && (
        <div className="relative mb-5 aspect-[4/3] overflow-hidden rounded-2xl bg-white">
          <Image
            src={offer.imageUrl}
            alt={`${offer.brandName} products`}
            fill
            unoptimized={!isOptimizableImage(offer.imageUrl)}
            sizes="(min-width: 1024px) 22rem, (min-width: 640px) 45vw, 90vw"
            className="object-cover"
          />
        </div>
      )}
      <div className="flex items-start gap-4">
        <OfferLogo offer={offer} />
        <div className="min-w-0 flex-1 pt-1">
          <h2 className="font-display text-xl font-semibold leading-tight text-foreground">
            {offer.brandName}
          </h2>
          {offer.isAffiliate && (
            <span className="mt-2 inline-flex rounded-full bg-beige px-2.5 py-0.5 text-[0.7rem] font-bold uppercase tracking-wide text-beige-ink">
              Affiliate link
            </span>
          )}
        </div>
      </div>

      <p className="mt-5 rounded-2xl bg-accent/15 px-4 py-3 font-display text-lg font-semibold leading-snug text-accent-text">
        {offer.benefit}
      </p>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{offer.description}</p>

      <div className="mt-auto pt-6">
        {offer.couponCode && (
          <div className="flex items-center gap-2 rounded-2xl border-2 border-dashed border-border-control bg-surface-2 py-2 pl-4 pr-2">
            <span className="min-w-0 flex-1">
              <span className="block text-[0.7rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                Coupon code
              </span>
              {/* Never cut short: a code she can't read in full can't be typed. */}
              <code className="block select-all font-mono text-sm font-bold text-foreground [overflow-wrap:anywhere] sm:text-base sm:tracking-wider">
                {offer.couponCode}
              </code>
            </span>
            <OfferCopyButton
              code={offer.couponCode}
              offerId={offer.id}
              brand={offer.brandName}
            />
          </div>
        )}
        <TrackedExternalLink
          event="offer_click"
          eventProps={{ offerId: offer.id, brand: offer.brandName, affiliate: offer.isAffiliate }}
          href={offer.url}
          target="_blank"
          rel={offer.isAffiliate ? "sponsored noopener noreferrer" : "noopener noreferrer"}
          aria-label={`${buttonLabel}: ${offer.brandName} (opens in a new tab)`}
          className={cn(buttonVariants(), "mt-3 w-full")}
        >
          {buttonLabel} <ExternalLink className="h-4 w-4" aria-hidden />
        </TrackedExternalLink>
        {offer.expiresAt && (
          <p className="mt-3 text-center text-xs text-muted-foreground">
            Valid until {fmtValidUntil(offer.expiresAt)}
          </p>
        )}
      </div>
    </article>
  );
}

/**
 * Discounts / Exclusive Offers (brief §11, REDESIGN-PLAN Phase 4).
 *
 * Every offer is edited at /admin/offers. Hidden and expired ones never reach
 * this page (getPartnerOffers), and the `offers` revalidation scope purges it
 * on every admin save.
 */
export default async function OffersPage() {
  const [offers, content] = await Promise.all([getPartnerOffers(), getSiteContent()]);
  const whatsappCommunity = content?.whatsappCommunityUrl || WHATSAPP_COMMUNITY_URL;
  const instagram = content?.instagramUrl || SOCIAL_LINKS.instagram;

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Discounts", path: "/offers" },
        ])}
      />
      <Container className="py-12 sm:py-16">
        <header className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent-text">
            Discounts
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.02em] text-foreground sm:text-5xl">
            Exclusive Offers for Moms
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            Discounts that brands have shared with The Nurture Moms community —
            for baby, kids and maternity things you were going to buy anyway.
            Copy the code, shop on the brand&apos;s own site, and the saving is yours.
          </p>
        </header>

        {offers.length > 0 ? (
          <>
            <aside
              aria-label="About these offers"
              className="mt-8 flex max-w-3xl gap-3 rounded-card border border-border bg-surface-2 p-5 sm:p-6"
            >
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
              <p className="text-sm leading-relaxed text-foreground">
                <strong className="font-semibold">About these offers.</strong>{" "}
                Some of these are affiliate links: we may earn a small commission if you
                buy, at no extra cost to you. Those are marked &ldquo;Affiliate link&rdquo;.
                Each brand sets its own terms and can change them, so check your total
                before you pay.
              </p>
            </aside>

            <div className="mt-section grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {offers.map((offer) => (
                <OfferCard key={offer.id} offer={offer} />
              ))}
            </div>
          </>
        ) : (
          <section className="mt-section rounded-panel border border-border bg-surface-2 px-6 py-12 text-center sm:px-10">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-sage/50 text-sage-ink">
              <Gift className="h-7 w-7" strokeWidth={1.7} aria-hidden />
            </span>
            <h2 className="mt-5 font-display text-2xl font-semibold text-foreground sm:text-3xl">
              New offers are on their way
            </h2>
            <p className="mx-auto mt-3 max-w-lg leading-relaxed text-muted-foreground">
              There&apos;s nothing running just now. We share new discounts with the
              community first — join us on WhatsApp or follow along on Instagram and
              you&apos;ll hear when the next one lands.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <a
                href={whatsappCommunity}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ size: "lg" })}
              >
                <MessageCircle className="h-4 w-4" aria-hidden /> Join the WhatsApp community
              </a>
              <a
                href={instagram}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                <Instagram className="h-4 w-4" aria-hidden /> Follow on Instagram
              </a>
            </div>
          </section>
        )}
      </Container>
    </>
  );
}
