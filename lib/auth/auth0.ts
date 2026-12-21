import { Auth0Client } from "@auth0/nextjs-auth0/server";
import { NextResponse } from "next/server";
import pool from "@/lib/database/db";
import { syncUser } from "@/lib/services/userService";
import { ONBOARDING_PATH, requiresOnboarding } from "@/lib/onboarding";

export const auth0 = new Auth0Client({
  async onCallback(error, context, session) {
    if (error) {
      return NextResponse.redirect(
        new URL(`/error?message=${error.message}`, process.env.APP_BASE_URL),
      );
    }

    if (session?.user) {
      await syncUser(session.user);

      const result = await pool.query(
        "SELECT role, first_name, last_name FROM users WHERE auth0_id = $1",
        [session.user.sub],
      );
      const user = result.rows[0];

      if (requiresOnboarding(session.user.sub, user)) {
        const destination =
          user?.role === "admin" ? "/admin" : context.returnTo || "/";
        const onboardingUrl = new URL(
          ONBOARDING_PATH,
          process.env.APP_BASE_URL,
        );
        onboardingUrl.searchParams.set("returnTo", destination);
        return NextResponse.redirect(onboardingUrl);
      }

      if (user?.role === "admin") {
        return NextResponse.redirect(
          new URL("/admin", process.env.APP_BASE_URL),
        );
      }
    }

    return NextResponse.redirect(
      new URL(context.returnTo || "/", process.env.APP_BASE_URL),
    );
  },
});
