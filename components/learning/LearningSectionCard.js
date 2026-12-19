import Link from "next/link";
import LearningIcon from "./LearningIcon";
import LearningStatusBadge from "./LearningStatusBadge";

export default function LearningSectionCard({
  href,
  icon,
  title,
  description,
  status,
  cta,
}) {
  return (
    <article className="group flex h-full flex-col rounded-[24px] border border-black/10 bg-white p-5 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift md:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-yellow text-brand-black">
          <LearningIcon name={icon} size={20} />
        </div>
        <LearningStatusBadge status={status} />
      </div>
      <h2 className="mt-5 font-display text-xl font-extrabold text-learning-text">{title}</h2>
      <p className="mt-2 flex-1 text-sm leading-6 text-learning-text-muted">{description}</p>
      <Link
        href={href}
        className="mt-5 inline-flex min-h-11 w-fit items-center gap-2 rounded-full border border-black/10 bg-white px-5 text-sm font-bold transition-[background-color,transform] duration-100 hover:bg-brand-yellow active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
      >
        {cta}
        <LearningIcon name="arrowRight" size={18} />
      </Link>
    </article>
  );
}
