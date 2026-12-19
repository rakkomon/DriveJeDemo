"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useLearningLanguage } from "@/lib/learning/LearningLanguageContext";
import LearningPager from "./LearningPager";
import styles from "./Bab2Practice.module.css";

// Preview practice remains separate from the published lesson bank.
export default function ChapterPractice({ content, chapter }) {
  const { t, language } = useLearningLanguage();
  const [view, setView] = useState("overview");
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const heading = useRef(null);
  const { lessons, questions } = content;
  const question = questions[index];
  const selected = answers[index];
  const answered = Object.keys(answers).length;
  const missed = questions.filter((q, i) => answers[i] !== q.correct);
  const score = questions.length - missed.length;
  const topicScores = Object.entries(questions.reduce((topics, q, i) => {
    const value = topics[q.topic] ?? { correct: 0, total: 0 };
    value.total++;
    if (answers[i] === q.correct) value.correct++;
    topics[q.topic] = value;
    return topics;
  }, {})).sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total);

  function move(nextView) {
    setView(nextView);
    focusHeading();
  }

  function focusHeading() {
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView?.({ block: "start" });
    });
  }

  function start(reset = false) {
    if (reset || answered === questions.length) {
      setIndex(0);
      setAnswers({});
    }
    move("quiz");
  }

  function choose(choice) {
    setAnswers(previous => previous[index] === undefined ? { ...previous, [index]: choice } : previous);
  }

  return (
    <div className={styles.practice} lang="ms">
      <header className={styles.head}>
        <div className={styles.shell}>
          <Link href="/learning/theory" className="inline-flex min-h-11 items-center text-sm font-bold underline" lang={language === "bm" ? "ms" : "en"}>{t("learning.theory.backToOverview")}</Link>
          <div><span className={styles.eyebrow}>Bab {chapter.number} · Teori KPP</span></div>
          <h1>{chapter.title}</h1>
          <div className={styles.rule} />
          <p className={styles.lede}>{chapter.description}</p>
          <p className={styles.note}>{chapter.preview && "Pratonton draf · Menunggu semakan pengajar · "}Latihan Bahasa Melayu · Soalan latihan, bukan soalan rasmi JPJ. Kemajuan disimpan sepanjang halaman ini dibuka sahaja.</p>
        </div>
      </header>
      <div className={`${styles.shell} ${styles.content}`}>
        {view === "overview" && <section>
          <h2 ref={heading} tabIndex={-1}>Apa yang akan dipelajari?</h2>
          <p className={styles.sub}>{chapter.intro}</p>
          <div className="mb-6 rounded-2xl border border-learning-border p-4">
            <h3 className="font-bold">Liputan pratonton · {topicScores.length} topik · {questions.length} soalan</h3>
            <p className="mt-1 text-sm">Fakta asas dan situasi praktikal. Set ini tetap supaya semua topik di bawah dicuba.</p>
            <ul className="mt-3 flex flex-wrap gap-2" aria-label="Topik dalam latihan">
              {topicScores.map(([topic, value]) => <li key={topic} className="rounded-xl bg-learning-surface-muted px-3 py-2 text-sm">{topic} · {value.total} soalan</li>)}
            </ul>
          </div>
          <div className={styles.map}>{lessons.map(lesson => <details key={lesson.title} className={styles.unit}>
            <summary>{lesson.title}</summary><div className={styles.body}><p>{lesson.body}</p></div>
          </details>)}</div>
          <button className={styles.cta} onClick={() => start()}>{answered > 0 && answered < questions.length ? "Sambung latihan →" : `Mula latihan · ${questions.length} soalan →`}</button>
        </section>}

        {view === "quiz" && <section>
          <div className={styles.track}>
            <div className={styles.road} role="progressbar" aria-label="Soalan dijawab" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={answered} aria-valuetext={`${answered} daripada ${questions.length} soalan dijawab`}>
              <div className={styles.done} style={{ width: `${answered / questions.length * 100}%` }} /><div className={styles.lane} /><div className={styles.flag} />
            </div>
            <div className={styles.meta}><span className={styles.counter}>Soalan {index + 1} daripada {questions.length}</span><span className={styles.chip}>{question.topic}</span></div>
          </div>
          <h2 ref={heading} tabIndex={-1} className={styles.qtext}>{question.question}</h2>
          <div className={styles.opts} role="group" aria-label="Pilihan jawapan">{question.options.map((option, choice) => {
            const state = selected === undefined ? undefined : choice === question.correct ? "right" : choice === selected ? "wrong" : undefined;
            return <button key={choice} className={styles.opt} disabled={selected !== undefined} aria-pressed={selected === choice} data-state={state} onClick={() => choose(choice)}>
              <span className={styles.key}>{String.fromCharCode(65 + choice)}</span><span>{option}{state && <strong className="mt-2 block text-xs">{state === "right" ? "Jawapan betul" : "Jawapan anda — belum tepat"}</strong>}</span>
            </button>;
          })}</div>
          {selected !== undefined && <div className={styles.fb} role="status"><p className={styles.verdict}>{selected === question.correct ? "Betul." : `Belum tepat — jawapannya ${String.fromCharCode(65 + question.correct)}.`}</p><p>{question.explanation}</p>{question.context.map((paragraph, p) => <p key={p} className="mt-2">{paragraph}</p>)}</div>}
          <div className={styles.actions}>
            {selected !== undefined && <button className={styles.cta} onClick={() => {
              if (index === questions.length - 1) move("results");
              else { setIndex(index + 1); focusHeading(); }
            }}>{index === questions.length - 1 ? "Lihat keputusan →" : "Soalan seterusnya →"}</button>}
            <button className={`${styles.cta} ${styles.ghost}`} onClick={() => move("overview")}>Kembali ke ringkasan</button>
          </div>
        </section>}

        {view === "results" && <section>
          <div className={styles.scoreboard}>
            <h2 ref={heading} tabIndex={-1} className={styles.eyebrow}>Keputusan latihan</h2>
            <div className={styles.big}>{score}</div><div className={styles.outof}>daripada {questions.length} soalan</div>
            <p className={styles.verdictline}>{score === questions.length ? "Semua soalan latihan ini dijawab dengan betul. Terus kukuhkan kefahaman melalui situasi lain." : "Mulakan dengan topik yang paling banyak tersilap. Baca ringkasan dan penerangan di bawah, kemudian cuba lagi."}</p>
          </div>
          <div className={styles.tally}>{[[score, "Jawapan betul"], [missed.length, "Perlu diulang kaji"]].map(([count, label]) => <div key={label} className={styles.tile}><div className={styles.n}>{count}</div><div className={styles.l}>{label}</div></div>)}</div>
          <h2>Pecahan mengikut topik</h2><p className={styles.sub}>Topik dengan skor rendah adalah bahagian yang perlu dibaca semula.</p>
          <div className={styles.topics}>{topicScores.map(([topic, value]) => <div key={topic} className={styles.trow}><span className={styles.tname}>{topic}</span><span className={styles.bar} aria-hidden="true"><i style={{ width: `${value.correct / value.total * 100}%` }} /></span><span className={styles.tnum}>{value.correct}/{value.total}</span></div>)}</div>
          {missed.length ? <><h2>Semak semula</h2><p className={styles.sub}>{missed.length} soalan yang tersilap, berserta penerangan lanjut untuk setiap satu.</p></> : <div className={styles.perfect}><h2>Tiada kesilapan</h2><p>Anda menjawab kesemua {questions.length} soalan dengan betul.</p></div>}
          {questions.map((q, i) => answers[i] === q.correct ? null : <article key={q.id} className={styles.review}>
            <span className={styles.chip}>{q.topic}</span><h3 className={styles.qhead}>{q.question}</h3>
            <div className={`${styles.ansrow} ${styles.mine}`}><b>Jawapan anda</b><span>{String.fromCharCode(65 + answers[i])}. {q.options[answers[i]]}</span></div>
            <div className={`${styles.ansrow} ${styles.real}`}><b>Jawapan betul</b><span>{String.fromCharCode(65 + q.correct)}. {q.options[q.correct]}</span></div>
            <div className={styles.context}><h4>Mengapa jawapan itu betul</h4><p>{q.explanation}</p>{q.context.map((paragraph, p) => <p key={p}>{paragraph}</p>)}</div>
          </article>)}
          <div className={styles.actions}><button className={styles.cta} onClick={() => start(true)}>Cuba semula</button><button className={`${styles.cta} ${styles.ghost}`} onClick={() => move("overview")}>Kembali ke ringkasan</button></div>
        </section>}
        <LearningPager label={t("learning.theory.title")} className="mt-10"
          previous={chapter.previous && { href: chapter.previous, label: t("learning.theory.previousChapter") }}
          next={chapter.next && { href: chapter.next, label: t("learning.theory.nextChapter") }} />
      </div>
    </div>
  );
}
