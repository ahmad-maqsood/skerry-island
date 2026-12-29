//! The Weather tab's forecast: now, the next hours and the coming days, from Open-Meteo.
use super::{client, coordinates, response};
use serde::{Deserialize, Serialize};
use std::time::{SystemTime, UNIX_EPOCH};

const HOURS: usize = 12;
const DAYS: usize = 6;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WeatherForecast {
    /// Seconds the place's clock is ahead of UTC, so its hours are shown in its own time.
    utc_offset_seconds: i32,
    fetched_at: u64,
    current: CurrentConditions,
    hours: Vec<Hour>,
    days: Vec<Day>,
}
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CurrentConditions {
    temperature: f64,
    feels_like: f64,
    humidity: f64,
    wind_kmh: f64,
    code: u8,
    is_day: bool,
}
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Hour {
    time: u64,
    temperature: f64,
    code: u8,
    rain_chance: Option<f64>,
    is_day: bool,
}
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Day {
    time: u64,
    code: u8,
    high: f64,
    low: f64,
    rain_chance: Option<f64>,
    sunrise: Option<u64>,
    sunset: Option<u64>,
}

#[derive(Deserialize)]
struct Reply {
    utc_offset_seconds: i32,
    current: ReplyCurrent,
    hourly: ReplyHourly,
    daily: ReplyDaily,
}
#[derive(Deserialize)]
struct ReplyCurrent {
    temperature_2m: f64,
    apparent_temperature: f64,
    relative_humidity_2m: f64,
    wind_speed_10m: f64,
    weather_code: u8,
    is_day: u8,
}
/// Open-Meteo sends one list per value; a value it has no forecast for is null.
#[derive(Deserialize)]
struct ReplyHourly {
    time: Vec<u64>,
    temperature_2m: Vec<Option<f64>>,
    weather_code: Vec<Option<u8>>,
    precipitation_probability: Vec<Option<f64>>,
    is_day: Vec<Option<u8>>,
}
#[derive(Deserialize)]
struct ReplyDaily {
    time: Vec<u64>,
    weather_code: Vec<Option<u8>>,
    temperature_2m_max: Vec<Option<f64>>,
    temperature_2m_min: Vec<Option<f64>>,
    precipitation_probability_max: Vec<Option<f64>>,
    sunrise: Vec<Option<u64>>,
    sunset: Vec<Option<u64>>,
}

fn milliseconds(seconds: u64) -> Option<u64> {
    seconds.checked_mul(1000)
}
fn at<T: Copy>(list: &[Option<T>], index: usize) -> Option<T> {
    list.get(index).copied().flatten()
}
fn forecast(data: &[u8], fetched_at: u64) -> Result<WeatherForecast, String> {
    let reply: Reply = serde_json::from_slice(data)
        .map_err(|error| format!("Invalid forecast result: {error}"))?;
    let Reply {
        utc_offset_seconds,
        current,
        hourly,
        daily,
    } = reply;
    // An hour or day without its main values is left out rather than shown as zero.
    let hours = hourly
        .time
        .iter()
        .enumerate()
        .filter_map(|(index, &time)| {
            Some(Hour {
                time: milliseconds(time)?,
                temperature: at(&hourly.temperature_2m, index)?,
                code: at(&hourly.weather_code, index)?,
                rain_chance: at(&hourly.precipitation_probability, index),
                is_day: at(&hourly.is_day, index) != Some(0),
            })
        })
        .take(HOURS)
        .collect();
    let days: Vec<Day> = daily
        .time
        .iter()
        .enumerate()
        .filter_map(|(index, &time)| {
            Some(Day {
                time: milliseconds(time)?,
                code: at(&daily.weather_code, index)?,
                high: at(&daily.temperature_2m_max, index)?,
                low: at(&daily.temperature_2m_min, index)?,
                rain_chance: at(&daily.precipitation_probability_max, index),
                sunrise: at(&daily.sunrise, index).and_then(milliseconds),
                sunset: at(&daily.sunset, index).and_then(milliseconds),
            })
        })
        .take(DAYS)
        .collect();
    if days.is_empty() {
        return Err("The forecast has no days.".into());
    }
    Ok(WeatherForecast {
        utc_offset_seconds,
        fetched_at,
        current: CurrentConditions {
            temperature: current.temperature_2m,
            feels_like: current.apparent_temperature,
            humidity: current.relative_humidity_2m,
            wind_kmh: current.wind_speed_10m,
            code: current.weather_code,
            is_day: current.is_day != 0,
        },
        hours,
        days,
    })
}

#[tauri::command]
pub async fn get_weather_forecast(
    latitude: f64,
    longitude: f64,
) -> Result<WeatherForecast, String> {
    coordinates(latitude, longitude)?;
    let mut url = reqwest::Url::parse("https://api.open-meteo.com/v1/forecast")
        .map_err(|error| error.to_string())?;
    url.query_pairs_mut().extend_pairs([
        ("latitude", latitude.to_string()),
        ("longitude", longitude.to_string()),
        (
            "current",
            "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day".into(),
        ),
        (
            "hourly",
            "temperature_2m,weather_code,precipitation_probability,is_day".into(),
        ),
        (
            "daily",
            "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset".into(),
        ),
        ("forecast_hours", HOURS.to_string()),
        ("forecast_days", DAYS.to_string()),
        ("timezone", "auto".into()),
        ("temperature_unit", "celsius".into()),
        ("wind_speed_unit", "kmh".into()),
        ("timeformat", "unixtime".into()),
    ]);
    let data = response(client()?.get(url)).await?;
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|error| error.to_string())?
        .as_millis() as u64;
    forecast(&data, now)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn parses_a_forecast_and_skips_incomplete_entries() {
        let data = br#"{"utc_offset_seconds":18000,
            "current":{"temperature_2m":5.0,"apparent_temperature":3.0,"relative_humidity_2m":80,"wind_speed_10m":7.5,"weather_code":0,"is_day":1},
            "hourly":{"time":[3600,7200],"temperature_2m":[5.0,null],"weather_code":[0,1],"precipitation_probability":[null,10],"is_day":[0,1]},
            "daily":{"time":[0],"weather_code":[3],"temperature_2m_max":[20.0],"temperature_2m_min":[6.0],"precipitation_probability_max":[5],"sunrise":[100],"sunset":[null]}}"#;
        let result = forecast(data, 42).unwrap();
        assert_eq!(result.hours.len(), 1);
        assert_eq!(result.hours[0].time, 3_600_000);
        assert!(!result.hours[0].is_day);
        assert_eq!(result.days[0].sunrise, Some(100_000));
        assert_eq!(result.days[0].sunset, None);
        assert!(forecast(b"{}", 1).is_err());
    }
}
