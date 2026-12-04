"use server";

/*
 * Sends a Contact page enquiry to the archive's inbox through Resend's REST
 * API (https://resend.com/docs/api-reference/emails/send-email).
 *
 * Until the site's domain is verified in Resend, CONTACT_FROM_EMAIL stays on
 * the default onboarding@resend.dev, and Resend will only deliver to the
 * address the Resend account was registered with. Once the DNS records are in
 * and verified, set CONTACT_FROM_EMAIL to an address on that domain -- no code
 * change needed.
 */

export type EnquiryState =
    | { status: "idle" }
    | { status: "sent" }
    | { status: "error"; message: string };

const DEFAULT_FROM = "Ulster Moss Artefacts <onboarding@resend.dev>";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LIMITS = { name: 200, email: 320, message: 5000 };

function field(formData: FormData, name: string): string {
    const value = formData.get(name);
    return typeof value === "string" ? value.trim() : "";
}

export async function sendEnquiry(_prev: EnquiryState, formData: FormData): Promise<EnquiryState> {
    // Honeypot: hidden from people, so only bots fill it. Pretend it worked.
    if (field(formData, "company")) return { status: "sent" };

    // Collapse whitespace so the name can't break the subject line.
    const name = field(formData, "name").replace(/\s+/g, " ");
    const email = field(formData, "email");
    const message = field(formData, "message");

    if (!name || !email || !message) {
        return { status: "error", message: "Please fill in your name, email and message." };
    }
    if (!EMAIL_PATTERN.test(email)) {
        return { status: "error", message: "That email address doesn't look right." };
    }
    if (name.length > LIMITS.name || email.length > LIMITS.email || message.length > LIMITS.message) {
        return { status: "error", message: "Your message is too long. Please shorten it and try again." };
    }

    const apiKey = process.env.RESEND_API_KEY;
    const to = process.env.CONTACT_TO_EMAIL;
    const from = process.env.CONTACT_FROM_EMAIL || DEFAULT_FROM;
    if (!apiKey || !to) {
        console.error("Contact form: RESEND_API_KEY or CONTACT_TO_EMAIL is not set.");
        return { status: "error", message: "The form isn't available right now. Please email us directly." };
    }

    try {
        const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                from,
                to: [to],
                reply_to: email,
                subject: `Website enquiry from ${name}`,
                text: `${message}\n\n--\n${name}\n${email}\n\nSent from the Contact page. Reply to this email to answer ${name} directly.`,
            }),
        });

        if (!response.ok) {
            console.error(`Contact form: Resend responded ${response.status}`, await response.text());
            return { status: "error", message: "Your message couldn't be sent. Please try again, or email us directly." };
        }
    } catch (error) {
        console.error("Contact form: request to Resend failed", error);
        return { status: "error", message: "Your message couldn't be sent. Please try again, or email us directly." };
    }

    return { status: "sent" };
}
