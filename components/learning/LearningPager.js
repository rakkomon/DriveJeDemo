import Link from "next/link";
import LearningIcon from "./LearningIcon";

export default function LearningPager({ previous, next, label, className = "", accentNext = false }) {
  return <nav aria-label={label} className={`mt-6 grid gap-3 sm:grid-cols-2 ${className}`}>
    {[previous, next].map((item, index) => {
      if (!item) return <span key={index} className="hidden sm:block" />;
      const Component = item.href ? Link : "button";
      return <Component key={index} {...(item.href ? { href: item.href } : { type: "button", onClick: item.onClick, disabled: item.disabled })}
        className={`flex min-h-12 min-w-0 items-center gap-2 rounded-full border border-learning-border px-5 py-3 text-sm font-bold transition-[background-color,transform] duration-100 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-blue disabled:cursor-not-allowed disabled:opacity-35 ${index === 0 ? "justify-start bg-white text-learning-text hover:bg-brand-yellow-lighter" : accentNext ? "justify-end bg-white text-brand-black shadow-soft hover:bg-brand-cream" : "justify-end bg-brand-yellow text-brand-black shadow-soft hover:bg-brand-yellow-light"}`}>
        {index === 0 && <LearningIcon name="arrowLeft" size={18} className="shrink-0" />}
        <span>{item.label}</span>
        {index === 1 && <LearningIcon name="arrowRight" size={18} className="shrink-0" />}
      </Component>;
    })}
  </nav>;
}
