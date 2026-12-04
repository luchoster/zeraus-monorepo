"use client";
import { type ContactForm, contactSchema } from "@/schemas/contact";
import { useForm as useHookForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useId, useRef } from "react";
import { toast, ToastContainer, type CloseButtonProps, type IconProps } from "react-toastify";
import AnimatedButton from "@/components/animation/AnimatedButton";
import { Turnstile, type TurnstileHandle } from "./Turnstile";
import { CAPTCHA_MESSAGES } from "@/lib/turnstile";

function ToastCloseButton({ closeToast, ariaLabel }: CloseButtonProps) {
  return (
    <button
      type="button"
      className="Toastify__close-button"
      onClick={closeToast}
      aria-label={ariaLabel ?? "Dismiss notification"}
    >
      <i className="ph-bold ph-x" aria-hidden="true" />
    </button>
  );
}

function toastIcon({ type }: IconProps) {
  const icon = type === "error" ? "ph-warning" : "ph-check";
  return <i className={`ph-bold ${icon}`} aria-hidden="true" />;
}

export default function ContactForm({ labelledBy }: { labelledBy?: string }) {
  const uid = useId();
  const fieldId = (name: string) => `${uid}-${name}`;
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useHookForm<ContactForm>({
    resolver: zodResolver(contactSchema),
  });

  const captcha = useRef<TurnstileHandle>(null);

  const onSubmit = async (data: ContactForm, event?: React.BaseSyntheticEvent) => {
    const form = event?.target as HTMLFormElement | undefined;
    const website = (form?.elements.namedItem("website") as HTMLInputElement | null)?.value ?? "";
    try {
      let turnstileToken: string;
      try {
        turnstileToken = await captcha.current!.token();
      } catch {
        toast.error(CAPTCHA_MESSAGES.unavailable, { role: "alert" });
        return;
      }
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...data, website, turnstileToken }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        toast.error(body?.error ?? "Submission failed — please try again later.", { role: "alert" });
        return;
      }
      reset();
      toast.success("Message sent — thanks!", { role: "status" });
    } catch {
      toast.error("Submission failed — please try again later.", { role: "alert" });
    } finally {
      // Tokens are single use; fetch a fresh one for the next attempt whatever happened.
      captcha.current?.reset();
    }
  };

  return (
    <>
      <div className="mxd-section mxd-section-inner-form padding-default">
        <div className="mxd-container grid-container">
          <div className="mxd-block">
            <div className="container-fluid px-0">
              <div className="row gx-0">
                <div className="col-12 col-xl-2 mxd-grid-item no-margin" />
                <div className="col-12 col-xl-8">
                  <div className="mxd-block__content contact">
                    <div className="mxd-block__inner-form loading__fade">
                      <div className="form-container">
                        {/* Reply Messages */}
                        <div className="form__reply centered text-center" aria-hidden="true">
                          <i className="ph-fill ph-smiley-wink reply__icon" aria-hidden="true" />
                          <p className="reply__title">Done!</p>
                          <span className="reply__text">
                            Thanks for your message. We&apos;ll get back as soon
                            as possible.
                          </span>
                        </div>
                        {/* Contact Form */}
                        <form
                          className="form contact-form"
                          id="contact-form"
                          aria-labelledby={labelledBy}
                          aria-label={labelledBy ? undefined : "Contact form"}
                          noValidate
                          onSubmit={handleSubmit(onSubmit)}
                        >
                          {/* Honeypot: hidden from people and assistive tech, bots tend to fill it in */}
                          <div
                            aria-hidden="true"
                            inert
                            style={{
                              position: "absolute",
                              left: "-10000px",
                              width: 1,
                              height: 1,
                              opacity: 0,
                              pointerEvents: "none",
                            }}
                          >
                            <input
                              type="text"
                              name="website"
                              aria-label="Leave this field empty"
                              tabIndex={-1}
                              autoComplete="off"
                              defaultValue=""
                            />
                          </div>
                          {/* Visible Fields */}
                          <div className="container-fluid p-0">
                            <div className="row gx-0">
                              <div className="col-12 col-md-6 mxd-grid-item anim-uni-in-up">
                                <label className="visually-hidden" htmlFor={fieldId("name")}>
                                  Your name
                                </label>
                                <input
                                  id={fieldId("name")}
                                  type="text"
                                  placeholder="Your name*"
                                  autoComplete="name"
                                  required
                                  aria-required="true"
                                  aria-invalid={errors.Name ? true : undefined}
                                  aria-describedby={errors.Name ? fieldId("name-error") : undefined}
                                  {...register("Name")}
                                />
                                {errors.Name && (
                                  <p className="error-message" id={fieldId("name-error")} role="alert">
                                    {errors.Name.message}
                                  </p>
                                )}
                              </div>
                              <div className="col-12 col-md-6 mxd-grid-item anim-uni-in-up">
                                <label className="visually-hidden" htmlFor={fieldId("company")}>
                                  Company name
                                </label>
                                <input
                                  id={fieldId("company")}
                                  type="text"
                                  placeholder="Company name"
                                  autoComplete="organization"
                                  {...register("Company")}
                                />
                              </div>
                              <div className="col-12 col-md-6 mxd-grid-item anim-uni-in-up">
                                <label className="visually-hidden" htmlFor={fieldId("email")}>
                                  Email
                                </label>
                                <input
                                  id={fieldId("email")}
                                  type="email"
                                  placeholder="Email*"
                                  autoComplete="email"
                                  required
                                  aria-required="true"
                                  aria-invalid={errors["E-mail"] ? true : undefined}
                                  aria-describedby={errors["E-mail"] ? fieldId("email-error") : undefined}
                                  {...register("E-mail")}
                                />
                                {errors["E-mail"] && (
                                  <p className="error-message" id={fieldId("email-error")} role="alert">
                                    {errors["E-mail"].message}
                                  </p>
                                )}
                              </div>
                              <div className="col-12 col-md-6 mxd-grid-item anim-uni-in-up">
                                <label className="visually-hidden" htmlFor={fieldId("phone")}>
                                  Phone
                                </label>
                                <input
                                  id={fieldId("phone")}
                                  type="tel"
                                  placeholder="Phone"
                                  autoComplete="tel"
                                  {...register("Phone")}
                                />
                              </div>
                              <div className="col-12 mxd-grid-item anim-uni-in-up">
                                <label className="visually-hidden" htmlFor={fieldId("message")}>
                                  A few words about your project
                                </label>
                                <textarea
                                  id={fieldId("message")}
                                  placeholder="A few words about your project*"
                                  required
                                  aria-required="true"
                                  aria-invalid={errors.Message ? true : undefined}
                                  aria-describedby={errors.Message ? fieldId("message-error") : undefined}
                                  {...register("Message")}
                                />
                                {errors.Message && (
                                  <p className="error-message" id={fieldId("message-error")} role="alert">
                                    {errors.Message.message}
                                  </p>
                                )}
                              </div>
                              <div className="col-12 mxd-grid-item">
                                <Turnstile ref={captcha} />
                              </div>
                              <div className="col-12 mxd-grid-item anim-uni-in-up">
                                <AnimatedButton
                                  text="Submit"
                                  position={"next"}
                                  as={"button"}
                                  className="btn btn-anim btn-default btn-large btn-opposite slide-right-up"
                                  type="submit"
                                  disabled={isSubmitting}
                                >
                                  <i className="ph-bold ph-arrow-up-right" aria-hidden="true" />
                                </AnimatedButton>
                              </div>
                            </div>
                          </div>
                        </form>
                        {/* End Contact Form */}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <ToastContainer
        position="bottom-right"
        role="status"
        aria-label="Notifications"
        closeButton={ToastCloseButton}
        icon={toastIcon}
      />
    </>
  );
}
