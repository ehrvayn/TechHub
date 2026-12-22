import Link from "next/link";
import { RiShoppingCartLine, RiArrowRightLine } from "react-icons/ri";

type EmptyCartProps = {
  loading: boolean;
  setLoading: (loading: boolean) => void;
};

export default function EmptyCart({ loading, setLoading }: EmptyCartProps) {
  return (
    <div className="flex flex-col items-center px-4 py-20 text-center">
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-dashed border-zinc-400 text-zinc-500 dark:border-zinc-600 dark:text-zinc-400">
        <RiShoppingCartLine size={32} aria-hidden="true" />
      </div>

      <h2 className="font-mono border-b text-3xl uppercase tracking-widest text-zinc-900 dark:text-[#F2F0EB]">
        Nothing here yet
      </h2>

      <p className="mt-2 max-w-xs font-mono text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
        Your cart is empty. Find a part you like and add it to get started.
      </p>

      <Link
        href="/"
        className="group mt-8 flex h-11 items-center gap-2 rounded-[5px] bg-emerald-400 px-6 font-mono text-xs font-semibold uppercase tracking-wide text-zinc-950 transition-colors hover:bg-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
        onClick={() => setLoading(false)}
      >
        {!loading ? (
          <>
            <span>Returning. . .</span>
            <div className=" border-l-3 border-t-2 border-b p-3 border-zinc-900 rounded-full animate-spin" />
          </>
        ) : (
          <>
            <span>Start shopping</span>
            <RiArrowRightLine
              size={16}
              aria-hidden="true"
              className="transition-transform group-hover:translate-x-0.5"
            />
          </>
        )}
      </Link>
    </div>
  );
}
