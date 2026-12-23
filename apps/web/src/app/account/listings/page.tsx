"use client";

import Image from "next/image";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCheck, CirclePause, Plus, Pencil, RotateCcw, Trash2 } from "lucide-react";
import {
  formatPaise,
  type OwnerListing,
  type SellerListingStatusInput,
} from "@nutrimom/shared";
import { ApiError, authedRequest } from "@/lib/api";
import { toast } from "@/lib/toast-store";
import { useRequireAuth } from "@/lib/use-auth";
import { Card } from "@/components/ui/primitives";
import { PageHeader } from "@/components/ui/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { ListingStatusBadge } from "@/components/listing-status-badge";
import { PageSkeleton, StatePanel } from "@/components/ui/states";

interface SellerStats {
  pending: number;
  approved: number;
  sold: number;
  rejected: number;
  inactive: number;
  totalRevenueInPaise: number;
}

type SellerStatus = SellerListingStatusInput["status"];

// Going back on sale needs an active plan, so she hears that before the tap.
const UNDO_NOTE = "You can put it back on sale while your membership is active.";

/** The status moves open to the seller, from where the listing is now. */
const STATUS_ACTIONS: Record<
  SellerStatus,
  { label: string; icon: typeof CheckCheck; done: string; confirm?: (title: string) => string }
> = {
  SOLD: {
    label: "Mark as sold",
    icon: CheckCheck,
    done: "Marked as sold. Buyers can no longer order it.",
    confirm: (title) =>
      `Mark "${title}" as sold? Buyers won't be able to order it. ${UNDO_NOTE}`,
  },
  INACTIVE: {
    label: "Deactivate",
    icon: CirclePause,
    done: "Deactivated. Buyers can't see it until you put it back on sale.",
    confirm: (title) =>
      `Deactivate "${title}"? Buyers won't see it. ${UNDO_NOTE}`,
  },
  APPROVED: {
    label: "Put back on sale",
    icon: RotateCcw,
    done: "Back on sale.",
  },
};

function statusActionsFor(listing: OwnerListing): SellerStatus[] {
  if (listing.status === "APPROVED") return ["SOLD", "INACTIVE"];
  if (listing.status === "INACTIVE") return ["APPROVED", "SOLD"];
  // Only her own "sold" can be undone, never a sale paid for here.
  if (listing.status === "SOLD" && listing.markedSoldBySeller) return ["APPROVED"];
  return [];
}

export default function MyListingsPage() {
  const { ready } = useRequireAuth();
  const qc = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["my-listings"],
    queryFn: () => authedRequest<OwnerListing[]>("/seller/listings"),
    enabled: ready,
  });

  const { data: stats } = useQuery({
    queryKey: ["seller-stats"],
    queryFn: () => authedRequest<SellerStats>("/seller/listings/stats"),
    enabled: ready,
  });

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["my-listings"] });
    void qc.invalidateQueries({ queryKey: ["seller-stats"] });
  };

  const remove = useMutation({
    mutationFn: (id: string) => authedRequest(`/seller/listings/${id}`, { method: "DELETE" }),
    onSuccess: refresh,
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Couldn't delete this listing."),
  });

  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: SellerStatus }) =>
      authedRequest<OwnerListing>(`/seller/listings/${id}/status`, {
        method: "PATCH",
        body: { status },
      }),
    onSuccess: (_, { status }) => toast.success(STATUS_ACTIONS[status].done),
    onError: (err) =>
      toast.error(err instanceof ApiError ? err.message : "Couldn't update this listing."),
    // On an error too: it usually means the listing changed under the page.
    onSettled: refresh,
  });

  if (!ready) return <PageSkeleton rows={4} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My listings"
        description="Everything you've put up for sale, and how it's doing."
        actions={<Link href="/sell" className={buttonVariants()}><Plus className="h-4 w-4" /> New listing</Link>}
      />

      {stats && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <StatTile label="Live" value={stats.approved} />
          <StatTile label="Sold" value={stats.sold} />
          <StatTile label="Pending review" value={stats.pending} />
          <StatTile label="Not approved" value={stats.rejected} />
          <StatTile label="Deactivated" value={stats.inactive} />
          <StatTile label="Revenue" value={formatPaise(stats.totalRevenueInPaise)} />
        </div>
      )}

      {isLoading ? (
        <PageSkeleton rows={4} />
      ) : isError ? (
        <StatePanel tone="error" title="Couldn't load your listings" description="Something went wrong reaching the marketplace. Check your connection and try again." action={<Button variant="outline" onClick={() => refetch()}>Try again</Button>} />
      ) : !data || data.length === 0 ? (
        <StatePanel title="No listings yet" description="List the baby gear your family has outgrown and it will appear here for review." action={<Link href="/sell" className={buttonVariants()}>Sell your first item</Link>} />
      ) : (
        <div className="space-y-3">
          {data.map((l) => (
            <Card key={l.id} className="flex flex-wrap items-center gap-4 p-4">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-muted">
                {l.images[0] && (
                  <Image
                    src={l.images[0]}
                    alt={l.title}
                    width={64}
                    height={64}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-foreground">{l.title}</p>
                <p className="text-sm text-muted-foreground">{formatPaise(l.sellingPriceInPaise)} · {l.city}</p>
                {/* On a phone the badge rides under the title: as its own column
                    beside two icon buttons it squeezed the title to four letters. */}
                <div className="mt-1.5 sm:hidden">
                  <ListingStatusBadge status={l.status} />
                </div>
                {l.status === "REJECTED" && l.rejectionReason && (
                  <p className="mt-1 text-sm text-danger">Not approved: {l.rejectionReason}</p>
                )}
              </div>
              <div className="hidden sm:block">
                <ListingStatusBadge status={l.status} />
              </div>
              <div className="flex shrink-0 gap-1">
                {l.status !== "SOLD" && (
                  <Link href={`/account/listings/${l.id}/edit`} aria-label={`Edit ${l.title}`} className={buttonVariants({ variant: "ghost", size: "icon" })}><Pencil className="h-4 w-4" /></Link>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete ${l.title}`}
                  onClick={() => {
                    if (window.confirm(`Delete "${l.title}"? This can't be undone.`)) remove.mutate(l.id);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              {statusActionsFor(l).length > 0 && (
                <div className="flex w-full flex-wrap gap-2 sm:pl-20">
                  {statusActionsFor(l).map((status) => {
                    const { label, icon: Icon, confirm } = STATUS_ACTIONS[status];
                    return (
                      <Button
                        key={status}
                        variant="outline"
                        size="sm"
                        aria-label={`${label}: ${l.title}`}
                        disabled={setStatus.isPending && setStatus.variables?.id === l.id}
                        onClick={() => {
                          if (!confirm || window.confirm(confirm(l.title))) {
                            setStatus.mutate({ id: l.id, status });
                          }
                        }}
                      >
                        <Icon className="h-4 w-4" aria-hidden /> {label}
                      </Button>
                    );
                  })}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: string | number }) {
  return (
    <Card className="p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-semibold text-foreground">{value}</p>
    </Card>
  );
}
