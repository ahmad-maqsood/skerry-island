import { useEffect, useRef, useState } from "react";
import { SettingsGroup } from "../../components/settings/SettingsGroup";
import { SettingsToggleRow } from "../../components/settings/SettingsToggleRow";
import { SettingsRow } from "../../components/settings/SettingsRow";
import { SettingsSelect } from "../../components/settings/SettingsSelect";
import { SettingsInput } from "../../components/settings/SettingsInput";
import { SettingsLinkButton } from "../../components/settings/SettingsLinkButton";
import { useLocale, useTranslation } from "../../i18n";
import { searchWeatherCities } from "./api";
import { setClockWeatherSettings, useClockWeather } from "./useClockWeather";
import { forgetPillExtra } from "../../lib/pillExtraMemory";
import type { ClockHourFormat, TemperatureUnit, WeatherLocation, WindUnit } from "./model";
import "./ClockWeatherSettingsGroup.css";

/** `onClockShown` runs when the time is switched on, so the page can turn the pixel cat off. */
export function ClockWeatherSettingsGroup({ onClockShown }: { onClockShown?: () => void }) {
  const { settings } = useClockWeather();
  const t = useTranslation().settings.plugins.clockWeather;
  const { locale } = useLocale();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<WeatherLocation[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "empty" | "error">("idle");
  const revision = useRef(0);
  useEffect(() => () => { revision.current += 1; }, []);

  const search = async () => {
    const token = ++revision.current;
    setResults([]);
    setStatus("loading");
    try {
      const cities = await searchWeatherCities(query.trim(), locale);
      if (token !== revision.current) return;
      setResults(cities);
      setStatus(cities.length ? "idle" : "empty");
    } catch {
      if (token === revision.current) setStatus("error");
    }
  };

  const hourOptions: { value: ClockHourFormat; label: string }[] = [
    { value: "auto", label: t.hourFormatAuto },
    { value: "12h", label: t.hourFormat12 },
    { value: "24h", label: t.hourFormat24 },
  ];

  const temperatureOptions: { value: TemperatureUnit; label: string }[] = [
    { value: "celsius", label: t.celsius },
    { value: "fahrenheit", label: t.fahrenheit },
  ];
  const windOptions: { value: WindUnit; label: string }[] = [
    { value: "kmh", label: t.kmh },
    { value: "mph", label: t.mph },
  ];

  return (
    <SettingsGroup title={t.title} footer={t.privacy}>
      <SettingsToggleRow
        title={t.showClock}
        checked={settings.showClock}
        onChange={(showClock) => {
          setClockWeatherSettings({ ...settings, showClock });
          if (showClock) onClockShown?.();
        }}
      />
      <SettingsToggleRow
        title={t.showExpandedClock}
        checked={settings.showExpandedClock}
        onChange={(showExpandedClock) => setClockWeatherSettings({ ...settings, showExpandedClock })}
      />
      {(settings.showClock || settings.showExpandedClock) && (
        <>
          <SettingsRow title={t.hourFormat}>
            <SettingsSelect
              value={settings.hourFormat}
              options={hourOptions}
              ariaLabel={t.hourFormat}
              onChange={(hourFormat) => setClockWeatherSettings({ ...settings, hourFormat })}
            />
          </SettingsRow>
          <SettingsToggleRow
            title={t.showSeconds}
            checked={settings.showSeconds}
            onChange={(showSeconds) => setClockWeatherSettings({ ...settings, showSeconds })}
          />
          <SettingsToggleRow
            title={t.showDateOnHover}
            checked={settings.showDateOnHover}
            onChange={(showDateOnHover) => setClockWeatherSettings({ ...settings, showDateOnHover })}
          />
        </>
      )}
      <SettingsToggleRow
        title={t.showWeather}
        checked={settings.showWeather}
        onChange={(showWeather) => { forgetPillExtra("weather"); setClockWeatherSettings({ ...settings, showWeather }); }}
      />
      {/* Offered with the weather off too: the Weather tab shows this city. */}
      <SettingsRow
        title={t.city}
        description={settings.location?.name ?? t.chooseCity}
        control={
          <SettingsLinkButton
            disabled={query.trim().length < 2 || status === "loading"}
            onClick={() => { void search(); }}
          >
            {t.search}
          </SettingsLinkButton>
        }
      >
        <SettingsInput
          aria-label={t.city}
          placeholder={t.cityPlaceholder}
          value={query}
          maxLength={100}
          onChange={(event) => {
            revision.current += 1;
            setQuery(event.target.value);
            setResults([]);
            setStatus("idle");
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            event.preventDefault();
            event.stopPropagation();
            if (query.trim().length >= 2 && status !== "loading") void search();
          }}
        />
        <p className="clock-weather-settings__status" role="status" aria-live="polite">
          {status === "loading" ? t.searching : status === "empty" ? t.noCities : status === "error" ? t.searchFailed : ""}
        </p>
        {results.length > 0 && (
          <ul className="clock-weather-settings__cities">
            {results.map((city) => (
              <li key={`${city.latitude}/${city.longitude}`}>
                <button
                  type="button"
                  onClick={() => {
                    revision.current += 1;
                    setClockWeatherSettings({ ...settings, location: city });
                    setQuery("");
                    setResults([]);
                    setStatus("idle");
                  }}
                >
                  {city.name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </SettingsRow>
      <SettingsRow title={t.temperatureUnit}>
        <SettingsSelect
          value={settings.temperatureUnit}
          options={temperatureOptions}
          ariaLabel={t.temperatureUnit}
          onChange={(temperatureUnit) => setClockWeatherSettings({ ...settings, temperatureUnit })}
        />
      </SettingsRow>
      <SettingsRow title={t.windUnit}>
        <SettingsSelect
          value={settings.windUnit}
          options={windOptions}
          ariaLabel={t.windUnit}
          onChange={(windUnit) => setClockWeatherSettings({ ...settings, windUnit })}
        />
      </SettingsRow>
    </SettingsGroup>
  );
}
