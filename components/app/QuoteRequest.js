"use client";

import { useId, useState } from "react";
import { useAppLanguage } from "@/lib/app/AppLanguageContext";
import { useOptionalAuth } from "@/lib/app/AuthContext";
import { LICENCE_CHOICES } from "@/lib/app/matching";
import { sendQuoteRequest } from "@/lib/app/quoteRequests";
import { inputClassName, labelClassName, primaryButtonClassName } from "./BookingForm";

export default function QuoteRequest({ school, send = sendQuoteRequest }) {
  const { t } = useAppLanguage();
  const auth = useOptionalAuth();
  const id = useId();
  const [fields, setFields] = useState({
    name: auth?.profile?.fullName ?? "",
    contact: auth?.profile?.phone || auth?.user?.email || "",
    licenceClass: "D",
    message: "",
  });
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState(null);

  const update = (key) => (event) => setFields((previous) => ({ ...previous, [key]: event.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    if (!fields.name.trim() || !fields.contact.trim()) {
      setError("quote.error.required");
      return;
    }
    setStatus("sending");
    try {
      await send({
        schoolId: school.id,
        name: fields.name.trim(),
        contact: fields.contact.trim(),
        licenceClass: fields.licenceClass,
        message: fields.message.trim(),
        uid: auth?.status === "signedIn" ? auth.user.uid : null,
      });
      setStatus("sent");
    } catch {
      setStatus("idle");
      setError("quote.error");
    }
  }

  if (status === "sent") {
    return (
      <div role="status">
        <h3 className="font-display text-2xl font-extrabold">{t("quote.sent.title")}</h3>
        <p className="mt-2 leading-7">{t("quote.sent.body", { school: school.name })}</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <h3 className="font-display text-2xl font-extrabold">{t("quote.title")}</h3>
      <div>
        <label htmlFor={`${id}-name`} className={labelClassName}>{t("quote.name")}</label>
        <input id={`${id}-name`} autoComplete="name" value={fields.name} onChange={update("name")} className={inputClassName} />
      </div>
      <div>
        <label htmlFor={`${id}-contact`} className={labelClassName}>{t("quote.contact")}</label>
        <input id={`${id}-contact`} autoComplete="tel" value={fields.contact} onChange={update("contact")} className={inputClassName} />
      </div>
      <div>
        <label htmlFor={`${id}-licence`} className={labelClassName}>{t("quote.licence")}</label>
        <select id={`${id}-licence`} value={fields.licenceClass} onChange={update("licenceClass")} className={inputClassName}>
          {LICENCE_CHOICES.map((choice) => (
            <option key={choice} value={choice}>{t(`licence.${choice}`)}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${id}-message`} className={labelClassName}>{t("quote.message")}</label>
        <textarea id={`${id}-message`} rows={3} maxLength={1000} value={fields.message} onChange={update("message")} className={inputClassName} />
      </div>
      <button type="submit" disabled={status === "sending"} className={primaryButtonClassName}>
        {status === "sending" ? t("quote.sending") : t("quote.send")}
      </button>
      {error && <p role="alert" className="text-sm font-medium text-red-600">{t(error)}</p>}
    </form>
  );
}
