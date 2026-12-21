export const NAME_MAX_LENGTH = 50;

const CONTROL_CHARACTERS = /[\u0000-\u001F\u007F]/;

export function cleanName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function validateName(value: unknown, label: string): string | null {
  const name = cleanName(value);

  if (!name) {
    return `Enter your ${label.toLowerCase()}.`;
  }

  if (name.length > NAME_MAX_LENGTH) {
    return `${label} must be ${NAME_MAX_LENGTH} characters or fewer.`;
  }

  if (CONTROL_CHARACTERS.test(name)) {
    return `${label} contains characters that can't be saved.`;
  }

  return null;
}
