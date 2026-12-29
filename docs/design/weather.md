# Weather

The Weather tab (2026-12-29, user request) shows the forecast for the city chosen for the collapsed island (Settings -> Collapsed island -> Clock & Weather), whether or not the weather is shown on the collapsed island itself.

- **Now**: a card tinted like the sky (sunny, night, cloudy, rain, snow, storm) with the city, temperature, condition, today's high and low, the feels-like temperature, humidity, wind, chance of rain and the next sunrise or sunset.
- **Coming days**: five days, each with a bar from its low to its high on the same scale.
- **Next hours**: eight hours, with a chance of rain where it is 20% or more.
- Clicking the weather on the collapsed island opens the tab (with the tab off, it opens the island as before).
- With no city chosen the tab offers to choose one. A failed request is retried and offers "Try again".
- Settings: General -> Island tabs -> Weather. The tab sits after Controls; for an existing saved order it joins at the end.
- Code: `features/weather/` (WeatherPanel.tsx, useForecast.ts, forecast.ts), `src-tauri/src/weather/forecast.rs`.
