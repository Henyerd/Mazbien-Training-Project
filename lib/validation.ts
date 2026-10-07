export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/** Short messages for the name and email fields, or null when the field is fine. */
export function contactErrors(name: string, email: string) {
  return {
    name: name.trim() === "" ? "Enter your name." : null,
    email:
      email.trim() === ""
        ? "Enter your work email."
        : isValidEmail(email)
          ? null
          : "Enter a valid work email.",
  };
}
