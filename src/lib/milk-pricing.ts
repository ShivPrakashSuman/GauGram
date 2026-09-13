// The one place milk is priced. The entry form previews with it and the API
// saves with it, so what the admin sees before saving is what gets stored —
// they used to disagree: the preview charged qty × fat × rate while the route
// saved qty × rate, and a fixed-price entry saved ₹0 because the route only
// ever looked at `ratePerLiter` and the form sends `fixedPricePerLiter`.
const FAT_RATE_TIERS = [
  { minFat: 0, maxFat: 3.5, baseRate: 2 },
  { minFat: 3.5, maxFat: 4.5, baseRate: 2.5 },
  { minFat: 4.5, maxFat: 5.5, baseRate: 3 },
  { minFat: 5.5, maxFat: 6.5, baseRate: 3.5 },
  { minFat: 6.5, maxFat: 100, baseRate: 4 },
];

export function getDefaultPerFatRate(fatPercentage: number): number {
  const fat = Number(fatPercentage) || 0;
  const tier =
    FAT_RATE_TIERS.find((t) => fat >= t.minFat && fat < t.maxFat) ||
    FAT_RATE_TIERS[FAT_RATE_TIERS.length - 1];
  return tier.baseRate;
}

export interface MilkEntryInput {
  pricingType?: "fat_snf" | "fixed" | string;
  quantity?: number | string;
  fatPercentage?: number | string;
  snf?: number | string;
  ratePerLiter?: number | string;
  fixedPricePerLiter?: number | string;
}

/**
 * Turns whatever the entry form posted into the fields a collection stores.
 *
 * A fixed-price entry carries no FAT or SNF — those columns simply do not apply
 * to it — and its `ratePerLiter` is the price per litre. A FAT/SNF entry's
 * `ratePerLiter` is the rate per FAT point, which is why the two types can never
 * share one amount formula.
 */
export function priceCollection(input: MilkEntryInput) {
  const pricingType = input.pricingType === "fixed" ? "fixed" : "fat_snf";
  const quantity = Number(input.quantity) || 0;
  const fatPercentage = pricingType === "fixed" ? 0 : Number(input.fatPercentage) || 0;
  const snf = pricingType === "fixed" ? undefined : Number(input.snf) || undefined;

  const priced = calculateMilkPreview({
    pricingType,
    quantity,
    fatPercentage,
    snf,
    ratePerLiter: Number(input.ratePerLiter) || undefined,
    fixedPricePerLiter: Number(input.fixedPricePerLiter) || undefined,
  });

  return {
    pricingType,
    quantity,
    fatPercentage,
    snf,
    ratePerLiter: priced.ratePerLiter,
    snfBonus: priced.snfBonus,
    totalAmount: priced.totalAmount,
  };
}

export function calculateMilkPreview(params: {
  pricingType: "fat_snf" | "fixed";
  quantity: number;
  fatPercentage: number;
  snf?: number;
  ratePerLiter?: number;
  fixedPricePerLiter?: number;
}) {
  const qty = Number(params.quantity) || 0;
  const fat = Number(params.fatPercentage) || 0;

  if (params.pricingType === "fixed") {
    const rate = Number(params.fixedPricePerLiter) || Number(params.ratePerLiter) || 0;
    return {
      ratePerLiter: rate,
      snfBonus: 0,
      totalAmount: Number((qty * rate).toFixed(2)),
      formula: `${qty} L × ₹${rate}/L`,
    };
  }

  // Match the backend: an explicit positive rate wins, otherwise fall back to the
  // fat-tiered default (NOT a flat 3, which used to make the preview disagree with
  // the saved amount whenever the per-FAT rate field was left blank).
  const perFatRate =
    params.ratePerLiter && Number(params.ratePerLiter) > 0
      ? Number(params.ratePerLiter)
      : getDefaultPerFatRate(fat);
  const snf = Number(params.snf) || 0;
  const snfBonus = snf > 8.5 ? (snf - 8.5) * 0.5 * qty : 0;
  const base = qty * fat * perFatRate;
  const totalAmount = Number((base + snfBonus).toFixed(2));

  return {
    ratePerLiter: perFatRate,
    snfBonus: Number(snfBonus.toFixed(2)),
    totalAmount,
    formula: `${qty} × ${fat}% × ₹${perFatRate}${snfBonus > 0 ? ` + SNF ₹${snfBonus.toFixed(2)}` : ""}`,
  };
}
