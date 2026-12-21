import { handleCompleteOnboarding } from "@/lib/controllers/onboardingController";

export async function POST(request: Request) {
  return handleCompleteOnboarding(request);
}
