"use client";
import { useStaff, useStaffCopy } from "@/lib/portal/StaffContext";
import { Card, Notice, PageHeader, StatusChip } from "./ui";

// Honest status only: there are no switches because none of these can be turned on or off from the portal yet.
const ITEMS = [
  ["autoInvite", "active"], ["autoClassPlacement", "active"], ["autoScheduleMatch", "active"], ["autoTimetable", "withYou"], ["autoNudge", "manual"], ["autoPaymentReminder", "manual"], ["autoVoid", "policy"], ["autoLdl", "today"],
];
const TONES = { active: "dark", manual: "yellow", today: "plain", policy: "orange", withYou: "orange" };
export default function AutomationsPage() {
  const auth = useStaff(), { t } = useStaffCopy();
  if (auth.member?.role !== "schoolAdmin") return <p role="alert">{t("schoolAdminRequired")}</p>;
  return <section className="grid gap-5">
    <PageHeader eyebrow={t("autoEyebrow")} title={t("autoTitle")} description={t("autoIntro")} />
    <Notice title={t("autoHumans")}>{t("autoHumansBody")}</Notice>
    <Card>{ITEMS.map(([key, status]) => <div key={key} className="grid gap-4 border-b border-black/10 py-5 first:pt-0 last:border-0 last:pb-0 sm:grid-cols-[1fr_auto]"><div><h3 className="mb-1.5 text-[13px] font-bold">{t(key)}</h3><p className="text-xs text-brand-muted">{t(key + "Body")}</p></div><div><StatusChip tone={TONES[status]}>{t("autoStatus_" + status)}</StatusChip></div></div>)}</Card>
  </section>;
}
