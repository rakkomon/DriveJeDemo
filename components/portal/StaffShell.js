"use client";
import PortalIcon from "./PortalIcon";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { STAFF_NAVIGATION, navActive } from "@/lib/portal/staffNavigation";
import { useStaff, useStaffCopy } from "@/lib/portal/StaffContext";
import { Button, IconButton } from "./ui";

function LanguageToggle({ t, language, setLanguage, toggleLanguage }) {
  return <div role="group" aria-label={t("languageGroup")} className="inline-flex rounded-full border border-black/15 bg-white p-[3px]">{[["en", "EN"], ["bm", "BM"]].map(([code, label]) => <button key={code} type="button" aria-pressed={language === code} onClick={() => setLanguage ? setLanguage(code) : language !== code && toggleLanguage()} className={`min-h-[30px] rounded-full px-3.5 text-xs font-extrabold ${language === code ? "bg-black text-brand-yellow" : ""}`}>{label}</button>)}</div>;
}
const initials = name => String(name || "?").split(/\s+/).map(p => p[0]).join("").slice(0, 2).toUpperCase();

export default function StaffShell({ children }) {
  const auth = useStaff(), { t, language, setLanguage, toggleLanguage } = useStaffCopy();
  const pathname = usePathname(), router = useRouter(); const [menu, setMenu] = useState(false);
  const publicPage = pathname.startsWith("/portal/sign-in") || pathname.startsWith("/portal/invite/");
  useEffect(() => {
    if (!publicPage && auth.status === "signedOut") router.replace("/portal/sign-in");
    if (pathname === "/portal/sign-in" && auth.status === "signedIn") router.replace("/portal");
  }, [auth.status, pathname, publicPage, router]);
  const languageButton = <LanguageToggle t={t} language={language} setLanguage={setLanguage} toggleLanguage={toggleLanguage} />;
  const brand = <Link href="/portal"><Image src="/logo-horizontal.png" alt="DriveJe!" width={145} height={35} priority /></Link>;
  if (publicPage) return <div className="min-h-screen bg-brand-paper"><header className="flex items-center justify-between border-b border-black/10 bg-brand-yellow px-6 py-5">{brand}{languageButton}</header><main className="mx-auto max-w-xl px-6 py-14">{children}</main></div>;
  if (auth.status !== "signedIn") return <div className="min-h-screen bg-brand-paper"><header className="flex items-center justify-between border-b border-black/10 bg-brand-yellow px-6 py-5">{brand}{languageButton}</header><main className="mx-auto max-w-xl p-8"><p role={auth.status === "loading" ? "status" : "alert"}>{t(auth.status === "loading" ? "loading" : auth.status === "unconfigured" ? "unconfigured" : auth.status === "notStaff" ? "restricted" : auth.errorKey || "error")}</p>{auth.user && <div className="mt-6"><Button onClick={() => auth.signOut()}>{t("signOut")}</Button></div>}</main></div>;
  const nav = STAFF_NAVIGATION[auth.member.role] || [];
  const schools = auth.member.schools || [];
  const today = new Date().toLocaleDateString(language === "bm" ? "ms-MY" : "en-MY", { timeZone: "Asia/Kuala_Lumpur", weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return <div className="portal-shell min-h-screen bg-brand-paper lg:grid lg:grid-cols-[224px_minmax(0,1fr)]">
    {menu && <button type="button" className="fixed inset-0 z-30 bg-black/40 lg:hidden" aria-label={t("menu")} onClick={() => setMenu(false)} />}
    <aside className={`${menu ? "fixed inset-y-0 left-0 flex" : "hidden"} z-40 w-[224px] flex-col overflow-y-auto border-r border-black/10 bg-white px-[18px] py-5 lg:sticky lg:top-0 lg:flex lg:h-screen`}>
      <div className="px-2">{brand}<p className="mt-2 text-xs font-medium text-brand-muted">{t("portal")}</p></div>
      <nav aria-label={t("navigation")} className="my-6 grid gap-1">{nav.filter(([, , enabled]) => enabled).map(([key, href]) => <Link key={key} href={href} onClick={() => setMenu(false)} aria-current={navActive(pathname, href) ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-colors no-underline ${navActive(pathname, href) ? "bg-brand-yellow text-black" : "text-black hover:bg-brand-cream"}`}><PortalIcon name={key} />{t(key)}</Link>)}</nav>
      <div className="mt-auto border-t border-black/10 px-2 pt-5"><div className="flex items-center gap-2.5"><span aria-hidden="true" className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full bg-brand-cream text-xs font-extrabold">{initials(auth.member.name)}</span><div className="min-w-0"><p className="break-words text-[13px] font-bold">{auth.member.name}</p><p className="text-[11px] text-brand-muted">{t(auth.member.role)}</p></div></div><div className="mt-3"><Button size="sm" variant="secondary" onClick={() => auth.signOut()}>{t("signOut")}</Button></div></div>
    </aside>
    <div className="min-w-0">
      <header className="flex items-center justify-between gap-3 border-b border-black/10 bg-white px-5 py-3.5 lg:px-8">
        <div className="flex min-w-0 items-center gap-3"><IconButton className="lg:hidden" label={t("menu")} aria-expanded={menu} onClick={() => setMenu(!menu)}>☰</IconButton>
          <div className="min-w-0">
            {schools.length > 1 ? <select aria-label={t("switchSchool")} className="max-w-[310px] rounded-full border border-black/15 bg-brand-paper py-2.5 pl-4 pr-9 text-[13px] font-bold" value={auth.member.schoolId} onChange={e => auth.switchSchool(e.target.value)}>{schools.map(s => <option key={s.schoolId} value={s.schoolId}>{s.name}</option>)}</select> : <div className="flex items-center gap-3"><PortalIcon name="school" /><p className="truncate text-sm font-semibold">{auth.member.schoolName}</p></div>}</div></div>
        <div className="flex items-center gap-4"><span className="hidden text-xs text-brand-muted md:inline">{today}</span>{languageButton}<span aria-hidden="true" className="hidden sm:grid h-[34px] w-[34px] place-items-center rounded-full bg-brand-cream text-xs font-extrabold">{initials(auth.member.name)}</span></div>
      </header>
      <main key={auth.member.schoolId} className="mx-auto max-w-[1550px] px-5 py-7 lg:px-8">{children}</main>
    </div>
  </div>;
}
