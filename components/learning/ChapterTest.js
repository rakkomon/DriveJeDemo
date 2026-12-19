"use client";

import { useState } from "react";
import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import { evaluatePublishedQuestion, getPublishedQuestions } from "@/lib/learning/learningContentService";
import SourceCitation from "./SourceCitation";

export default function ChapterTest({ moduleId }) {
  const { language, t } = useLearningLanguage();
  const [questions, setQuestions] = useState([]);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState(null);
  const [score, setScore] = useState(0);
  const [complete, setComplete] = useState(false);
  const available = getPublishedQuestions().filter(question => question.moduleId === moduleId);
  const question = questions[index];
  const localized = (record, field) => record[`${field}${language === "bm" ? "BM" : "EN"}`];
  const buttonClass = "min-h-11 rounded-full border border-black/15 bg-white px-5 py-3 text-sm font-bold text-brand-black shadow-soft transition-[background-color,transform] duration-100 hover:bg-brand-cream active:scale-[0.98] disabled:opacity-40";

  function start() {
    const pool = [...available];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    setQuestions(pool.slice(0, 10));
    setIndex(0);
    setAnswer(null);
    setScore(0);
    setComplete(false);
  }

  function select(id) {
    if (answer !== null) return;
    const result = evaluatePublishedQuestion(question, id);
    setAnswer(id);
    if (result.isCorrect) setScore(value => value + 1);
  }

  return (
    <section className="mt-8 rounded-3xl border border-black/10 bg-brand-paper p-5 md:p-7" aria-label={t("learning.test.title")}>
      <h2 className="font-display text-2xl font-extrabold">{t("learning.test.title")}</h2>
      <p className="mt-2 text-sm leading-6 text-learning-text-muted">{t("learning.test.intro")}</p>
      {available.length < 10 ? <p role="status" className="mt-4 text-sm">{t("learning.test.pending")}</p> : complete ? (
        <div className="mt-5" role="status">
          <p className="text-xl font-bold">{t("learning.test.score", { score, total: questions.length })}</p>
          <p className="mt-2">{t(score / questions.length >= 0.8 ? "learning.test.ready" : "learning.test.revise")}</p>
          <button className={`${buttonClass} mt-4`} onClick={start}>{t("learning.test.retry")}</button>
        </div>
      ) : !question ? (
        <button className={`${buttonClass} mt-4`} onClick={start}>{t("learning.test.start")}</button>
      ) : (
        <div className="mt-5">
          <p className="text-sm font-bold" aria-live="polite">{t("learning.test.position", { number: index + 1, total: questions.length })}</p>
          <fieldset className="mt-3">
            <legend className="font-bold">{localized(question, "question")}</legend>
            <div className="mt-4 grid gap-3">
              {question.options.map(option => (
                <button key={option.id} type="button" disabled={answer !== null} aria-pressed={answer === option.id} onClick={() => select(option.id)}
                  className={`min-h-11 rounded-2xl border border-black/10 p-3 text-left text-sm ${answer === option.id ? "border-brand-black bg-brand-yellow-lighter text-learning-text" : "bg-white text-learning-text hover:bg-brand-cream"}`}>
                  {localized(option, "label")}
                </button>
              ))}
            </div>
          </fieldset>
          {answer !== null && (
            <div className="mt-5">
              <div role="status">
                <p className="font-bold">{t(answer === question.correctAnswerId ? "learning.test.correct" : "learning.test.incorrect")}</p>
                <p className="mt-2 text-sm">{t("learning.test.answer", { answer: localized(question.options.find(option => option.id === question.correctAnswerId), "label") })}</p>
                <p className="mt-2 text-sm leading-6">{localized(question, "explanation")}</p>
              </div>
              <SourceCitation {...question} />
              <button className={`${buttonClass} mt-4`} onClick={() => {
                if (index + 1 === questions.length) setComplete(true);
                else { setIndex(value => value + 1); setAnswer(null); }
              }}>{t(index + 1 === questions.length ? "learning.test.finish" : "learning.test.next")}</button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
