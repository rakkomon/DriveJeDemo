"use client";

import { useId, useState } from "react";
import { useLanguage } from "@/lib/LanguageContext";
import { submitSchoolInterest } from "@/lib/submitSchoolInterest";

export default function SchoolInterestForm() {
  const { t } = useLanguage();
  const id = useId();
  const [status, setStatus] = useState("idle");
  const [formValues, setFormValues] = useState({
    schoolName: "",
    contactName: "",
    phone: "",
    email: "",
    city: "",
  });

  function handleChange(event) {
    const { name, value } = event.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus("submitting");

    try {
      await submitSchoolInterest(
        formValues,
        process.env.NEXT_PUBLIC_FORMSPREE_SCHOOL_ENDPOINT
      );

      setStatus("success");
      setFormValues({ schoolName: "", contactName: "", phone: "", email: "", city: "" });
    } catch (error) {
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <p role="status" className="font-display text-base font-semibold">
        {t("schoolForm.success")}
      </p>
    );
  }

  const labelClassName = "text-xs font-bold uppercase tracking-wide text-neutral-500";
  const inputClassName =
    "mt-1.5 w-full rounded-xl border-2 border-neutral-200 bg-white px-3.5 py-2.5 text-brand-black placeholder:text-neutral-400 focus:border-brand-blue focus:outline-none";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor={`${id}-schoolName`} className={labelClassName}>
          {t("schoolForm.schoolNameLabel")}
        </label>
        <input
          id={`${id}-schoolName`}
          name="schoolName"
          type="text"
          placeholder={t("schoolForm.schoolNamePlaceholder")}
          value={formValues.schoolName}
          onChange={handleChange}
          required
          className={inputClassName}
        />
      </div>

      <div>
        <label htmlFor={`${id}-contactName`} className={labelClassName}>
          {t("schoolForm.contactNameLabel")}
        </label>
        <input
          id={`${id}-contactName`}
          name="contactName"
          type="text"
          placeholder={t("schoolForm.contactNamePlaceholder")}
          value={formValues.contactName}
          onChange={handleChange}
          required
          className={inputClassName}
        />
      </div>

      <div>
        <label htmlFor={`${id}-phone`} className={labelClassName}>
          {t("schoolForm.phoneLabel")}
        </label>
        <input
          id={`${id}-phone`}
          name="phone"
          type="tel"
          placeholder={t("schoolForm.phonePlaceholder")}
          value={formValues.phone}
          onChange={handleChange}
          required
          className={inputClassName}
        />
      </div>

      <div>
        <label htmlFor={`${id}-email`} className={labelClassName}>
          {t("schoolForm.emailLabel")}
        </label>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          placeholder={t("schoolForm.emailPlaceholder")}
          value={formValues.email}
          onChange={handleChange}
          required
          className={inputClassName}
        />
      </div>

      <div>
        <label htmlFor={`${id}-city`} className={labelClassName}>
          {t("schoolForm.cityLabel")}
        </label>
        <input
          id={`${id}-city`}
          name="city"
          type="text"
          placeholder={t("schoolForm.cityPlaceholder")}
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
        {status === "submitting" ? t("schoolForm.submitting") : t("schoolForm.submit")}
      </button>

      {status === "error" && (
        <p role="alert" className="text-sm font-medium text-red-600">
          {t("schoolForm.error")}
        </p>
      )}
    </form>
  );
}
