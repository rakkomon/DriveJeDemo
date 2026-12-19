export default function LearningPageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
      <div className="max-w-3xl">
        {eyebrow && (
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-learning-text-muted">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-learning-text md:text-5xl">
          {title}
        </h1>
        {description && (
          <p className="mt-3 max-w-2xl text-base leading-7 text-learning-text-muted md:text-lg">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

