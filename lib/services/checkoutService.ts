import type { PoolClient } from "pg";
import pool from "@/lib/database/db";
import OrdersQuery from "@/lib/models/ordersQuery";
import CartQuery from "@/lib/models/cartQuery";
import NotificationQuery from "@/lib/models/notificationQuery";
import { notificationEmitter } from "@/lib/events/notificationEvents";
import {
  createCheckoutSession,
  isOnlinePaymentMethod,
} from "@/lib/services/paymongoService";

const ALLOWED_PAYMENT_METHODS = new Set(["cod", "gcash", "card"]);

type CheckoutInput = {
  userId: number;
  cartItemIds: number[];
  shippingName: string;
  shippingAddress: string;
  shippingCity: string;
  shippingPhone: string;
  paymentMethod: string;
  origin: string;
};

const hasText = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

export const checkout = async (input: CheckoutInput) => {
  if (!ALLOWED_PAYMENT_METHODS.has(input.paymentMethod)) {
    return { success: false, message: "Invalid payment method." };
  }

  if (
    !hasText(input.shippingName) ||
    !hasText(input.shippingAddress) ||
    !hasText(input.shippingCity) ||
    !hasText(input.shippingPhone)
  ) {
    return { success: false, message: "Please complete all shipping details." };
  }

  const cartItemIds = Array.isArray(input.cartItemIds)
    ? input.cartItemIds.map(Number).filter(Number.isFinite)
    : [];

  if (cartItemIds.length === 0) {
    return { success: false, message: "No valid items selected." };
  }

  let client: PoolClient | undefined;

  try {
    client = await pool.connect();
    await client.query("BEGIN");

    const { query: cartSql, values: cartValues } = CartQuery.getCartByUser(
      input.userId,
    );
    const cartResult = await client.query(cartSql, cartValues);

    const selectedItems = cartResult.rows.filter((row) =>
      cartItemIds.includes(row.id),
    );

    if (selectedItems.length === 0) {
      await client.query("ROLLBACK");
      return { success: false, message: "No valid items selected." };
    }

    const total = selectedItems.reduce(
      (sum, item) => sum + Number(item.price) * item.quantity,
      0,
    );

    const { query: orderSql, values: orderValues } = OrdersQuery.createOrder(
      input.userId,
      total,
      input.shippingName,
      input.shippingAddress,
      input.shippingCity,
      input.shippingPhone,
      input.paymentMethod,
    );
    const orderResult = await client.query(orderSql, orderValues);
    const order = orderResult.rows[0];

    for (const item of selectedItems) {
      const { query: itemSql, values: itemValues } =
        OrdersQuery.createOrderItem(
          order.id,
          item.product_id,
          item.name,
          item.price,
          item.quantity,
        );
      await client.query(itemSql, itemValues);

      const { query: incSql, values: incValues } =
        OrdersQuery.incrementTotalSold(item.product_id, item.quantity);
      await client.query(incSql, incValues);

      const { query: delSql, values: delValues } = CartQuery.deleteItem(
        item.id,
      );
      await client.query(delSql, delValues);
    }

    let checkoutUrl: string | undefined;

    if (isOnlinePaymentMethod(input.paymentMethod)) {
      const itemIds = selectedItems.map((item) => item.id).join(",");
      const session = await createCheckoutSession({
        orderId: order.id,
        paymentMethod: input.paymentMethod,
        items: selectedItems.map((item) => ({
          name: item.name,
          price: Number(item.price),
          quantity: item.quantity,
        })),
        successUrl: `${input.origin}/orders/${order.id}?payment=success`,
        cancelUrl: `${input.origin}/checkout?items=${itemIds}&payment=cancelled`,
      });

      if (!session.success) {
        await client.query("ROLLBACK");
        return { success: false, message: session.message };
      }

      checkoutUrl = session.checkoutUrl;
    }

    const { query: notifSql, values: notifValues } = NotificationQuery.create(
      input.userId,
      "ORDER_STATUS",
      "Order Placed",
      `Your order #${order.id} has been placed successfully!`,
      `/orders/${order.id}`,
    );
    await client.query(notifSql, notifValues);

    await client.query("COMMIT");

    notificationEmitter.emit("notification", {
      userId: input.userId,
    });

    return {
      success: true,
      message: "Order placed!",
      order,
      ...(checkoutUrl ? { checkoutUrl } : {}),
    };
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // Ignore rollback errors; connection will be released below.
      }
    }
    console.error("Checkout failed:", error);
    return { success: false, message: "Something went wrong!" };
  } finally {
    client?.release();
  }
};
