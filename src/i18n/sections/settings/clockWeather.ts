export type ClockWeatherText = {
  title: string;
  showClock: string; showExpandedClock: string; showWeather: string; city: string; chooseCity: string; cityPlaceholder: string;
  hourFormat: string; hourFormatAuto: string; hourFormat12: string; hourFormat24: string;
  showSeconds: string; showDateOnHover: string;
  temperatureUnit: string; celsius: string; fahrenheit: string; windUnit: string; kmh: string; mph: string;
  search: string; searching: string; noCities: string; searchFailed: string; privacy: string;
  timeLabel: (time: string) => string;
  weatherLabel: (city: string, condition: string, temperature: string) => string;
  forecast: {
    loading: string; failed: string; tryAgain: string; chooseButton: string;
    today: string; now: string; days: string; hours: string;
    updated: (minutes: number) => string;
    humidity: string; wind: string; rain: string; sunrise: string; sunset: string;
    summary: (high: string, low: string, feelsLike: string) => string;
  };
  conditions: Record<"clear" | "partlyCloudy" | "cloudy" | "fog" | "drizzle" | "rain" | "freezingRain" | "snow" | "showers" | "snowShowers" | "thunderstorm" | "unknown", string>;
};
export const en: ClockWeatherText = {
  title: "Clock & Weather",
  showClock: "Show time on the island", showExpandedClock: "Show time in the open island", showWeather: "Show weather on the island", city: "Weather location",
  hourFormat: "Time format", hourFormatAuto: "Regional default (system)", hourFormat12: "12-hour", hourFormat24: "24-hour",
  showSeconds: "Show seconds", showDateOnHover: "Show date on hover",
  temperatureUnit: "Temperature", celsius: "Celsius (°C)", fahrenheit: "Fahrenheit (°F)", windUnit: "Wind speed", kmh: "km/h", mph: "mph",
  chooseCity: "Choose a city to show weather", cityPlaceholder: "Enter a city name", search: "Search", searching: "Searching cities…",
  noCities: "No cities found. Try another name.", searchFailed: "City search is unavailable. Please try again later.",
  privacy: "Weather by Open-Meteo, refreshed every 30 minutes. City search also uses OpenStreetMap (© OpenStreetMap contributors). No automatic location.",
  timeLabel: (time) => `Current time ${time}`,
  weatherLabel: (city, condition, temperature) => `${city} · ${condition} · ${temperature}`,
  forecast: {
    loading: "Loading the forecast…", failed: "The forecast is unavailable. Check your connection.", tryAgain: "Try again",
    chooseButton: "Choose a city", today: "Today", now: "Now", days: "Coming days", hours: "Next hours",
    updated: (minutes) => (minutes < 60 ? `${minutes} min old` : `${Math.floor(minutes / 60)} h old`),
    humidity: "Humidity", wind: "Wind", rain: "Chance of rain today", sunrise: "Sunrise", sunset: "Sunset",
    summary: (high, low, feelsLike) => `H ${high} · L ${low} · Feels ${feelsLike}`,
  },
  conditions: { clear: "Clear", partlyCloudy: "Partly cloudy", cloudy: "Overcast", fog: "Fog", drizzle: "Drizzle",
    rain: "Rain", freezingRain: "Freezing rain", snow: "Snow", showers: "Rain showers", snowShowers: "Snow showers", thunderstorm: "Thunderstorm", unknown: "Weather" },
};
