import LearningIcon from "./LearningIcon";

export default function LearningEmptyState({ title, detail, icon = "shield", action }) {
  return (
    <div className="rounded-[24px] border border-black/10 bg-white p-6 text-center shadow-soft md:p-8">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-yellow-lighter text-learning-text">
        <LearningIcon name={icon} />
      </div>
      <h2 className="mt-4 font-display text-xl font-extrabold text-learning-text">{title}</h2>
      <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-learning-text-muted">{detail}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

