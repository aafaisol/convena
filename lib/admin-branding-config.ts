export const BRAND_FONTS = [
  { value: "plus-jakarta-sans", label: "Plus Jakarta Sans", stack: '"Plus Jakarta Sans", system-ui, sans-serif', installed: true },
  { value: "euclid-circular-a", label: "Euclid Circular A", stack: '"Euclid Circular A", system-ui, sans-serif', installed: false },
  { value: "inter", label: "Inter", stack: 'Inter, system-ui, sans-serif', installed: false },
  { value: "poppins", label: "Poppins", stack: 'Poppins, system-ui, sans-serif', installed: false },
  { value: "dm-sans", label: "DM Sans", stack: '"DM Sans", system-ui, sans-serif', installed: false },
] as const;
export type BrandFontValue = (typeof BRAND_FONTS)[number]["value"];

/** Contrast ratio (1 to 21) between two #RRGGBB colors, as defined by WCAG. */
export function contrastRatio(a: string, b: string): number {
  const lum = (hex: string) => {
    const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
