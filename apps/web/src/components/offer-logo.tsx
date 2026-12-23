import Image from "next/image";
import type { PartnerOffer } from "@nutrimom/shared";
import { isOptimizableImage } from "@/lib/content-image";
import { cn } from "@/lib/utils";

/**
 * A partner brand's logo, or its initial until one is uploaded.
 *
 * The tile is white in both themes on purpose: brand logos are drawn for a
 * light background, and a dark surface would swallow a dark wordmark.
 */
export function OfferLogo({
  offer,
  className,
}: {
  offer: Pick<PartnerOffer, "brandName" | "logoUrl">;
  className?: string;
}) {
  const tile = cn(
    "relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl border border-border bg-white",
    className,
  );
  if (!offer.logoUrl) {
    return (
      <span
        aria-hidden
        className={cn(tile, "bg-sage/40 font-display text-2xl font-semibold text-sage-ink")}
      >
        {offer.brandName.trim().charAt(0).toUpperCase()}
      </span>
    );
  }
  return (
    <span className={tile}>
      <Image
        src={offer.logoUrl}
        alt={`${offer.brandName} logo`}
        fill
        unoptimized={!isOptimizableImage(offer.logoUrl)}
        sizes="64px"
        className="object-contain p-1.5"
      />
    </span>
  );
}
