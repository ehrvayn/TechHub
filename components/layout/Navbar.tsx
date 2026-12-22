import { ArrowLeft } from "lucide-react";
import { auth0 } from "@/lib/auth/auth0";
import { syncUser } from "@/lib/services/userService";
import Link from "next/link";
import Logo from "../../public/img/Logo.png";
import ProfileMenu from "../ui/ProfileMenu";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import CartIconWithBadge from "@/components/ui/CartIconWithBadge";
import SearchBar from "@/components/ui/Searchbar";
import NotificationMenu from "@/components/ui/NotificationMenu";
import { LogIn } from "lucide-react";

type NavbarProps = {
  showBackButton?: boolean;
  activeCart?: boolean;
};

const floatingSurface =
  "sm:pointer-events-auto sm:flex sm:h-14 sm:items-center sm:gap-4 sm:rounded-xl sm:border sm:border-zinc-300 sm:bg-white sm:px-4 sm:shadow-lg sm:shadow-zinc-950/5 dark:sm:border-zinc-800 dark:sm:bg-zinc-900/60 dark:sm:shadow-black/40";

const Navbar = async ({
  showBackButton = false,
  activeCart = false,
}: NavbarProps) => {
  const session = await auth0.getSession();

  if (session) {
    await syncUser(session.user);
  }

  const currentUser = session ? await getCurrentUser() : null;

  const fullName = [currentUser?.first_name, currentUser?.last_name]
    .filter((part): part is string => Boolean(part && part.trim()))
    .map((part) => part.trim())
    .join(" ");
  const displayName = fullName || session?.user?.name || "";
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="w-full sm:pb-5 bg-zinc-100 dark:bg-zinc-950 sticky top-0 z-50">
      <header className=" sm:mx-auto sm:w-full sm:max-w-350 sm:px-4 sm:pt-3 sm:pointer-events-none">
        <nav
          aria-label="Main"
          className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-zinc-300 bg-white px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-950 sm:flex-nowrap sm:items-stretch sm:justify-between sm:gap-3 sm:border-0 sm:bg-transparent sm:p-0 sm:dark:bg-transparent"
        >
          <div className={`contents sm:flex-1 sm:min-w-0 ${floatingSurface}`}>
            <div className="order-1 flex shrink-0 items-center gap-3 sm:order-0">
              {showBackButton && (
                <Link
                  href="/"
                  aria-label="Back to home"
                  className="-m-2.5 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-sm text-zinc-500 transition-colors hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 dark:text-zinc-400 dark:hover:text-zinc-100"
                >
                  <ArrowLeft size={25} aria-hidden="true" />
                </Link>
              )}

              <Link
                href="/"
                className="-my-0.5 flex h-11 shrink-0 items-center rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                <img
                  src={Logo.src}
                  alt="TechHub Logo"
                  className="h-10 w-auto cursor-pointer"
                />
              </Link>
            </div>

            <div className="order-4 flex min-w-0 flex-1 basis-0 sm:contents">
              <SearchBar />
            </div>
          </div>

          <div
            aria-hidden="true"
            className="order-3 h-0 basis-full sm:hidden"
          />

          <div className={`contents sm:shrink-0 ${floatingSurface}`}>
            <div className="order-5 flex shrink-0 items-center gap-6 sm:order-0">
              <CartIconWithBadge activeCart={activeCart} />
              {currentUser && <NotificationMenu userId={currentUser?.id} />}
            </div>

            <div
              aria-hidden="true"
              className="hidden h-6 w-px bg-zinc-300 dark:bg-zinc-800 sm:block"
            />

            <div className="order-2 flex min-w-0 flex-1 basis-0 justify-end sm:order-0 sm:flex-none sm:basis-auto">
              {session ? (
                <ProfileMenu
                  session={session}
                  name={displayName}
                  initials={initials || "U"}
                  role={currentUser?.role}
                />
              ) : (
                <a
                  href="/auth/login"
                  className="relative inline-flex cursor-pointer items-center gap-1.5 rounded-xs bg-emerald-400 px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-zinc-950 transition-colors after:absolute after:inset-x-0 after:-inset-y-2.5 after:content-[''] hover:bg-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
                >
                  <LogIn
                    size={14}
                    className="stroke-[2.5]"
                    aria-hidden="true"
                  />
                  Sign In
                </a>
              )}
            </div>
          </div>
        </nav>
      </header>
    </div>
  );
};

export default Navbar;
