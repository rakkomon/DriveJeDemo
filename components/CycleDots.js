export default function CycleDots({
  count,
  activeIndex,
  testIdPrefix,
  activeClassName,
  inactiveClassName,
}) {
  return (
    <div className="flex justify-center gap-1.5">
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          data-testid={`${testIdPrefix}-${i}`}
          role="presentation"
          aria-current={i === activeIndex ? "true" : "false"}
          className={`h-1.5 w-1.5 rounded-full transition-colors ${
            i === activeIndex ? activeClassName : inactiveClassName
          }`}
        />
      ))}
    </div>
  );
}
