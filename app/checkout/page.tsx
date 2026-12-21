import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import CheckoutClient from "@/components/CheckoutClient";

export default function CheckoutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-zinc-100 dark:bg-zinc-950">
      <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-5 sm:px-8 sm:py-10">
        <div className="mb-6 flex items-center gap-2">
          <Link
            href="/"
            aria-label="Back to home"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[5px] text-zinc-900 hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-emerald-400 dark:text-[#F2F0EB] dark:hover:bg-zinc-800"
          >
            <ArrowLeft size={20} />
          </Link>

          <h1 className="font-mono text-2xl uppercase tracking-widest text-zinc-900 dark:text-[#F2F0EB]">
            Checkout
          </h1>
        </div>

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