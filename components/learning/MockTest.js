"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import { drawMock, mockConfig, breakdown, scoreAttempt } from "@/lib/learning/practiceBank/attempt";
import PracticeQuestion from "./PracticeQuestion";
import PracticeResults, { ResultsBreakdown } from "./PracticeResults";
import styles from "./Bab2Practice.module.css";
import extra from "./SectionPractice.module.css";

export default function MockTest({ sections }) {
  const { language, t } = useLearningLanguage();
  const [view, setView] = useState("intro");
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [flags, setFlags] = useState({});
  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState(mockConfig.durationSeconds);
  const [confirm, setConfirm] = useState(false);
  const [expired, setExpired] = useState(false);
  const deadline = useRef(null);
  const heading = useRef(null);
  function focus() { requestAnimationFrame(() => { heading.current?.focus({ preventScroll: true }); heading.current?.scrollIntoView?.({ block: "start" }); }); }
  function start() {
    setQuestions(drawMock(sections)); setAnswers({}); setFlags({}); setIndex(0); setConfirm(false); setExpired(false);
    setRemaining(mockConfig.durationSeconds); deadline.current = Date.now() + mockConfig.durationSeconds * 1000;
    setView("test"); focus();
  }
  useEffect(() => {
    if (view !== "test") return;
    function tick() {
      const seconds = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      setRemaining(seconds);
      if (seconds === 0) { setExpired(true); setConfirm(false); setView("results"); focus(); }
    }
    tick();
    const timer = setInterval(tick, 1000);
    // Recheck on return from a background tab; do not rely on interval frequency.
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", tick); };
  }, [view]);
  const q = questions[index];
  const totalAnswered = Object.keys(answers).length;
  const sectionScores = breakdown(questions, answers, "section");
  function move(i) { setIndex(i); focus(); }
  return <div className={`${styles.practice} ${extra.mock}`} lang={language === "bm" ? "ms" : "en"}>
    <header className={styles.head}><div className={styles.shell}>
      <Link href="/learning" className={extra.link}>{t("learning.common.back")}</Link>
      <h1>{t("mock.title")}</h1><div className={styles.rule} /><p className={styles.lede}>{t("mock.intro")}</p><p className={styles.note}>{t("mock.notice")}</p>
    </div></header>
    <div className={`${styles.shell} ${styles.content}`}>
      {view === "intro" && <button className={styles.cta} onClick={start}>{t("mock.start")}</button>}
      {view === "test" && <section>
        <div className={extra.timer}><span>{t("mock.time")}</span><output role="timer" aria-label={t("mock.time")}>{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}</output></div>
        <p className={styles.sub}>{t("practice.answered", { count: totalAnswered, total: questions.length })}</p>
        <details><summary className="flex min-h-11 cursor-pointer items-center font-bold">{t("mock.grid")}</summary>
          <div className={extra.grid}>{questions.map((question, i) => <button key={question.id} aria-current={i === index ? "true" : undefined} data-answered={answers[question.id] !== undefined} data-flagged={Boolean(flags[question.id])} aria-label={t("mock.jump", { number: i + 1, status: `${t(answers[question.id] !== undefined ? "mock.answered" : "mock.unanswered")}${flags[question.id] ? ` · ${t("mock.flagged")}` : ""}` })} onClick={() => move(i)}>{i + 1}{flags[question.id] ? " ⚑" : ""}</button>)}</div>
        </details>
        <div className={styles.meta}><span className={styles.counter}>{t("practice.position", { number: index + 1, total: questions.length })}</span><span className={styles.chip}>{t("practice.section", { section: q.section })}</span></div>
        <PracticeQuestion question={q} selected={answers[q.id]} headingRef={heading} onChoose={id => { if (Date.now() < deadline.current) setAnswers(previous => ({ ...previous, [q.id]: id })); }} />
        <button className={`${styles.cta} ${styles.ghost}`} aria-pressed={Boolean(flags[q.id])} onClick={() => setFlags(previous => ({ ...previous, [q.id]: !previous[q.id] }))}>{t(flags[q.id] ? "mock.unflag" : "mock.flag")}</button>
        <div className={styles.actions}>
          <button className={`${styles.cta} ${styles.ghost}`} disabled={index === 0} onClick={() => move(index - 1)}>{t("mock.previous")}</button>
          {index < questions.length - 1 && <button className={styles.cta} onClick={() => move(index + 1)}>{t("mock.next")}</button>}
          <button className={styles.cta} onClick={() => setConfirm(true)}>{t("mock.submit")}</button>
        </div>
        {confirm && <div className={extra.confirmation} role="alertdialog" aria-labelledby="submit-title" aria-describedby="submit-detail" onKeyDown={event => { if (event.key === "Escape") setConfirm(false); }}>
          <h2 id="submit-title">{t("mock.confirm")}</h2><p id="submit-detail">{t("mock.confirmDetail", { count: questions.length - totalAnswered })}</p>
          <div className={styles.actions}><button autoFocus className={styles.cta} onClick={() => { setConfirm(false); setView("results"); focus(); }}>{t("mock.confirmSubmit")}</button><button className={`${styles.cta} ${styles.ghost}`} onClick={() => setConfirm(false)}>{t("mock.cancel")}</button></div>
        </div>}
      </section>}
      {view === "results" && <section>
        {expired && <p role="status" className={styles.sub}>{t("mock.expired")}</p>}
        <PracticeResults questions={questions} answers={answers} headingRef={heading} title={t("mock.results")} outcome={t(scoreAttempt(questions, answers) >= mockConfig.passScore ? "mock.pass" : "mock.fail")}>
          <h2>{t("mock.sections")}</h2><ResultsBreakdown rows={sectionScores} sections />
        </PracticeResults>
        <div className={styles.actions}><button className={styles.cta} onClick={start}>{t("mock.retry")}</button><Link className={extra.link} href={`/learning/practice/${sectionScores[0][0].toLowerCase()}`}>{t("mock.weakest")}</Link></div>
      </section>}
    </div>
  </div>;
}
