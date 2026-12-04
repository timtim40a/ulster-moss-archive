"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { sendEnquiry, type EnquiryState } from "@/app/(site)/contact/actions";
import { Button } from "@/components/Button/Button";
import styles from "./ContactForm.module.css";

export interface ContactFormProps {
  heading?: string;
  blurb?: string;
}

const initialState: EnquiryState = { status: "idle" };

export function ContactForm({ heading = "Send an enquiry", blurb }: ContactFormProps) {
  const [state, formAction, pending] = useActionState(sendEnquiry, initialState);

  // Submitting through onSubmit rather than `action` stops React from
  // clearing the fields after the action, so nothing typed is lost on an error.
  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.content}>
        <h3 className={`${styles.heading} display-md`}>{heading}</h3>
        {state.status === "sent" ? (
          <p className={`${styles.blurb} body`} role="status">
            Thank you, your message has been sent. We&rsquo;ll be in touch soon.
          </p>
        ) : (
          <>
            {blurb && <p className={`${styles.blurb} body`}>{blurb}</p>}
            <form className={styles.form} onSubmit={handleSubmit}>
              <label className={styles.field}>
                <span className="eyebrow">Name</span>
                <input type="text" name="name" autoComplete="name" maxLength={200} required />
              </label>
              <label className={styles.field}>
                <span className="eyebrow">Email</span>
                <input type="email" name="email" autoComplete="email" maxLength={320} required />
              </label>
              <label className={`${styles.field} ${styles.fieldWide}`}>
                <span className="eyebrow">Message</span>
                <textarea name="message" rows={5} maxLength={5000} required />
              </label>
              {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
              <label className={styles.honeypot} aria-hidden="true">
                Company
                <input type="text" name="company" tabIndex={-1} autoComplete="off" />
              </label>
              {state.status === "error" && (
                <p className={`${styles.error} body`} role="alert">
                  {state.message}
                </p>
              )}
              <div className={styles.submitRow}>
                <Button type="submit" onMoss disabled={pending}>
                  {pending ? "Sending…" : "Send"}
                </Button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
