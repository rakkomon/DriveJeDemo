"use client";
import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import { breakdown, scoreAttempt } from "@/lib/learning/practiceBank/attempt";
import { topicLabels } from "@/lib/learning/practiceBank/catalog";
import { QuestionImage } from "./PracticeQuestion";
import styles from "./Bab2Practice.module.css";

export function ResultsBreakdown({ rows, sections = false }) {
  const { language, t } = useLearningLanguage();
  return <div className={styles.topics}>{rows.map(([key, value]) => <div key={key} className={styles.trow}>
    <span className={styles.tname}>{sections ? t("practice.section", { section: key }) : topicLabels[key][language]}</span>
    <span className={styles.bar} aria-hidden="true"><i style={{ width: `${value.correct / value.total * 100}%` }} /></span>
    <span className={styles.tnum}>{value.correct}/{value.total}</span>
  </div>)}</div>;
}

export default function PracticeResults({ questions, answers, headingRef, title, outcome, children }) {
  const { language, t } = useLearningLanguage();
  const score = scoreAttempt(questions, answers);
  const missed = questions.filter(q => answers[q.id] !== q.correctOptionId);
  function answer(q, id) {
    const option = q.options.find(o => o.id === id);
    return option ? <span>{option.id.toUpperCase()}. {option[language]}<QuestionImage image={option.image} option={option.id.toUpperCase()} /></span> : <span>{t("practice.unanswered")}</span>;
  }
  return <>
    <div className={styles.scoreboard}>
      <h2 ref={headingRef} tabIndex={-1} className={styles.eyebrow}>{title || t("practice.results")}</h2>
      <div className={styles.big} data-testid="attempt-score">{score}</div>
      <div className={styles.outof}>{t("practice.outOf", { total: questions.length })}</div>
      {outcome && <p className={styles.verdictline}>{outcome}</p>}
    </div>
    <div className={styles.tally}>{[[score, "practice.correctCount"], [missed.length, "practice.missedCount"]].map(([value, key]) => <div key={key} className={styles.tile}><div className={styles.n}>{value}</div><div className={styles.l}>{t(key)}</div></div>)}</div>
    {children}
    <h2>{t("practice.topics")}</h2><p className={styles.sub}>{t("practice.topicHelp")}</p>
    <ResultsBreakdown rows={breakdown(questions, answers)} />
    <h2>{t("practice.review")}</h2><p className={styles.sub}>{missed.length ? t("practice.reviewCount", { count: missed.length }) : t("practice.perfect")}</p>
    {missed.map(q => <article key={q.id} className={styles.review}>
      <span className={styles.chip}>{topicLabels[q.topic][language]}</span><h3 className={styles.qhead}>{q.prompt[language]}</h3>
      <QuestionImage image={q.image} />
      <div className={`${styles.ansrow} ${styles.mine}`}><b>{t("practice.yourAnswer")}</b>{answer(q, answers[q.id])}</div>
      <div className={`${styles.ansrow} ${styles.real}`}><b>{t("practice.correctAnswer")}</b>{answer(q, q.correctOptionId)}</div>
      <div className={styles.context}><h4>{t("practice.why")}</h4><p>{q.explanation[language]}</p></div>
    </article>)}
  </>;
}
