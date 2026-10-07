"use client";

import { useState } from "react";
import { contactErrors } from "@/lib/validation";
import Field, { inputClass } from "./FormField";

/**
 * Name and work email, with a short Stone message under each once the visitor
 * has left the field. Render inside a form; the parent uses `contactErrors`
 * to decide whether the form can be submitted.
 */
export default function ContactFields({
  name,
  email,
  onChange,
}: {
  name: string;
  email: string;
  onChange: (patch: { contactName?: string; contactEmail?: string }) => void;
}) {
  const [touched, setTouched] = useState({ name: false, email: false });
  const errors = contactErrors(name, email);
  const nameError = touched.name ? errors.name : null;
  const emailError = touched.email ? errors.email : null;

  return (
    <>
      <Field id="contact-name" label="Your name" error={nameError}>
        <input
          id="contact-name"
          type="text"
          autoComplete="name"
          value={name}
          onChange={(e) => onChange({ contactName: e.target.value })}
          onBlur={() => setTouched((t) => ({ ...t, name: true }))}
          aria-invalid={!!nameError}
          aria-describedby={nameError ? "contact-name-error" : undefined}
          className={inputClass}
        />
      </Field>
      <Field id="contact-email" label="Work email" error={emailError}>
        <input
          id="contact-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => onChange({ contactEmail: e.target.value })}
          onBlur={() => setTouched((t) => ({ ...t, email: true }))}
          aria-invalid={!!emailError}
          aria-describedby={emailError ? "contact-email-error" : undefined}
          className={inputClass}
        />
      </Field>
    </>
  );
}
