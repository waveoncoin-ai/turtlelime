"use client";

import React, { forwardRef, useImperativeHandle, useState } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Mail,
  Send,
  Sparkles,
} from "lucide-react";
import { BRAND, SERVICES } from "@/data/agency";
import { GlassButton } from "@/components/liquid-glass";
import { useReveal } from "@/hooks/useReveal";

export interface ContactSectionHandle {
  prefillTopic: (topic: string) => void;
}

const SERVICE_OPTIONS = SERVICES.map((s) => s.title);

type FieldErrors = Partial<
  Record<"name" | "email" | "service" | "message", string>
>;

interface ServerFeedback {
  type: "success" | "unconfigured" | "error";
  title: string;
  detail: string;
  missingEnv?: string[];
}

export const ContactSection = forwardRef<ContactSectionHandle>(
  function ContactSection(_props, forwardedRef) {
    const { ref, visible } = useReveal();
    const [form, setForm] = useState({
      name: "",
      email: "",
      company: "",
      service: "Custom Web Development",
      message: "",
      website: "",
    });
    const [errors, setErrors] = useState<FieldErrors>({});
    const [submitting, setSubmitting] = useState(false);
    const [copied, setCopied] = useState(false);
    const [serverFeedback, setServerFeedback] = useState<ServerFeedback | null>(
      null
    );

    useImperativeHandle(forwardedRef, () => ({
      prefillTopic(topic: string) {
        const isExactService = SERVICE_OPTIONS.includes(topic);
        setForm((prev) => ({
          ...prev,
          service: isExactService ? topic : prev.service,
          message: isExactService
            ? prev.message || `Hi Turtlelime, I'd like to discuss ${topic}.`
            : `Hi Turtlelime, I'm interested in a project inspired by ${topic}.`,
        }));
      },
    }));

    const validate = (): FieldErrors => {
      const next: FieldErrors = {};
      if (!form.name.trim() || form.name.trim().length < 2) {
        next.name = "Please enter your name (at least 2 characters).";
      }
      if (
        !form.email.trim() ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
      ) {
        next.email = "Please enter a valid email address.";
      }
      if (!form.service.trim()) {
        next.service = "Please choose a service track.";
      }
      if (!form.message.trim() || form.message.trim().length < 15) {
        next.message =
          "Please share a short project brief (at least 15 characters).";
      }
      return next;
    };

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setServerFeedback(null);
      const validationErrors = validate();
      setErrors(validationErrors);
      if (Object.keys(validationErrors).length > 0) {
        return;
      }

      setSubmitting(true);
      try {
        const response = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        const payload = await response.json();

        if (response.ok && payload.ok) {
          setServerFeedback({
            type: "success",
            title: "Inquiry Delivered",
            detail:
              payload.message ||
              "Your inquiry was delivered to Turtlelime. Thank you!",
          });
          setForm({
            name: "",
            email: "",
            company: "",
            service: "Custom Web Development",
            message: "",
            website: "",
          });
          setErrors({});
        } else if (payload.code === "INTEGRATION_NOT_CONFIGURED") {
          setServerFeedback({
            type: "unconfigured",
            title: "Delivery Integration Not Yet Configured",
            detail:
              payload.message ||
              "Your form input passed validation, but no outbound email or webhook credential is configured in this environment yet.",
            missingEnv: payload.missingEnv,
          });
        } else {
          if (payload.fieldErrors) {
            setErrors(payload.fieldErrors);
          }
          setServerFeedback({
            type: "error",
            title: "Submission Could Not Be Completed",
            detail:
              payload.message ||
              "Please review the form fields and try again.",
          });
        }
      } catch {
        setServerFeedback({
          type: "error",
          title: "Network Error",
          detail:
            "Unable to reach the contact endpoint right now. Please try again shortly.",
        });
      } finally {
        setSubmitting(false);
      }
    };

    const copyBriefToClipboard = async () => {
      const formatted = [
        `Turtlelime Project Inquiry`,
        `Name: ${form.name || "(not filled)"}`,
        `Email: ${form.email || "(not filled)"}`,
        form.company ? `Brand / Company: ${form.company}` : null,
        `Service: ${form.service}`,
        `Brief: ${form.message || "(not filled)"}`,
      ]
        .filter(Boolean)
        .join("\n");

      try {
        await navigator.clipboard.writeText(formatted);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      } catch {
        // clipboard blocked
      }
    };

    return (
      <section
        id="contact"
        ref={ref}
        className="relative overflow-hidden py-20 sm:py-28"
      >

        <div
          className={`relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 reveal-base ${
            visible ? "reveal-visible" : ""
          }`}
        >
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
            {/* Left Studio Pitch */}
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-3 text-xs sm:text-sm font-bold tracking-[0.22em] uppercase text-[#e4f7c5]">
                <span>LET&apos;S TALK</span>
                <span className="h-[2px] w-7 bg-[#d2ff00]" aria-hidden="true" />
              </div>

              <h2 className="mt-5 text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.05]">
                <span className="block text-white">Have an Idea?</span>
                <span className="block text-[#d2ff00]">Let&apos;s Build It.</span>
              </h2>

              <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#e6f5cf]">
                Tell us about your brand, product website, or packaging goals.
                Choose a focus area and share your brief to start the
                conversation.
              </p>

              <div className="mt-8 overflow-hidden rounded-[2rem] border border-[#d2ff00]/30 bg-[#123309]/80 shadow-xl">
                <Image
                  src="/media/mascot/turtle-brand-studio.webp"
                  alt="Turtlelime studio mascot ready to discuss your project"
                  width={700}
                  height={440}
                  sizes="(max-width: 1024px) 100vw, 480px"
                  className="aspect-[16/9] w-full object-cover"
                />
                <div className="p-5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#d2ff00]">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Direct Studio Channels</span>
                  </div>
                  {BRAND.contactEmail ? (
                    <a
                      href={`mailto:${BRAND.contactEmail}`}
                      className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-white hover:text-[#d2ff00]"
                    >
                      <Mail className="h-4 w-4 text-[#d2ff00]" aria-hidden="true" />
                      <span>{BRAND.contactEmail}</span>
                    </a>
                  ) : (
                    <p className="mt-2 text-xs leading-relaxed text-[#d4e8b7]">
                      Configure <code className="text-[#d2ff00]">RESEND_API_KEY</code>{" "}
                      or <code className="text-[#d2ff00]">CONTACT_WEBHOOK_URL</code>{" "}
                      (and optional{" "}
                      <code className="text-[#d2ff00]">NEXT_PUBLIC_CONTACT_EMAIL</code>)
                      in environment variables to route live inquiries.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Right Inquiry Form */}
            <div className="lg:col-span-7">
              <form
                onSubmit={handleSubmit}
                noValidate
                className="rounded-[2rem] glass-dark-card p-6 sm:p-8 border border-[#d2ff00]/25"
              >
                {/* Honeypot field */}
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, website: e.target.value }))
                  }
                  className="hidden"
                  aria-hidden="true"
                />

                <div>
                  <label
                    htmlFor="contact-service"
                    className="block text-xs font-bold uppercase tracking-wider text-[#e4f7c5]"
                  >
                    Select Service *
                  </label>
                  <select
                    id="contact-service"
                    name="service"
                    value={form.service}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, service: e.target.value }));
                      setErrors((prev) => ({ ...prev, service: undefined }));
                    }}
                    aria-invalid={Boolean(errors.service)}
                    className="mt-2 w-full rounded-2xl border border-white/20 bg-[#091d07]/85 px-4 py-3 text-sm text-white focus:border-[#d2ff00] focus:outline-none cursor-pointer"
                  >
                    <optgroup label="Web Development" className="bg-[#091d07] text-[#d2ff00]">
                      {SERVICES.filter((s) => s.category === "web-development").map(
                        (svc) => (
                          <option
                            key={svc.id}
                            value={svc.title}
                            className="bg-[#091d07] text-white"
                          >
                            {svc.title}
                          </option>
                        )
                      )}
                    </optgroup>
                    <optgroup label="Brand Identity" className="bg-[#091d07] text-[#d2ff00]">
                      {SERVICES.filter((s) => s.category === "brand-identity").map(
                        (svc) => (
                          <option
                            key={svc.id}
                            value={svc.title}
                            className="bg-[#091d07] text-white"
                          >
                            {svc.title}
                          </option>
                        )
                      )}
                    </optgroup>
                  </select>
                  {errors.service && (
                    <p role="alert" className="mt-1.5 text-xs font-medium text-[#ffb4a2]">
                      {errors.service}
                    </p>
                  )}
                </div>

                {/* Name & Email */}
                <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-bold uppercase tracking-wider text-[#e4f7c5]"
                    >
                      Your Name *
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, name: e.target.value }));
                        setErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      placeholder="Alex Morgan"
                      aria-invalid={Boolean(errors.name)}
                      className="mt-2 w-full rounded-2xl border border-white/20 bg-[#091d07]/80 px-4 py-3 text-sm text-white placeholder:text-white/40 focus:border-[#d2ff00] focus:outline-none"
                    />
                    {errors.name && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-[#ffb4a2]">
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-bold uppercase tracking-wider text-[#e4f7c5]"
                    >
                      Email Address *
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => {
                        setForm((prev) => ({ ...prev, email: e.target.value }));
                        setErrors((prev) => ({ ...prev, email: undefined }));
                      }}
                      placeholder="you@brand.com"
                      aria-invalid={Boolean(errors.email)}
                      className="mt-2 w-full rounded-2xl border border-white/20 bg-[#091d07]/80 px-4 py-3 text-sm text-white placeholder:text-white/40 focus:border-[#d2ff00] focus:outline-none"
                    />
                    {errors.email && (
                      <p role="alert" className="mt-1.5 text-xs font-medium text-[#ffb4a2]">
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>

                {/* Company / Brand */}
                <div className="mt-5">
                  <label
                    htmlFor="contact-company"
                    className="block text-xs font-bold uppercase tracking-wider text-[#e4f7c5]"
                  >
                    Brand or Company (Optional)
                  </label>
                  <input
                    id="contact-company"
                    name="company"
                    type="text"
                    value={form.company}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, company: e.target.value }))
                    }
                    placeholder="Your brand or organization"
                    className="mt-2 w-full rounded-2xl border border-white/20 bg-[#091d07]/80 px-4 py-3 text-sm text-white placeholder:text-white/40 focus:border-[#d2ff00] focus:outline-none"
                  />
                </div>

                {/* Project Brief */}
                <div className="mt-5">
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-bold uppercase tracking-wider text-[#e4f7c5]"
                  >
                    Project Brief *
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={4}
                    required
                    value={form.message}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, message: e.target.value }));
                      setErrors((prev) => ({ ...prev, message: undefined }));
                    }}
                    placeholder="Share your idea, deliverables needed, and timeline goals..."
                    aria-invalid={Boolean(errors.message)}
                    className="mt-2 w-full rounded-2xl border border-white/20 bg-[#091d07]/80 px-4 py-3 text-sm text-white placeholder:text-white/40 focus:border-[#d2ff00] focus:outline-none resize-y"
                  />
                  {errors.message && (
                    <p role="alert" className="mt-1.5 text-xs font-medium text-[#ffb4a2]">
                      {errors.message}
                    </p>
                  )}
                </div>

                {/* Status Banner (Honest Success / Configuration Needed / Error) */}
                {serverFeedback && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`mt-5 rounded-2xl p-4 border text-sm ${
                      serverFeedback.type === "success"
                        ? "border-[#d2ff00]/50 bg-[#1a490c]/80 text-white"
                        : serverFeedback.type === "unconfigured"
                        ? "border-amber-300/45 bg-amber-950/60 text-amber-50"
                        : "border-rose-400/45 bg-rose-950/60 text-rose-100"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {serverFeedback.type === "success" ? (
                        <CheckCircle2
                          className="mt-0.5 h-5 w-5 shrink-0 text-[#d2ff00]"
                          aria-hidden="true"
                        />
                      ) : (
                        <AlertTriangle
                          className="mt-0.5 h-5 w-5 shrink-0 text-amber-300"
                          aria-hidden="true"
                        />
                      )}
                      <div className="flex-1">
                        <p className="font-bold">{serverFeedback.title}</p>
                        <p className="mt-1 text-xs sm:text-sm leading-relaxed opacity-90">
                          {serverFeedback.detail}
                        </p>
                        {serverFeedback.missingEnv &&
                          serverFeedback.missingEnv.length > 0 && (
                            <p className="mt-2 text-xs text-amber-200">
                              Missing configuration:{" "}
                              {serverFeedback.missingEnv.join(", ")}
                            </p>
                          )}
                        {serverFeedback.type === "unconfigured" && (
                          <GlassButton
                            material="clear"
                            tint={0.22}
                            size="sm"
                            tempo="quick"
                            onClick={copyBriefToClipboard}
                            className="mt-3 border-amber-200/40 bg-black/25 text-xs font-semibold text-amber-100 [--glass-tint:#1f1604]"
                          >
                            {copied ? (
                              <>
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Brief Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Copy Inquiry Brief</span>
                              </>
                            )}
                          </GlassButton>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                  <p className="text-xs text-[#cde2ad]">
                    Fields marked with * are validated before submission.
                  </p>

                  <GlassButton
                    type="submit"
                    disabled={submitting}
                    material="tinted"
                    size="lg"
                    tempo="quick"
                    pull={false}
                    className="w-full sm:w-auto bg-[#d2ff00] px-7 text-sm font-bold text-[#091d07] shadow-[0_10px_28px_rgba(210,255,0,0.28)]"
                  >
                    <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{submitting ? "Sending..." : "Send Project Inquiry"}</span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 stroke-[2.5]" aria-hidden="true" />
                  </GlassButton>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>
    );
  }
);
