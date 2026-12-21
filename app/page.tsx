import { Suspense } from "react";
import Navbar from "@/components/layout/Navbar";
import ProductFeed from "@/components/ProductFeed";
import { HeroBanner } from "@/components/HeroBanner";

export default function Home() {
  return (
    <>
      <div className="flex min-h-screen flex-col bg-zinc-100 dark:bg-zinc-950">
        
        <Navbar />

        <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-5 sm:px-8 sm:py-5">
          <HeroBanner />
          <Suspense
            fallback={
              <div className="py-16 text-center font-mono text-xs text-zinc-500">
                Loading products...
              </div>
            }
          >
            <ProductFeed />
          </Suspense>
        </main>

        <footer className="border-t bg-zinc-900/70 border-zinc-300/60 py-6 text-center font-mono text-xs text-zinc-500 dark:border-zinc-700/60 dark:text-zinc-500">
          © {new Date().getFullYear()} TechHub. All rights reserved.
        </footer>
      </div>
    </>
  );
}
