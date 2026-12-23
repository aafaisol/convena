/* PLACEHOLDER DATA. Replace with the platform_settings row, the payment_gateways table and real totals from orders once they exist. */

export const PAYMENT_STATS = {
  transactions: 52_480,
  sales: 124_560_000,
  fees: 9_342_000,
  refunds: 1_240_000,
};

export type Gateway = { id: string; name: string; description: string; active: boolean; isDefault: boolean };

/** Gateways Convena could connect. Their descriptions are shown once one is added. */
export const GATEWAY_CATALOG: { name: string; description: string }[] = [
  { name: "Paystack", description: "Accept card, bank transfer and USSD payments." },
  { name: "Flutterwave", description: "Accept local and international payments." },
  { name: "Monnify", description: "Bank transfers and virtual accounts." },
  { name: "Interswitch", description: "Accept cards and bank payments across Africa." },
  { name: "Stripe", description: "Accept international card payments." },
];

export const SAVED_GATEWAYS: Gateway[] = [
  { id: "paystack", name: "Paystack", description: GATEWAY_CATALOG[0].description, active: true, isDefault: true },
  { id: "flutterwave", name: "Flutterwave", description: GATEWAY_CATALOG[1].description, active: true, isDefault: false },
  { id: "monnify", name: "Monnify", description: GATEWAY_CATALOG[2].description, active: false, isDefault: false },
];

export const SESSION_TIMEOUTS = [
  { value: "15", label: "15 minutes" },
  { value: "30", label: "30 minutes" },
  { value: "45", label: "45 minutes" },
  { value: "60", label: "60 minutes" },
] as const;

export const REFUND_WINDOWS = [
  { value: "24h", label: "24 hours before event" },
  { value: "48h", label: "48 hours before event" },
  { value: "7d", label: "7 days before event" },
  { value: "14d", label: "14 days before event" },
  { value: "30d", label: "30 days before event" },
] as const;

export const REFUND_METHODS = [
  { value: "original", label: "Original payment method" },
  { value: "credit", label: "Convena credit" },
  { value: "manual", label: "Decided by an admin each time" },
] as const;

export type PaymentSettings = {
  gateways: Gateway[];
  acceptCards: boolean;
  acceptBankTransfers: boolean;
  acceptUssd: boolean;
  acceptInternational: boolean;
  currency: string;
  sessionTimeout: (typeof SESSION_TIMEOUTS)[number]["value"];
  /** Naira, digits only, as typed in the field. */
  minTicketPrice: string;
  maxTicketPrice: string;
  refundsEnabled: boolean;
  refundWindow: (typeof REFUND_WINDOWS)[number]["value"];
  refundMethod: (typeof REFUND_METHODS)[number]["value"];
};

export const SAVED_PAYMENT_SETTINGS: PaymentSettings = {
  gateways: SAVED_GATEWAYS,
  acceptCards: true,
  acceptBankTransfers: true,
  acceptUssd: true,
  acceptInternational: false,
  currency: "NGN",
  sessionTimeout: "30",
  minTicketPrice: "100",
  maxTicketPrice: "5000000",
  refundsEnabled: true,
  refundWindow: "7d",
  refundMethod: "original",
};
