"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import CartItemCard from "@/components/ui/cartItemCard";
import { useRouter } from "next/navigation";
import { useCartCount } from "@/context/CartCountContext";
import { useDarkMode } from "@/context/DarkModeContext";
import Link from "next/link";
import { RiArrowLeftLine } from "react-icons/ri";
import { FaShoppingCart } from "react-icons/fa";
import EmptyCart from "@/components/ui/EmptyCart";
import { usePathname } from "next/navigation";

type CartItem = {
  id: number;
  product_id: number;
  name: string;
  price: number;
  stock: number;
  quantity: number;
  image_url: string | null;
};

function CartClient() {
  const { isDarkMode } = useDarkMode();
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const router = useRouter();
  const { refreshCount } = useCartCount();
  const [isExit, setIsExit] = useState(loading);
  const pathname = usePathname();

  const fetchCart = async () => {
    const res = await fetch("/api/cart");
    const data = await res.json();
    setItems(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchCart();
  }, []);

  const toggleSelected = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const allSelected = items.length > 0 && selectedIds.size === items.length;

  const toggleSelectAll = () => {
    setSelectedIds(
      allSelected ? new Set() : new Set(items.map((item) => item.id)),
    );
  };

  const updateQuantity = async (id: number, quantity: number) => {
    if (quantity < 1) return;
    setUpdatingId(id);
    await fetch(`/api/cart/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity }),
    });
    await fetchCart();
    setUpdatingId(null);
    await refreshCount();
  };

  const removeItem = async (id: number) => {
    setUpdatingId(id);
    await fetch(`/api/cart/${id}`, { method: "DELETE" });
    await fetchCart();
    setUpdatingId(null);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    await refreshCount();
  };

  const deleteSelected = async () => {
    if (selectedIds.size === 0) return;
    await fetch("/api/cart", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cartItemIds: Array.from(selectedIds) }),
    });
    setSelectedIds(new Set());
    await fetchCart();
    await refreshCount();
  };

  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-[60vh] flex-col items-center justify-center gap-4"
      >
        <div className="h-12 w-12 border-4 border-t-transparent border-emerald-500 rounded-full animate-spin" />

        <p className="font-mono text-sm sm:text-base uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
          Loading My Purchases...
        </p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-1 py-16 text-center">
        <EmptyCart loading={isExit} setLoading={setIsExit} />
      </div>
    );
  }

  const goToCheckout = () => {
    if (selectedIds.size === 0) return;
    const itemsParam = Array.from(selectedIds).join(",");
    router.push(`/checkout?items=${itemsParam}`);
  };

  const selectedTotal = items
    .filter((item) => selectedIds.has(item.id))
    .reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div>
      <div className="mb-6 justify-between flex items-center gap-2">
        <div className="flex items-center sm:gap-2">
          <Link
            href="/"
            aria-label="Back to home"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[5px] text-zinc-900 hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-emerald-400 dark:text-[#F2F0EB] dark:hover:bg-zinc-800"
          >
            <RiArrowLeftLine size={20} />
          </Link>

          <h1 className="font-mono flex items-center gap-2 text-2xl uppercase tracking-widest text-zinc-900 dark:text-[#F2F0EB]">
            Cart
            <FaShoppingCart
              size={24}
              aria-hidden="true"
              className="shrink-0 text-zinc-900 dark:text-[#F2F0EB]"
            />
          </h1>
        </div>

        <h1
          aria-hidden="true"
          className="font-mono  text-2xl uppercase tracking-widest text-zinc-900 dark:text-[#F2F0EB]"
        >
          ITEMS{`(${items.length})`}
        </h1>
      </div>
      <div
        className={`mb-4 flex flex-wrap items-center justify-between gap-2 rounded-sm border px-3 py-3 sm:px-4 ${
          isDarkMode
            ? "border-zinc-800/80 bg-zinc-950/60"
            : "border-zinc-200 bg-zinc-50"
        }`}
      >
        <label className="flex items-center gap-2.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={toggleSelectAll}
            className="h-3.5 w-3.5 rounded-none accent-emerald-400 cursor-pointer"
          />
          <span
            className={`text-[11px] uppercase tracking-wider font-medium ${
              isDarkMode ? "text-zinc-400" : "text-zinc-600"
            }`}
          >
            Select All
          </span>
        </label>

        <div className="flex items-center gap-3">
          <span className="text-[11px] text-zinc-500">
            {selectedIds.size} selected
          </span>
          {selectedIds.size > 0 && (
            <button
              onClick={deleteSelected}
              className="rounded-sm border cursor-pointer border-red-900/50 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wide text-red-400 transition-colors hover:border-red-500/50 hover:bg-red-500/5"
            >
              Delete
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {items.map((item) => (
          <CartItemCard
            key={item.id}
            id={item.id}
            name={item.name}
            price={item.price}
            stock={item.stock}
            quantity={item.quantity}
            imageUrl={item.image_url}
            selected={selectedIds.has(item.id)}
            updating={updatingId === item.id}
            onToggleSelect={toggleSelected}
            onUpdateQuantity={updateQuantity}
            onRemove={removeItem}
          />
        ))}
      </div>

      <div
        className={`mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-4 ${
          isDarkMode ? "border-zinc-800" : "border-zinc-200"
        }`}
      >
        <div className="flex justify-center items-center gap-1">
          <span className="font-mono text-xs text-zinc-500">Total:</span>
          <span className="font-mono text-base font-bold text-emerald-400">
            ${selectedTotal.toFixed(2)}
          </span>
        </div>
        <button
          onClick={goToCheckout}
          disabled={selectedIds.size === 0}
          className={`rounded-sm bg-emerald-400 px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wide transition-colors hover:bg-emerald-300 disabled:cursor-not-allowed ${
            isDarkMode
              ? "text-zinc-950 disabled:bg-zinc-800 disabled:text-zinc-600"
              : "text-zinc-950 disabled:bg-zinc-200 disabled:text-zinc-400"
          }`}
        >
          Checkout
        </button>
      </div>
    </div>
  );
}

export default CartClient;
