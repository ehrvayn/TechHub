export type CheckoutSessionItem = {
  name: string;
  price: number;
  quantity: number;
};

type CreateCheckoutSessionInput = {
  orderId: number;
  items: CheckoutSessionItem[];
  paymentMethod: string;
  successUrl: string;
  cancelUrl: string;
};

export type CreateCheckoutSessionResult =
  | { success: true; checkoutUrl: string }
  | { success: false; message: string };

type PayMongoResponse = {
  data?: { attributes?: { checkout_url?: unknown } };
  errors?: Array<{ detail?: string }>;
};

const PAYMENT_METHOD_TYPES: Record<string, string[]> = {
  gcash: ["gcash", "paymaya"],
  card: ["card"],
};

export const isOnlinePaymentMethod = (paymentMethod: string): boolean =>
  Object.prototype.hasOwnProperty.call(PAYMENT_METHOD_TYPES, paymentMethod);

export const createCheckoutSession = async (
  input: CreateCheckoutSessionInput,
): Promise<CreateCheckoutSessionResult> => {
  const secretKey = process.env.PAYMONGO_SECRET_KEY?.trim();
  if (!secretKey) {
    return { success: false, message: "Payment gateway is not configured." };
  }

  const paymentMethodTypes = PAYMENT_METHOD_TYPES[input.paymentMethod];
  if (!paymentMethodTypes) {
    return {
      success: false,
      message: "Unsupported online payment method.",
    };
  }

  const lineItems = input.items.map((item) => ({
    currency: "PHP",
    amount: Math.round(item.price * 100),
    name: item.name,
    quantity: item.quantity,
  }));

  if (lineItems.length === 0) {
    return { success: false, message: "No items to pay for." };
  }

  const encodedKey = Buffer.from(`${secretKey}:`).toString("base64");

  try {
    const response = await fetch("https://api.paymongo.com/v1/checkout_sessions", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Basic ${encodedKey}`,
      },
      body: JSON.stringify({
        data: {
          attributes: {
            line_items: lineItems,
            payment_method_types: paymentMethodTypes,
            success_url: input.successUrl,
            cancel_url: input.cancelUrl,
            description: `TechHub Order #${input.orderId}`,
          },
        },
      }),
      signal: AbortSignal.timeout(15000),
    });

    let data: PayMongoResponse | null = null;
    try {
      data = (await response.json()) as PayMongoResponse;
    } catch {
      data = null;
    }

    if (!response.ok) {
      const detail = data?.errors?.[0]?.detail;
      return {
        success: false,
        message: "Failed to initialize payment gateway, Try other payment methods.",
      };
    }

    const checkoutUrl = data?.data?.attributes?.checkout_url;
    if (typeof checkoutUrl !== "string" || !checkoutUrl) {
      return {
        success: false,
        message: "Failed to initialize payment gateway.",
      };
    }

    return { success: true, checkoutUrl };
  } catch (error) {
    console.error("PayMongo checkout session error:", error);
    return {
      success: false,
      message:
        "Payment gateway is unavailable. Please try again or choose Cash on Delivery.",
    };
  }
};
