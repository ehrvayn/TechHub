import type { Metadata } from "next";
import { redirect } from "next/navigation";
import OnboardingForm from "@/components/onboarding/OnboardingForm";
import { auth0 } from "@/lib/auth/auth0";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import {
  hasCompletedProfile,
  isDatabaseConnectionUser,
  sanitizeReturnTo,
} from "@/lib/onboarding";
import { syncUser } from "@/lib/services/userService";

export const metadata: Metadata = {
  title: "Set up your profile",
  description: "Add your name to finish setting up your TechHub account.",
};

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string | string[] }>;
}) {
  const session = await auth0.getSession();

  if (!session) {
    redirect("/auth/login");
  }

  await syncUser(session.user);
  const user = await getCurrentUser();

  if (!user) {
    redirect("/");
  }

  const params = await searchParams;
  const rawReturnTo = Array.isArray(params.returnTo)
    ? params.returnTo[0]
    : params.returnTo;
  const fallback = user.role === "admin" ? "/admin" : "/";
  const returnTo = sanitizeReturnTo(rawReturnTo, fallback);

  if (
    !isDatabaseConnectionUser(session.user.sub) ||
    hasCompletedProfile(user)
  ) {
    redirect(returnTo);
  }

  return (
    <OnboardingForm
      initialFirstName={user.first_name ?? ""}
      initialLastName={user.last_name ?? ""}
      email={user.email ?? session.user.email ?? ""}
      returnTo={returnTo}
    />
  );
}
