import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCheckoutSession } from "./paymongoService";

const baseInput = {
  orderId: 42,
  paymentMethod: "gcash",
  items: [{ name: "Mechanical Keyboard", price: 1998.5, quantity: 1 }],
  successUrl: "http://localhost:3000/orders/42?payment=success",
  cancelUrl: "http://localhost:3000/checkout?items=1&payment=cancelled",
};

describe("createCheckoutSession", () => {
  beforeEach(() => {
    vi.stubEnv("PAYMONGO_SECRET_KEY", "sk_test_123");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("creates a PayMongo checkout session with server-side line items", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: { attributes: { checkout_url: "https://checkout.paymongo.com/abc" } },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await createCheckoutSession(baseInput);

    expect(result).toEqual({
      success: true,
      checkoutUrl: "https://checkout.paymongo.com/abc",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.paymongo.com/v1/checkout_sessions");
    expect(options.headers.Authorization).toBe(
      `Basic ${Buffer.from("sk_test_123:").toString("base64")}`,
    );
    const body = JSON.parse(options.body);
    expect(body.data.attributes).toMatchObject({
      payment_method_types: ["gcash", "paymaya"],
      success_url: baseInput.successUrl,
      cancel_url: baseInput.cancelUrl,
      line_items: [
        {
          currency: "PHP",
          amount: 199850,
          name: "Mechanical Keyboard",
          quantity: 1,
        },
      ],
    });
  });

  it("returns the PayMongo error detail when the account is deactivated", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({
          errors: [{ detail: "API key is invalid." }],
        }),
      }),
    );

    const result = await createCheckoutSession(baseInput);

    expect(result).toEqual({
      success: false,
      message: "API key is invalid.",
    });
  });

  it("returns a friendly message when PayMongo cannot be reached", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("network down")),
    );

    const result = await createCheckoutSession(baseInput);

    expect(result).toEqual({
      success: false,
      message:
        "Payment gateway is unavailable. Please try again or choose Cash on Delivery.",
    });
    expect(consoleError).toHaveBeenCalled();
  });

  it("does not call PayMongo when the secret key is missing", async () => {
    vi.stubEnv("PAYMONGO_SECRET_KEY", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const result = await createCheckoutSession(baseInput);

    expect(result).toEqual({
      success: false,
      message: "Payment gateway is not configured.",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
