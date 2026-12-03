import { useEffect, useState } from "react";
import { useTranslation } from "../../i18n";
import { formatClock, nextMinuteDelay, type ClockHourFormat } from "./model";
import "./HeaderClock.css";

/** The time in the open island's header. Ticks once a minute, and only while the island is open. */
export function HeaderClock({ active, hourFormat }: { active: boolean; hourFormat: ClockHourFormat }) {
  const [now, setNow] = useState(() => new Date());
  const t = useTranslation().settings.plugins.clockWeather;

  useEffect(() => {
    if (!active) return;
    let timer = 0;
    const update = () => {
      window.clearTimeout(timer);
      setNow(new Date());
      timer = window.setTimeout(update, nextMinuteDelay(Date.now()));
    };
    update();
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [active, hourFormat]);

  const time = formatClock(now, { hourFormat });

  return <time className="header-clock" aria-label={t.timeLabel(time)}>{time}</time>;
}
