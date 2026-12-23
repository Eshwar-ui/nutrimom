-- Optional product photo and button text for partner offers.
ALTER TABLE "PartnerOffer" ADD COLUMN "imageUrl" TEXT;
ALTER TABLE "PartnerOffer" ADD COLUMN "buttonLabel" TEXT;

-- The four brands from the client's brief. From here on they are ordinary
-- rows, edited at /admin/offers. Soul Slings names no percentage because the
-- client asked for the discount to be confirmed first. A brand the admin has
-- already added by hand is left alone.
INSERT INTO "PartnerOffer" (
  "id", "brandName", "description", "benefit", "couponCode", "url",
  "buttonLabel", "isAffiliate", "sortOrder", "updatedAt"
)
SELECT v.*, now()
FROM (VALUES
  ('offer-superbottoms', 'SuperBottoms',
   'Reusable cloth diapers and everyday baby essentials. Subject to the brand''s offer validity and terms.',
   '20% off orders above ₹499', 'SBPNSUDHA20',
   'https://superbottoms.com/?ref=SBPNSUDHA20', NULL::TEXT, true, 10),
  ('offer-soul-slings', 'Soul Slings',
   'Baby carriers and slings. Enter the code at checkout to see your discount before you pay.',
   'Discount code for our community', 'nurturemom15',
   'https://soulslings.com/', NULL, false, 20),
  ('offer-house-of-zelena', 'House of Zelena',
   'Maternity and nursing wear. Subject to the brand''s terms.',
   'Flat ₹200 off', 'HOZCOMMUNITY200',
   'https://houseofzelena.com/?ref=SUDHA&utm_source=affiliate', NULL, true, 30),
  ('offer-amazon-store', 'Amazon Store',
   'The Nurture Moms'' own list of products for mothers and little ones, on Amazon.',
   'Our picks, all in one place', NULL,
   'https://www.amazon.in/shop/thenurturemoms/list/VG0GSF9W107V?ref_=aipsflist',
   'Shop on Amazon', true, 40)
) AS v("id", "brandName", "description", "benefit", "couponCode", "url",
       "buttonLabel", "isAffiliate", "sortOrder")
WHERE NOT EXISTS (
  SELECT 1 FROM "PartnerOffer" p WHERE lower(p."brandName") = lower(v."brandName")
);
