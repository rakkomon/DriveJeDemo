"use client";
import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import styles from "./Bab2Practice.module.css";
import extra from "./SectionPractice.module.css";

export function QuestionImage({ image, option }) {
  const { language, t } = useLearningLanguage();
  if (!image) return null;
  if (!image.src) return image.required ? <span className={extra.placeholder}>{t("practice.missingImage")}</span> : null;
  return <img className={option ? extra.optionImage : extra.questionImage} src={image.src} alt={image.alt?.[language] || t(option ? "practice.optionImage" : "practice.image", { option })} />;
}

export default function PracticeQuestion({ question, selected, onChoose, feedback = false, headingRef }) {
  const { language, t } = useLearningLanguage();
  const answered = selected !== undefined;
  return <>
    <h2 ref={headingRef} tabIndex={-1} className={styles.qtext}>{question.prompt[language]}</h2>
    <QuestionImage image={question.image} />
    <div className={styles.opts} role="group" aria-label={t("practice.choices")}>
      {question.options.map(option => {
        const state = feedback && answered ? option.id === question.correctOptionId ? "right" : option.id === selected ? "wrong" : undefined : undefined;
        return <button key={option.id} className={`${styles.opt} ${extra.choice}`} disabled={feedback && answered} aria-pressed={selected === option.id} data-state={state} onClick={() => onChoose(option.id)}>
          <span className={styles.key}>{option.id.toUpperCase()}</span>
          <span className={extra.optionBody}>
            {question.format === "meaning_to_image" ? <QuestionImage image={option.image} option={option.id.toUpperCase()} /> : <>{option[language]}<QuestionImage image={option.image} option={option.id.toUpperCase()} /></>}
            {state && <strong className={extra.answerLabel}>{t(state === "right" ? "practice.correctAnswer" : "practice.wrongAnswer")}</strong>}
          </span>
        </button>;
      })}
    </div>
    {feedback && answered && <div className={styles.fb} role="status">
      <p className={styles.verdict}>{selected === question.correctOptionId ? t("practice.correct") : t("practice.incorrect", { answer: question.correctOptionId.toUpperCase() })}</p>
      <p>{question.explanation[language]}</p>
    </div>}
  </>;
}
