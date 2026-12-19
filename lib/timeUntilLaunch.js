const MS_PER_SECOND = 1000;
const MS_PER_MINUTE = 60 * MS_PER_SECOND;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const MS_PER_DAY = 24 * MS_PER_HOUR;

export function timeUntilLaunch(target, now) {
  const msRemaining = Math.max(0, target.getTime() - now.getTime());

  return {
    days: Math.floor(msRemaining / MS_PER_DAY),
    hours: Math.floor((msRemaining % MS_PER_DAY) / MS_PER_HOUR),
    minutes: Math.floor((msRemaining % MS_PER_HOUR) / MS_PER_MINUTE),
    seconds: Math.floor((msRemaining % MS_PER_MINUTE) / MS_PER_SECOND),
  };
}
