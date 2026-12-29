import type { ReactNode } from "react";
import { Droplets, MapPin, RotateCw, Sunrise, Sunset, Umbrella, Wind } from "lucide-react";
import { useTranslation } from "../../i18n";
import { hourLabel, rangeBar, timeLabel, upcomingHours, usableForecast, weekdayLabel } from "./forecast";
import { formatTemperature, formatWind, weatherCondition } from "./model";
import { useClockWeather } from "./useClockWeather";
import { useForecast } from "./useForecast";
import { WeatherIcon } from "./WeatherIcon";
import "./WeatherPanel.css";

const HOURS_SHOWN = 8;
const DAYS_SHOWN = 5;
/** Below this a chance of rain is not worth a line. */
const RAIN_WORTH_SHOWING = 20;

/** Which sky the card is painted with. */
function sky(code: number, isDay: boolean): string {
  const condition = weatherCondition(code);
  if (condition === "clear" || condition === "partlyCloudy") return isDay ? "sunny" : "night";
  if (condition === "snow" || condition === "snowShowers") return "snow";
  if (condition === "thunderstorm") return "storm";
  if (condition === "cloudy" || condition === "fog" || condition === "unknown") return "cloudy";
  return "rain";
}

/** An icon in its sky's colour: a gold sun, blue rain. */
function SkyIcon({ code, isDay = true, size }: { code: number; isDay?: boolean; size: number }) {
  return <span className={`weather-icon weather-icon--${sky(code, isDay)}`}><WeatherIcon code={code} size={size} isDay={isDay} /></span>;
}

/**
 * The Weather tab: now on a card tinted like the sky, the coming days beside it and the next hours
 * underneath, for the city chosen for the collapsed island.
 */
export function WeatherPanel({ active, onChooseCity }: { active: boolean; onChooseCity: () => void }): ReactNode {
  const text = useTranslation().settings.plugins.clockWeather;
  const { location, hourFormat, temperatureUnit, windUnit } = useClockWeather().settings;
  const { forecast: fetched, failed, retry } = useForecast(location, active);
  const now = Date.now();
  const forecast = usableForecast(fetched, now);

  if (!location || !forecast) {
    return (
      <div className="weather-panel weather-panel--empty">
        <p role="status">{!location ? text.chooseCity : failed ? text.forecast.failed : text.forecast.loading}</p>
        {(!location || failed) && (
          <button className="weather-panel__action" type="button" onClick={location ? retry : onChooseCity}>
            {location ? text.forecast.tryAgain : text.forecast.chooseButton}
          </button>
        )}
      </div>
    );
  }

  const { current, utcOffsetSeconds: offset } = forecast;
  const days = forecast.days.slice(0, DAYS_SHOWN);
  const today = days[0]!;
  const degrees = (celsius: number) => formatTemperature(celsius, temperatureUnit);
  const hours = upcomingHours(forecast.hours, now, HOURS_SHOWN);
  // The next of the two the sun still has to do today; after sunset, this morning's time stands in for tomorrow's.
  const nextSun = today.sunrise !== null && now < today.sunrise ? { icon: Sunrise, time: today.sunrise, label: text.forecast.sunrise }
    : today.sunset !== null && now < today.sunset ? { icon: Sunset, time: today.sunset, label: text.forecast.sunset }
    : forecast.days[1]?.sunrise != null ? { icon: Sunrise, time: forecast.days[1].sunrise, label: text.forecast.sunrise }
    : null;
  const details = [
    { icon: Droplets, label: text.forecast.humidity, value: `${Math.round(current.humidity)}%` },
    { icon: Wind, label: text.forecast.wind, value: formatWind(current.windKmh, windUnit) },
    { icon: Umbrella, label: text.forecast.rain, value: today.rainChance === null ? "-" : `${Math.round(today.rainChance)}%` },
    ...(nextSun ? [{ icon: nextSun.icon, label: nextSun.label, value: timeLabel(nextSun.time, offset, hourFormat) }] : []),
  ];
  const [city] = location.name.split(" · ");

  return (
    <div className="weather-panel">
      <section className={`weather-now weather-now--${sky(current.code, current.isDay)}`}>
        <p className="weather-now__city" title={location.name}>
          <MapPin size={11} strokeWidth={2.4} aria-hidden="true" />
          <span>{city}</span>
          {failed && (
            <button className="weather-now__stale" type="button" title={text.forecast.tryAgain} onClick={retry}>
              {text.forecast.updated(Math.floor((now - forecast.fetchedAt) / 60_000))}
              <RotateCw size={10} strokeWidth={2.4} aria-hidden="true" />
            </button>
          )}
        </p>
        <div className="weather-now__main">
          <span className="weather-now__temperature">{degrees(current.temperature)}</span>
          <SkyIcon code={current.code} isDay={current.isDay} size={40} />
        </div>
        <p className="weather-now__condition">{text.conditions[weatherCondition(current.code)]}</p>
        <p className="weather-now__range">
          {text.forecast.summary(degrees(today.high), degrees(today.low), degrees(current.feelsLike))}
        </p>
        <dl className="weather-now__details">
          {details.map(({ icon: Icon, label, value }) => (
            <div key={label} title={label}>
              <dt><Icon size={12} strokeWidth={2} aria-hidden="true" /><span className="weather-panel__hidden">{label}</span></dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <ul className="weather-days" aria-label={text.forecast.days}>
        {days.map((day, index) => {
          const bar = rangeBar(day, days);
          return (
            <li key={day.time} title={text.conditions[weatherCondition(day.code)]}>
              <span className="weather-days__name">{index === 0 ? text.forecast.today : weekdayLabel(day.time, offset)}</span>
              <SkyIcon code={day.code} size={15} />
              <span className="weather-days__low">{degrees(day.low)}</span>
              <span className="weather-days__track" aria-hidden="true">
                <span style={{ left: `${bar.left}%`, width: `${bar.width}%` }} />
              </span>
              <span className="weather-days__high">{degrees(day.high)}</span>
            </li>
          );
        })}
      </ul>

      <ol className="weather-hours" aria-label={text.forecast.hours}>
        {hours.map((hour, index) => (
          <li key={hour.time} title={text.conditions[weatherCondition(hour.code)]}>
            <span className="weather-hours__time">{index === 0 ? text.forecast.now : hourLabel(hour.time, offset, hourFormat)}</span>
            <SkyIcon code={hour.code} isDay={hour.isDay} size={17} />
            <span className="weather-hours__temperature">{degrees(hour.temperature)}</span>
            <span className="weather-hours__rain">
              {hour.rainChance !== null && hour.rainChance >= RAIN_WORTH_SHOWING ? `${Math.round(hour.rainChance)}%` : ""}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
