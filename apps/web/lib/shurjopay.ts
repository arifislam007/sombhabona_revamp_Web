// shurjoPay v2 checkout (https://sandbox.shurjopayment.com in development).
//
// Flow: get_token -> secret-pay (returns checkout_url + shurjoPay's own sp_order_id) -> donor pays on
// shurjoPay -> browser returns to return_url / cancel_url with ?order_id=<sp_order_id> -> we call
// verification and trust ONLY that answer. There is no separate "execute" step: the money is taken on
// shurjoPay's page.
//
// shurjoPay reports most errors with HTTP 200 and an `sp_code`, so every response is checked by body.
// Codes observed against the sandbox (verification endpoint):
//   1000 Success · 1001 Failed · 1061 Cancelled by the donor · 1068 Initiated (not paid yet)
//   1011 Unknown order id · 1064 Unauthorized (bad or expired token)

const SANDBOX_URL = "https://sandbox.shurjopayment.com";
const SANDBOX_PREFIX = "NOK";
const REQUEST_TIMEOUT_MS = 15_000;

export const SP_CODE = {
  SUCCESS: "1000",
  FAILED: "1001",
  CANCELLED: "1061",
  INITIATED: "1068",
  UNAUTHORIZED: "1064",
} as const;

// Trim: a .env saved on Windows (CRLF) makes Docker keep a trailing "\r" in every value, which
// shurjoPay then rejects as "Invalid credentials". Credentials never legitimately end in whitespace.
const env = (name: string) => process.env[name]?.trim() || undefined;

function requireEnv(name: string): string {
  const value = env(name);
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

// Never let a missing variable silently route real payments to the sandbox.
function sandboxDefault(name: string, fallback: string): string {
  const value = env(name);
  if (value) return value;
  if (process.env.NODE_ENV === "production") throw new Error(`Missing required environment variable: ${name}`);
  return fallback;
}

const baseUrl = () => sandboxDefault("SHURJOPAY_BASE_URL", SANDBOX_URL).replace(/\/+$/, "");
const prefix = () => sandboxDefault("SHURJOPAY_PREFIX", SANDBOX_PREFIX);

async function spPost<T>(path: string, body: unknown, token?: string): Promise<T> {
  const res = await fetch(`${baseUrl()}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`shurjoPay request failed (${res.status}) for ${path}`);
  return (await res.json()) as T;
}

type TokenResponse = { token?: string; store_id?: number; expires_in?: number; sp_code?: string; message?: string };

// Tokens last 15 minutes; reuse one until shortly before it expires.
let cachedToken: { token: string; storeId: number; expiresAt: number } | null = null;

async function getToken(): Promise<{ token: string; storeId: number }> {
  if (cachedToken && cachedToken.expiresAt > Date.now()) return cachedToken;

  const data = await spPost<TokenResponse>("/api/get_token", {
    username: requireEnv("SHURJOPAY_USERNAME"),
    password: requireEnv("SHURJOPAY_PASSWORD"),
  });
  if (data.sp_code !== "200" || !data.token || data.store_id === undefined) {
    throw new Error(`shurjoPay token rejected: ${data.sp_code ?? "?"} ${data.message ?? ""}`.trim());
  }
  const ttlMs = Math.max((data.expires_in ?? 0) - 60, 0) * 1000;
  cachedToken = { token: data.token, storeId: data.store_id, expiresAt: Date.now() + ttlMs };
  return cachedToken;
}

type CreateResponse = { checkout_url?: string; sp_order_id?: string; transactionStatus?: string } & Record<string, unknown>;

export async function createShurjoPayment(params: {
  donationId: string;
  amount: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  clientIp: string;
  returnUrl: string;
  cancelUrl: string;
}): Promise<{ checkoutUrl: string; spOrderId: string }> {
  const { token, storeId } = await getToken();

  const data = await spPost<CreateResponse>(
    "/api/secret-pay",
    {
      prefix: prefix(),
      token,
      store_id: storeId,
      return_url: params.returnUrl,
      cancel_url: params.cancelUrl,
      amount: params.amount,
      order_id: params.donationId, // comes back as customer_order_id; checked on verification
      currency: "BDT",
      customer_name: params.customerName,
      customer_phone: params.customerPhone,
      customer_email: params.customerEmail || undefined,
      // Required by shurjoPay; the donation form does not ask donors for a postal address.
      customer_address: "Not provided",
      customer_city: "Not provided",
      client_ip: params.clientIp,
      value1: params.donationId,
    },
    token
  );

  if (!data.checkout_url || !data.sp_order_id) {
    // Validation failures come back as { field: "message" } with HTTP 200.
    throw new Error(`shurjoPay did not create a payment: ${JSON.stringify(data).slice(0, 300)}`);
  }
  return { checkoutUrl: data.checkout_url, spOrderId: data.sp_order_id };
}

export type VerificationResult = {
  order_id?: string;
  customer_order_id?: string;
  amount?: string;
  sp_code?: string;
  sp_message?: string;
  transaction_status?: string | null;
  bank_trx_id?: string | null;
  method?: string | null;
};

// Ask shurjoPay for the authoritative state of a payment. Throws only when shurjoPay could not
// be asked (network, auth); an unknown order comes back as a result with sp_code 1011.
export async function verifyShurjoPayment(spOrderId: string): Promise<VerificationResult> {
  const { token } = await getToken();
  const data = await spPost<VerificationResult[] | VerificationResult>("/api/verification", { order_id: spOrderId }, token);
  const result = Array.isArray(data) ? data[0] : data;
  if (!result) throw new Error("shurjoPay verification returned no result");
  if (result.sp_code === SP_CODE.UNAUTHORIZED) {
    cachedToken = null; // the next call fetches a fresh token
    throw new Error("shurjoPay verification unauthorized");
  }
  return result;
}
