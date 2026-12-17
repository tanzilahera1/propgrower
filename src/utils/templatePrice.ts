export const BDT_RATE = 120;

export const getDiscountedPrice = (
  regularPriceUSD: number,
  salePriceUSD?: number
): number => {
  if (salePriceUSD !== undefined && salePriceUSD !== null) return salePriceUSD;
  return Math.floor(regularPriceUSD * 0.4);
};

export const getBdPrice = (usdPrice: number, manualBDT?: number): number => {
  if (manualBDT !== undefined && manualBDT !== null) return manualBDT;
  return Math.floor(usdPrice * BDT_RATE);
};

export const formatPrice = (price: number, currency: "USD" | "BDT"): string => {
  const displayPrice = Math.floor(price);
  if (currency === "USD") {
    return `$${displayPrice.toLocaleString()}`;
  }
  return `Tk ${displayPrice.toLocaleString()}`;
};

export const getDiscountPercentage = (
  regularPriceUSD: number,
  salePrice: number
): number => {
  if (!regularPriceUSD || regularPriceUSD <= 0) return 0;
  return Math.floor(((regularPriceUSD - salePrice) / regularPriceUSD) * 100);
};
