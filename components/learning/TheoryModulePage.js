"use client";

import Link from "next/link";
import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import { getLocalizedModule } from "@/lib/learning/learningContentService";
import { sectionCatalog } from "@/lib/learning/practiceBank/catalog";
import LearningPager from "./LearningPager";
import styles from "./Bab2Practice.module.css";

export default function TheoryModulePage({ module, notes, previousModule, nextModule }) {
  const { language, t } = useLearningLanguage();
  const localized = getLocalizedModule(module, language);
  return <div className={styles.practice} lang={language === "bm" ? "ms" : "en"}>
    <header className={styles.head}><div className={styles.shell}>
      <Link href="/learning/theory" className="inline-flex min-h-11 items-center text-sm font-bold underline">{t("learning.theory.backToOverview")}</Link>
      <div><span className={styles.eyebrow}>{t("learning.theory.chapter", { number: module.chapterNumber })} · {t("notes.title")}</span></div>
      <h1>{localized.displayTitle}</h1><div className={styles.rule} />
      <p className={styles.lede}>{t("notes.intro")}</p>
    </div></header>
    <div className={`${styles.shell} ${styles.content}`}>
      <section aria-labelledby="notes-heading"><h2 id="notes-heading">{t("notes.topics")}</h2>
        <div className="my-6 grid gap-4">{notes.lessons.map((lesson) => <details key={lesson.id} className="rounded-2xl border border-black/10 bg-white px-5 py-1 shadow-soft open:shadow-lift">
          <summary className="min-h-11 cursor-pointer py-3 font-bold">{lesson.title[language]}</summary>
          <p className="py-3 text-sm leading-7">{lesson.body[language]}</p>
        </details>)}</div>
      </section>
      <section aria-labelledby="related-practice"><h2 id="related-practice">{t("notes.practice")}</h2>
        <div className="mt-4 flex flex-wrap gap-3">{notes.related.map((id) => <Link key={id} href={`/learning/practice/${id}`} className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full border border-black/10 bg-white px-5 text-sm font-bold transition-[background-color,transform] duration-100 hover:bg-brand-yellow active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue">
          {t("practice.section", { section: id.toUpperCase() })} · {sectionCatalog.find((s) => s.id === id).title[language]}
        </Link>)}</div>
      </section>
      <LearningPager label={t("notes.title")} className="mt-10"
        previous={previousModule && { href: `/learning/theory/${previousModule.id}`, label: t("learning.theory.previousChapter") }}
        next={nextModule && { href: `/learning/theory/${nextModule.id}`, label: t("learning.theory.nextChapter") }} />
    </div>
  </div>;
}
