import { Children, cloneElement } from "react";

// The 1px gap between cells shows the grid's background, which is what draws the hairlines.
const TONES = {
  soft: "border-black/10 bg-black/10 shadow-soft",
  yellow: "border-brand-yellow bg-brand-yellow",
};

export default function HairlineCardGrid({
  as: Tag = "div",
  tone,
  gridClassName,
  spanLastOnOddAt,
  className = "",
  children,
}) {
  const items = Children.toArray(children);
  const isOdd = items.length % 2 !== 0;

  const renderedItems =
    spanLastOnOddAt && isOdd
      ? items.map((child, index) =>
          index === items.length - 1
            ? cloneElement(child, {
                className: `${child.props.className ?? ""} ${spanLastOnOddAt}:col-span-2`.trim(),
              })
            : child
        )
      : items;

  return (
    <Tag
      className={`grid gap-px overflow-hidden rounded-3xl border ${TONES[tone]} ${gridClassName} ${className}`.trim()}
    >
      {renderedItems}
    </Tag>
  );
}
