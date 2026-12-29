import type { ButtonHTMLAttributes } from "react";
import { useTranslation } from "../../i18n";
import { formatTemperature, weatherCondition, type TemperatureUnit, type WeatherLocation, type WeatherReading } from "./model";
import { WeatherIcon } from "./WeatherIcon";
import "./CollapsedWeather.css";

export function CollapsedWeather({ location, reading, unit, button }: {
  location: WeatherLocation;
  reading: WeatherReading;
  unit: TemperatureUnit;
  /** Makes the reading a button; without it, it is only shown. */
  button?: ButtonHTMLAttributes<HTMLButtonElement>;
}) {
  const t = useTranslation().settings.plugins.clockWeather;
  const label = t.weatherLabel(location.name, t.conditions[weatherCondition(reading.code)], `${formatTemperature(reading.temperature, unit)}${unit === "fahrenheit" ? "F" : "C"}`);
  const content = <><WeatherIcon code={reading.code} /><span>{formatTemperature(reading.temperature, unit)}</span></>;
  return button
    ? <button {...button} type="button" className="collapsed-weather collapsed-weather--button" aria-label={label} title={label}>{content}</button>
    : <span className="collapsed-weather" aria-label={label} title={label}>{content}</span>;
}
