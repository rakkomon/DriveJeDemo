"use client";

import { useId, useState } from "react";
import { useLanguage } from "@/lib/LanguageContext";
import { submitWaitlistSignup } from "@/lib/submitWaitlistSignup";

export default function WaitlistForm() {
  const { t } = useLanguage();
  const id = useId();
  const [status, setStatus] = useState("idle");
  const [formValues, setFormValues] = useState({ name: "", email: "", city: "" });

  function handleChange(event) {
    const { name, value } = event.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus("submitting");

    try {
      await submitWaitlistSignup(formValues, process.env.NEXT_PUBLIC_FORMSPREE_ENDPOINT);

      setStatus("success");
      setFormValues({ name: "", email: "", city: "" });
    } catch (error) {
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <p role="status" className="font-display text-base font-semibold">
        {t("form.success")}
      </p>
    );
  }

  const labelClassName = "text-xs font-bold uppercase tracking-wide text-neutral-500";
  const inputClassName =
    "mt-1.5 w-full rounded-xl border border-black/10 bg-white/85 px-3.5 py-2.5 text-brand-black placeholder:text-neutral-400 focus:border-brand-blue focus:outline-none";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor={`${id}-name`} className={labelClassName}>
          {t("form.nameLabel")}
        </label>
        <input
          id={`${id}-name`}
          name="name"
          type="text"
          placeholder={t("form.namePlaceholder")}
          value={formValues.name}
          onChange={handleChange}
          required
          className={inputClassName}
        />
      </div>

      <div>
        <label htmlFor={`${id}-email`} className={labelClassName}>
          {t("form.emailLabel")}
        </label>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          placeholder={t("form.emailPlaceholder")}
          value={formValues.email}
          onChange={handleChange}
          required
          className={inputClassName}
        />
      </div>

      <div>
        <label htmlFor={`${id}-city`} className={labelClassName}>
          {t("form.cityLabel")}
        </label>
        <input
          id={`${id}-city`}
          name="city"
          type="text"
          placeholder={t("form.cityPlaceholder")}
          value={formValues.city}
          onChange={handleChange}
          required
          className={inputClassName}
        />
      </div>

      <button
        type="submit"
        disabled={status === "submitting"}
        className="w-full rounded-full bg-brand-black py-3 font-display font-bold uppercase tracking-wide text-brand-yellow transition-colors hover:bg-neutral-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue disabled:opacity-60"
      >
        {status === "submitting" ? t("form.submitting") : t("form.submit")}
      </button>

      {status === "error" && (
        <p role="alert" className="text-sm font-medium text-red-600">
          {t("form.error")}
        </p>
      )}
    </form>
  );
}
