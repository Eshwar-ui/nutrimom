-- A seller can switch an approved listing off without deleting it.
-- On its own because Postgres can't use a new enum value in the transaction
-- that adds it.
ALTER TYPE "ListingStatus" ADD VALUE 'INACTIVE';
