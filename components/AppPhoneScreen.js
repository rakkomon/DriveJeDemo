import PhoneBezel from "./PhoneBezel";
import CycleDots from "./CycleDots";

export default function AppPhoneScreen({
  screens,
  index,
  testIdPrefix,
  dotActiveClassName = "bg-brand-black",
  dotInactiveClassName = "bg-brand-black/20",
  captionClassName = "text-brand-black/70",
  size = "default",
}) {
  const { Mock: ActiveScreen, caption } = screens[index];

  return (
    <div>
      <PhoneBezel size={size}>
        <div key={index} className="motion-safe:animate-[fade-in_400ms_ease-out]">
          <ActiveScreen />
        </div>
      </PhoneBezel>
      {caption && (
        <p className={`mt-4 min-h-[2.5em] text-center text-sm font-semibold ${captionClassName}`}>
          {caption}
        </p>
      )}
      {screens.length > 1 && (
        <div className="mt-2">
          <CycleDots
            count={screens.length}
            activeIndex={index}
            testIdPrefix={testIdPrefix}
            activeClassName={dotActiveClassName}
            inactiveClassName={dotInactiveClassName}
          />
        </div>
      )}
    </div>
  );
}
