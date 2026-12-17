import { NextResponse } from "next/server";
import { z } from "zod";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120),
  email: z.string().trim().email("Please enter a valid email address.").max(200),
  company: z.string().trim().max(160).optional().default(""),
  service: z.string().trim().min(2, "Please select a service.").max(120),
  message: z
    .string()
    .trim()
    .min(15, "Project brief must be at least 15 characters.")
    .max(4000),
  website: z.string().optional().default(""),
});

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, code: "INVALID_JSON", message: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsed = contactSchema.safeParse(rawBody);
  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    return NextResponse.json(
      {
        ok: false,
        code: "VALIDATION_ERROR",
        message: "Please check the highlighted form fields.",
        fieldErrors: {
          name: flat.name?.[0],
          email: flat.email?.[0],
          service: flat.service?.[0],
          message: flat.message?.[0],
        },
      },
      { status: 400 }
    );
  }

  const { name, email, company, service, message, website } = parsed.data;

  // Honeypot guard against automated spam bots
  if (website.trim().length > 0) {
    return NextResponse.json(
      { ok: false, code: "SPAM_REJECTED", message: "Submission rejected." },
      { status: 400 }
    );
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  const toEmail = process.env.CONTACT_TO_EMAIL?.trim();
  const fromEmail =
    process.env.CONTACT_FROM_EMAIL?.trim() || "Turtlelime <onboarding@resend.dev>";
  const webhookUrl = process.env.CONTACT_WEBHOOK_URL?.trim();
  const webhookSecret = process.env.CONTACT_WEBHOOK_SECRET?.trim();

  // Option 1: Resend Email Delivery
  if (resendKey && toEmail) {
    try {
      const resendRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [toEmail],
          reply_to: email,
          subject: `[Turtlelime Inquiry] ${service} — ${name}`,
          text: [
            `New project inquiry for Turtlelime`,
            `Name: ${name}`,
            `Email: ${email}`,
            company ? `Brand / Company: ${company}` : null,
            `Service: ${service}`,
            ``,
            `Project Brief:`,
            message,
          ]
            .filter(Boolean)
            .join("\n"),
        }),
      });

      if (!resendRes.ok) {
        return NextResponse.json(
          {
            ok: false,
            code: "DELIVERY_FAILED",
            message:
              "Email provider rejected the delivery request. Please verify RESEND_API_KEY and sender configuration.",
          },
          { status: 502 }
        );
      }

      return NextResponse.json({
        ok: true,
        provider: "resend",
        message: "Thank you — your project inquiry has been delivered to Turtlelime.",
      });
    } catch {
      return NextResponse.json(
        {
          ok: false,
          code: "DELIVERY_ERROR",
          message: "Unable to connect to the configured email provider.",
        },
        { status: 502 }
      );
    }
  }

  // Option 2: Generic Webhook Delivery
  if (webhookUrl) {
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (webhookSecret) {
        headers["X-Webhook-Secret"] = webhookSecret;
      }

      const hookRes = await fetch(webhookUrl, {
        method: "POST",
        headers,
        body: JSON.stringify({
          source: "turtlelime-website",
          submittedAt: new Date().toISOString(),
          name,
          email,
          company,
          service,
          message,
        }),
      });

      if (!hookRes.ok) {
        return NextResponse.json(
          {
            ok: false,
            code: "DELIVERY_FAILED",
            message: "Configured webhook endpoint returned an error.",
          },
          { status: 502 }
        );
      }

      return NextResponse.json({
        ok: true,
        provider: "webhook",
        message: "Thank you — your project inquiry has been delivered.",
      });
    } catch {
      return NextResponse.json(
        {
          ok: false,
          code: "DELIVERY_ERROR",
          message: "Unable to reach the configured webhook endpoint.",
        },
        { status: 502 }
      );
    }
  }

  // Never fake successful delivery when no provider credentials exist
  const missingEnv: string[] = [];
  if (!resendKey) missingEnv.push("RESEND_API_KEY");
  if (!toEmail) missingEnv.push("CONTACT_TO_EMAIL");
  if (!webhookUrl) missingEnv.push("CONTACT_WEBHOOK_URL");

  return NextResponse.json(
    {
      ok: false,
      code: "INTEGRATION_NOT_CONFIGURED",
      message:
        "Your inquiry passed validation, but no live email or webhook delivery integration is configured in this environment yet.",
      missingEnv,
    },
    { status: 503 }
  );
}
