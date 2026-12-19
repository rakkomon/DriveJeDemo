"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import { topicLabels } from "@/lib/learning/practiceBank/catalog";
import { breakdown } from "@/lib/learning/practiceBank/attempt";
import LearningPager from "./LearningPager";
import PracticeQuestion from "./PracticeQuestion";
import PracticeResults from "./PracticeResults";
import styles from "./Bab2Practice.module.css";

export default function SectionPractice({ section }) {
  const { language, t } = useLearningLanguage();
  const [view, setView] = useState("overview");
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const heading = useRef(null);
  const { questions } = section;
  const question = questions[index];
  const answered = Object.keys(answers).length;
  const adjacent = ["a", "b", "c"].indexOf(section.id);
  function focus() { requestAnimationFrame(() => { heading.current?.focus({ preventScroll: true }); heading.current?.scrollIntoView?.({ block: "start" }); }); }
  function start(reset = false) {
    if (reset || answered === questions.length) { setIndex(0); setAnswers({}); }
    setView("quiz"); focus();
  }
  return <div className={styles.practice} lang={language === "bm" ? "ms" : "en"}>
    <header className={styles.head}><div className={styles.shell}>
      <Link href="/learning" className="inline-flex min-h-11 items-center text-sm font-bold underline">{t("learning.common.back")}</Link>
      <div><span className={styles.eyebrow}>{t("practice.section", { section: section.section })}</span></div>
      <h1>{section.title[language]}</h1><div className={styles.rule} />
      <p className={styles.lede}>{section.description[language]}</p><p className={styles.note}>{t("practice.notice")}</p>
    </div></header>
    <div className={`${styles.shell} ${styles.content}`}>
      {view === "overview" && <section>
        <h2 ref={heading} tabIndex={-1}>{t("practice.overview")}</h2><p className={styles.sub}>{t("practice.intro")}</p>
        <div className={styles.map}>{breakdown(questions, {}).map(([topic, value]) => <div className={styles.unit} key={topic}><div className="flex flex-wrap items-center justify-between gap-3 p-5"><strong>{topicLabels[topic][language]}</strong><span>{t(value.total === 1 ? "practice.singleCount" : "practice.count", { count: value.total })}</span></div></div>)}</div>
        <button className={styles.cta} onClick={() => start()}>{answered > 0 && answered < questions.length ? t("practice.resume") : t("practice.start", { count: questions.length })}</button>
      </section>}
      {view === "quiz" && <section>
        <div className={styles.track}>
          <div className={styles.road} role="progressbar" aria-label={t("practice.answered", { count: answered, total: questions.length })} aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={answered}><div className={styles.done} style={{ width: `${answered / questions.length * 100}%` }} /><div className={styles.lane} /><div className={styles.flag} /></div>
          <div className={styles.meta}><span className={styles.counter}>{t("practice.position", { number: index + 1, total: questions.length })}</span><span className={styles.chip}>{topicLabels[question.topic][language]}</span></div>
        </div>
        <PracticeQuestion question={question} selected={answers[question.id]} headingRef={heading} feedback onChoose={id => setAnswers(previous => previous[question.id] === undefined ? { ...previous, [question.id]: id } : previous)} />
        <div className={styles.actions}>
          {answers[question.id] !== undefined && <button className={styles.cta} onClick={() => { if (index === questions.length - 1) setView("results"); else setIndex(index + 1); focus(); }}>{t(index === questions.length - 1 ? "practice.finish" : "practice.next")}</button>}
          <button className={`${styles.cta} ${styles.ghost}`} onClick={() => { setView("overview"); focus(); }}>{t("practice.back")}</button>
        </div>
      </section>}
      {view === "results" && <section>
        <PracticeResults questions={questions} answers={answers} headingRef={heading} />
        <div className={styles.actions}><button className={styles.cta} onClick={() => start(true)}>{t("practice.retry")}</button><button className={`${styles.cta} ${styles.ghost}`} onClick={() => { setView("overview"); focus(); }}>{t("practice.back")}</button></div>
      </section>}
      <LearningPager label={t("practice.nav")} className="mt-10" previous={adjacent > 0 && { href: `/learning/practice/${["a", "b", "c"][adjacent - 1]}`, label: t("practice.previousSection") }} next={adjacent < 2 && { href: `/learning/practice/${["a", "b", "c"][adjacent + 1]}`, label: t("practice.nextSection") }} />
    </div>
  </div>;
}
