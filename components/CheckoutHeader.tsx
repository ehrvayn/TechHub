"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

export default function CheckoutHeader() {
  const router = useRouter();
  const [returning, setReturning] = useState(false);

  const handleReturnHome = async () => {
    setReturning(true);
    await new Promise((resolve) => setTimeout(resolve, 600));
    router.push("/");
  };

  return (
    <>
      <div className="mb-6 flex items-center gap-2">
        <button
          onClick={handleReturnHome}
          aria-label="Back to home"
          className="flex h-11 w-11 cursor-pointer shrink-0 items-center justify-center rounded-[5px] text-zinc-900 hover:bg-zinc-200 focus-visible:outline-2 focus-visible:outline-emerald-400 dark:text-[#F2F0EB] dark:hover:bg-zinc-800"
        >
          <ArrowLeft size={20} />
        </button>

        <h1 className="font-mono text-2xl uppercase tracking-widest text-zinc-900 dark:text-[#F2F0EB]">
          Checkout
        </h1>
      </div>

      {returning && (
        <div className="mb-6 flex flex-col items-center justify-center gap-2">
          <div className="h-8 w-8 border-4 border-t-transparent border-emerald-500 rounded-full animate-spin" />
          <p className="font-mono text-xs uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            Returning home...
          </p>
        </div>
      )}
    </>
  );
}
