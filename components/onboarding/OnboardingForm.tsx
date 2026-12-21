"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Logo from "../../public/img/Logo.png";
import { useDarkMode } from "@/context/DarkModeContext";
import { NAME_MAX_LENGTH, validateName } from "@/lib/names";

type OnboardingFormProps = {
  initialFirstName: string;
  initialLastName: string;
  email: string;
  returnTo: string;
};

export default function OnboardingForm({
  initialFirstName,
  initialLastName,
  email,
  returnTo,
}: OnboardingFormProps) {
  const { isDarkMode } = useDarkMode();
  const [step, setStep] = useState<1 | 2>(initialFirstName.trim() ? 2 : 1);
  const [firstName, setFirstName] = useState(initialFirstName);
  const [lastName, setLastName] = useState(initialLastName);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [step]);

  const isFirstStep = step === 1;
  const inputId = isFirstStep ? "first-name" : "last-name";
  const errorId = "onboarding-field-error";
  const label = isFirstStep ? "First name" : "Last name";
  const value = isFirstStep ? firstName : lastName;

  const pageBackground = isDarkMode ? "bg-zinc-950" : "bg-zinc-100";
  const cardSurface = isDarkMode
    ? "border-zinc-800 bg-zinc-900"
    : "border-zinc-200 bg-white";
  const titleColor = isDarkMode ? "text-zinc-100" : "text-zinc-900";
  const labelColor = isDarkMode ? "text-zinc-200" : "text-zinc-800";
  const bodyColor = isDarkMode ? "text-zinc-400" : "text-zinc-600";
  const strongColor = isDarkMode ? "text-zinc-200" : "text-zinc-800";
  const dividerColor = isDarkMode ? "border-zinc-800" : "border-zinc-200";
  const activeBar = isDarkMode ? "bg-emerald-400" : "bg-emerald-700";
  const inactiveBar = isDarkMode ? "bg-zinc-800" : "bg-zinc-200";
  const errorText = isDarkMode ? "text-red-400" : "text-red-600";
  const formErrorTone = isDarkMode
    ? "border-red-400/40 bg-red-400/10 text-red-400"
    : "border-red-600/30 bg-red-50 text-red-700";

  const inputTone = isDarkMode
    ? "bg-zinc-950 text-zinc-100"
    : "bg-white text-zinc-900";
  const inputBorder = fieldError
    ? isDarkMode
      ? "border-red-400"
      : "border-red-600"
    : isDarkMode
      ? "border-zinc-500 focus-visible:border-emerald-400"
      : "border-zinc-500 focus-visible:border-emerald-700";
  const inputFocus = fieldError
    ? isDarkMode
      ? "focus-visible:outline-red-400"
      : "focus-visible:outline-red-600"
    : isDarkMode
      ? "focus-visible:outline-emerald-400"
      : "focus-visible:outline-emerald-700";

  const primaryButton = `inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-sm px-4 text-sm font-semibold transition-[background-color,border-color,color] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed ${
    isDarkMode
      ? "bg-emerald-400 text-zinc-950 enabled:hover:bg-emerald-300 enabled:active:bg-emerald-500 focus-visible:outline-emerald-300 disabled:bg-zinc-800 disabled:text-zinc-400"
      : "bg-emerald-700 text-white enabled:hover:bg-emerald-800 enabled:active:bg-emerald-900 focus-visible:outline-emerald-700 disabled:bg-zinc-200 disabled:text-zinc-500"
  }`;
  const secondaryButton = `inline-flex h-11 w-full cursor-pointer items-center justify-center rounded-sm border border-zinc-500 px-4 text-sm font-medium transition-[background-color,border-color,color] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
    isDarkMode
      ? "text-zinc-100 enabled:hover:bg-zinc-800 enabled:active:bg-zinc-700 focus-visible:outline-emerald-300"
      : "text-zinc-800 enabled:hover:bg-zinc-100 enabled:active:bg-zinc-200 focus-visible:outline-emerald-700"
  }`;
  const linkTone = isDarkMode
    ? "text-emerald-400 focus-visible:outline-emerald-300"
    : "text-emerald-700 focus-visible:outline-emerald-700";

  const handleValueChange = (nextValue: string) => {
    if (isFirstStep) {
      setFirstName(nextValue);
    } else {
      setLastName(nextValue);
    }
    if (fieldError) setFieldError(null);
    if (formError) setFormError(null);
  };

  const handleBack = () => {
    if (isSubmitting) return;
    setFieldError(null);
    setFormError(null);
    setStep(1);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    setFormError(null);

    if (isFirstStep) {
      const error = validateName(firstName, "First name");
      if (error) {
        setFieldError(error);
        inputRef.current?.focus();
        return;
      }
      const cleaned = firstName.trim();
      setFirstName(cleaned);
      setFieldError(null);
      setStep(2);
      return;
    }

    const firstError = validateName(firstName, "First name");
    if (firstError) {
      setFieldError(firstError);
      setStep(1);
      return;
    }

    const lastError = validateName(lastName, "Last name");
    if (lastError) {
      setFieldError(lastError);
      inputRef.current?.focus();
      return;
    }

    setFieldError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
        }),
      });

      if (response.status === 401) {
        window.location.assign("/auth/login");
        return;
      }

      const data = (await response.json().catch(() => null)) as {
        success?: boolean;
        message?: string;
      } | null;

      if (response.status === 409) {
        window.location.replace(returnTo);
        return;
      }

      if (!response.ok) {
        setFormError(
          data?.message ?? "We couldn't save your name. Please try again.",
        );
        setIsSubmitting(false);
        return;
      }

      window.location.replace(returnTo);
    } catch {
      setFormError(
        "We couldn't save your name. Check your connection and try again.",
      );
      setIsSubmitting(false);
    }
  };

  return (
    <main
      className={`flex min-h-dvh flex-col items-center justify-center px-4 py-10 sm:px-6 ${pageBackground}`}
    >
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Image
            src={Logo}
            alt="TechHub"
            loading="eager"
            fetchPriority="high"
            sizes="100px"
            className="h-9 w-auto"
          />
        </div>

        <div className={`rounded-md border p-6 sm:p-8 ${cardSurface}`}>
          <div className="mb-5">
            <div className="mb-2 flex items-center justify-between gap-3">
              <p
                className={`font-mono text-xs uppercase tracking-wide ${bodyColor}`}
              >
                Step {step} of 2
              </p>
            </div>
            <div className="flex gap-1.5" aria-hidden="true">
              <span className={`h-1 flex-1 rounded-full ${activeBar}`} />
              <span
                className={`h-1 flex-1 rounded-full ${
                  isFirstStep ? inactiveBar : activeBar
                }`}
              />
            </div>
          </div>

          <h1
            className={`text-2xl font-semibold tracking-tight sm:text-[28px] ${titleColor}`}
          >
            {isFirstStep ? "What's your first name?" : "What's your last name?"}
          </h1>
          <p className={`mt-2 text-sm leading-relaxed ${bodyColor}`}>
            We use this on your orders, reviews, and account.
          </p>

          <form
            onSubmit={handleSubmit}
            noValidate
            aria-busy={isSubmitting}
            className="mt-6"
          >
            <label
              htmlFor={inputId}
              className={`block text-sm font-medium ${labelColor}`}
            >
              {label}
            </label>
            <input
              ref={inputRef}
              id={inputId}
              name={isFirstStep ? "firstName" : "lastName"}
              type="text"
              value={value}
              onChange={(event) => handleValueChange(event.target.value)}
              autoComplete={isFirstStep ? "given-name" : "family-name"}
              autoCapitalize="words"
              maxLength={NAME_MAX_LENGTH}
              required
              aria-invalid={Boolean(fieldError)}
              aria-describedby={fieldError ? errorId : undefined}
              readOnly={isSubmitting}
              className={`mt-1.5 h-11 w-full rounded-sm border px-3 text-base transition-[background-color,border-color,color] focus-visible:outline-2 focus-visible:outline-offset-2 read-only:cursor-default read-only:opacity-70 ${inputTone} ${inputBorder} ${inputFocus}`}
            />

            {fieldError && (
              <p
                id={errorId}
                role="alert"
                className={`mt-2 text-sm ${errorText}`}
              >
                {fieldError}
              </p>
            )}

            {formError && (
              <p
                role="alert"
                className={`mt-4 rounded-sm border px-3 py-2 text-sm ${formErrorTone}`}
              >
                {formError}
              </p>
            )}

            {isFirstStep ? (
              <button type="submit" className={`mt-5 ${primaryButton}`}>
                Continue
              </button>
            ) : (
              <div className="mt-5 flex flex-col-reverse gap-3 min-[360px]:grid min-[360px]:grid-cols-2">
                <button
                  type="button"
                  onClick={handleBack}
                  disabled={isSubmitting}
                  className={secondaryButton}
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={primaryButton}
                >
                  {isSubmitting ? "Saving..." : "Finish setup"}
                </button>
              </div>
            )}
          </form>

          <div className={`mt-6 border-t pt-4 ${dividerColor}`}>
            <p
              className={`text-xs leading-relaxed wrap-break-word ${bodyColor}`}
            >
              Signed in as{" "}
              <span className={`font-medium ${strongColor}`}>{email}</span>
            </p>
            <a
              href="/auth/logout"
              className={`mt-1 inline-flex min-h-11 items-center text-xs font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 ${linkTone}`}
            >
              Use a different account
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
