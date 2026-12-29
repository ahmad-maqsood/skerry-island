import { Cloud, CloudDrizzle, CloudFog, CloudHail, CloudLightning, CloudMoon, CloudRain, CloudRainWind, CloudSnow, CloudSun, Moon, Snowflake, Sun } from "lucide-react";
import { weatherCondition, type WeatherCondition } from "./model";

const ICONS = {
  clear: Sun, partlyCloudy: CloudSun, cloudy: Cloud, fog: CloudFog, drizzle: CloudDrizzle,
  rain: CloudRain, freezingRain: CloudHail, snow: Snowflake, showers: CloudRainWind,
  snowShowers: CloudSnow, thunderstorm: CloudLightning, unknown: Cloud,
} satisfies Record<WeatherCondition, typeof Sun>;
/** The two skies that show the sun have a moon at night. */
const NIGHT_ICONS: Partial<Record<WeatherCondition, typeof Sun>> = { clear: Moon, partlyCloudy: CloudMoon };
export function WeatherIcon({ code, size = 15, isDay = true }: { code: number; size?: number; isDay?: boolean }) {
  const condition = weatherCondition(code);
  const Icon = (isDay ? undefined : NIGHT_ICONS[condition]) ?? ICONS[condition];
  return <Icon size={size} strokeWidth={1.5} absoluteStrokeWidth aria-hidden="true" />;
}
