import { NextResponse } from "next/server";
import { auth0 } from "@/lib/auth/auth0";
import { completeOnboarding } from "@/lib/services/userService";

export async function handleCompleteOnboarding(request: Request) {
  const session = await auth0.getSession();
  if (!session) {
    return NextResponse.json(
      {
        success: false,
        message: "Your session has expired. Please sign in again.",
      },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid request." },
      { status: 400 },
    );
  }

  const { firstName, lastName } = (body ?? {}) as {
    firstName?: unknown;
    lastName?: unknown;
  };

  const result = await completeOnboarding(
    session.user.sub,
    firstName,
    lastName,
  );
  const { status, ...payload } = result;

  return NextResponse.json(payload, { status });
}
