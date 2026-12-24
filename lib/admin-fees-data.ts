/* PLACEHOLDER DATA. Replace with the platform_settings row and real totals from orders once they exist. */

export const FEES_STATS = {
  gross: 124_560_000,
  commissions: 1_245_600,
  avgRate: 1,
  netOrganizer: 123_314_400,
};

export type CommissionType = "percentage" | "fixed";

export type FeesSettings = {
  commissionType: CommissionType;
  /** Percent, as typed (for example "1.0"). */
  rate: string;
  /** Naira per ticket, digits only. */
  fixedAmount: string;
  listingFee: boolean;
  featuredFee: boolean;
  instantPayoutFee: boolean;
  refundFee: boolean;
  verifiedRate: string;
  largeEventRate: string;
};

export const SAVED_FEES: FeesSettings = {
  commissionType: "percentage",
  rate: "1.0",
  fixedAmount: "150",
  listingFee: false,
  featuredFee: true,
  instantPayoutFee: true,
  refundFee: true,
  verifiedRate: "1.0",
  largeEventRate: "1.0",
};

/** "Large events" means sales above this amount (Naira). */
export const LARGE_EVENT_THRESHOLD = 5_000_000;

/** The example event in the preview: 200 tickets at ₦5,000. */
export const PREVIEW_EVENT = { tickets: 200, ticketPrice: 5_000 };
