import { beforeEach, describe, expect, it, vi } from "vitest";
import pool from "@/lib/database/db";
import { createCheckoutSession } from "@/lib/services/paymongoService";
import { checkout } from "./checkoutService";
import { notificationEmitter } from "@/lib/events/notificationEvents";

vi.mock("@/lib/database/db", () => ({
  default: { connect: vi.fn() },
}));

vi.mock("@/lib/services/paymongoService", () => ({
  isOnlinePaymentMethod: (method: string) =>
    method === "gcash" || method === "card",
  createCheckoutSession: vi.fn(),
}));

const cartRows = [
  {
    id: 1,
    product_id: 10,
    name: "Mechanical Keyboard",
    price: "1998.00",
    quantity: 1,
    stock: 5,
    image_url: null,
  },
];

const baseInput = {
  userId: 7,
  cartItemIds: [1],
  shippingName: "Jane Doe",
  shippingAddress: "123 Main St",
  shippingCity: "Manila",
  shippingPhone: "09171234567",
  paymentMethod: "gcash",
  origin: "http://localhost:3000",
};

function createMockClient() {
  const client = {
    query: vi.fn(async (sql: string) => {
      if (sql === "BEGIN" || sql === "COMMIT" || sql === "ROLLBACK") {
        return { rows: [] };
      }
      if (sql.includes("FROM cart_items")) {
        return { rows: cartRows };
      }
      if (sql.includes("INSERT INTO orders")) {
        return {
          rows: [
            {
              id: 42,
              user_id: 7,
              total: 1998,
              payment_method: "gcash",
            },
          ],
        };
      }
      return { rows: [{}] };
    }),
    release: vi.fn(),
  };

  return client;
}

describe("checkout", () => {
  let client: ReturnType<typeof createMockClient>;

  beforeEach(() => {
    vi.clearAllMocks();
    client = createMockClient();
    vi.mocked(pool.connect).mockResolvedValue(client as never);
  });

  it("rolls back the order and keeps the cart when PayMongo rejects the session", async () => {
    vi.mocked(createCheckoutSession).mockResolvedValue({
      success: false,
      message: "API key is invalid.",
    });
    const emitSpy = vi.spyOn(notificationEmitter, "emit");

    const result = await checkout(baseInput);

    expect(result).toEqual({ success: false, message: "API key is invalid." });
    expect(client.query).toHaveBeenCalledWith("BEGIN");
    expect(client.query).toHaveBeenCalledWith("ROLLBACK");
    expect(client.query).not.toHaveBeenCalledWith("COMMIT");
    expect(
      client.query.mock.calls.some(([sql]) =>
        String(sql).includes("INSERT INTO notifications"),
      ),
    ).toBe(false);
    expect(emitSpy).not.toHaveBeenCalled();
    expect(client.release).toHaveBeenCalled();
  });

  it("commits the order and returns the checkout URL when PayMongo succeeds", async () => {
    vi.mocked(createCheckoutSession).mockResolvedValue({
      success: true,
      checkoutUrl: "https://checkout.paymongo.com/test-session",
    });

    const result = await checkout(baseInput);

    expect(result).toMatchObject({
      success: true,
      checkoutUrl: "https://checkout.paymongo.com/test-session",
      order: { id: 42 },
    });
    expect(createCheckoutSession).toHaveBeenCalledWith({
      orderId: 42,
      paymentMethod: "gcash",
      items: [{ name: "Mechanical Keyboard", price: 1998, quantity: 1 }],
      successUrl: "http://localhost:3000/orders/42?payment=success",
      cancelUrl:
        "http://localhost:3000/checkout?items=1&payment=cancelled",
    });
    expect(client.query).toHaveBeenCalledWith("COMMIT");
    expect(client.query).not.toHaveBeenCalledWith("ROLLBACK");
    expect(client.release).toHaveBeenCalled();
  });

  it("places a COD order without contacting PayMongo", async () => {
    const result = await checkout({ ...baseInput, paymentMethod: "cod" });

    expect(result).toMatchObject({ success: true, order: { id: 42 } });
    expect(result).not.toHaveProperty("checkoutUrl");
    expect(createCheckoutSession).not.toHaveBeenCalled();
    expect(client.query).toHaveBeenCalledWith("COMMIT");
  });

  it("rejects invalid payment methods without touching the database", async () => {
    const result = await checkout({
      ...baseInput,
      paymentMethod: "paypal",
    });

    expect(result).toEqual({
      success: false,
      message: "Invalid payment method.",
    });
    expect(pool.connect).not.toHaveBeenCalled();
  });

  it("rolls back and reports an error when the database fails mid-checkout", async () => {
    const originalQuery = client.query.getMockImplementation()!;
    client.query.mockImplementation(async (sql: string) => {
      if (sql.includes("INSERT INTO order_items")) {
        throw new Error("db write failed");
      }
      return originalQuery(sql);
    });

    const result = await checkout(baseInput);

    expect(result).toEqual({
      success: false,
      message: "Something went wrong!",
    });
    expect(client.query).toHaveBeenCalledWith("ROLLBACK");
    expect(client.query).not.toHaveBeenCalledWith("COMMIT");
    expect(client.release).toHaveBeenCalled();
  });
});
