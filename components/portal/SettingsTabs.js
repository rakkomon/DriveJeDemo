"use client";
import { usePathname } from "next/navigation";
import { SETTINGS_TABS } from "@/lib/portal/staffNavigation";
import { useStaff, useStaffCopy } from "@/lib/portal/StaffContext";
import { PillTabs } from "./ui";

// Staff, Vehicles and Hours are Settings sub-pages, shown as pill tabs above whichever one is open.
export default function SettingsTabs() {
  const { t } = useStaffCopy(), pathname = usePathname(), auth = useStaff();
  if (auth?.member?.role !== "schoolAdmin") return null;
  const tabs = SETTINGS_TABS.map(([key, href]) => ({ key: href, label: t(key), href }));
  return <PillTabs label={t("settingsSections")} tabs={tabs} value={pathname.replace(/\/$/, "")} />;
}
