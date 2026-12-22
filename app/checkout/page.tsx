import { Suspense } from "react";
import CheckoutClient from "@/components/CheckoutClient";
import CheckoutHeader from "@/components/CheckoutHeader";

export default function CheckoutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-zinc-100 dark:bg-zinc-950">
      <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-5 sm:px-8 sm:py-10">
        <CheckoutHeader />

        <Suspense
          fallback={
            <div className="py-16 text-center font-mono text-xs text-zinc-500">
              Loading checkout...
            </div>
          }
        >
          <CheckoutClient />
        </Suspense>
      </main>

      <footer className="border-t border-zinc-300/60 bg-zinc-900/70 py-6 text-center font-mono text-xs text-zinc-500 dark:border-zinc-700/60">
        © {new Date().getFullYear()} TechHub. All rights reserved.
      </footer>
    </div>
  );
}