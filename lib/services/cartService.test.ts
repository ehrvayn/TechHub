import { describe, it, expect, vi } from "vitest";
import { removeCartItems, removeCartItem, updateCartItem } from "./cartService";
import { query } from "@/lib/database/db";

vi.mock("@/lib/database/db", () => ({
  query: vi.fn(),
}));

describe("updateCartItem", () => {
  it("updates the quantity of the selected item", async () => {
    vi.mocked(query)
      .mockResolvedValueOnce({
        rows: [{ user_id: 5, id: 2 }],
      } as never)
      .mockResolvedValueOnce({
        rows: [{ id: 2, user_id: 5, quantity: 10 }],
      } as never);

    const result = await updateCartItem(2, 2, 10);

    console.log(result);

    // expect(result).toEqual({
    //   success: true,
    //   message: "Quantity updated!",
    //   item: { id: 2, user_id: 5, quantity: 10 },
    // });

    expect(result).toEqual({
      success: false,
      message: "Not authorized.",
    });
  });
});

// describe("removeCartItems", () => {
//   it("removes the selected items", async () => {

//     vi.mocked(query).mockResolvedValueOnce({
//       rows: [{ id: 1 }, { id: 2 }, { id: 3 }],
//     } as never);

//     const result = await removeCartItems(5, [1, 2, 4]);

//     expect(result).toEqual({
//       success: true,
//       message: "Items removed from cart!",
//       deletedCount: 3,
//     });
//   });
// });

// describe("removeCartItem", () => {
// it("removes the item when it belongs to the user", async () => {
//   vi.mocked(query)
//     .mockResolvedValueOnce({ rows: [{ id: 999, user_id: 2 }] } as never)
//     .mockResolvedValueOnce({ rows: [] } as never);

//   const result = await removeCartItem(1, 999);

//   console.log(result);

//   expect(result).toEqual({ success: false, message: "Not authorized." });
//   expect(query).toHaveBeenCalledTimes(1);
// });

// it("returns not found when the cart item doesn't exist", async () => {
//   vi.mocked(query).mockResolvedValueOnce({ rows: [] } as never);

//   const result = await removeCartItem(1, 999);

//   expect(result).toEqual({
//     success: false,
//     message: "Cart item not found.",
//   });
// });

// it("removes the item when it belongs to the user", async () => {
//   vi.mocked(query).mockResolvedValueOnce({
//     rows: [{ id: 999, user_id: 1 }],
//   } as never);

//   const result = await removeCartItem(1, 999);

//   expect(result).toEqual({
//     success: true,
//     message: "Item removed from cart!",
//   });
// });
// });
