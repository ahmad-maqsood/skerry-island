pub mod forecast;

use reqwest::{redirect::Policy, Client};
use serde::{Deserialize, Serialize};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WeatherCity {
    name: String,
    latitude: f64,
    longitude: f64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CurrentWeather {
    temperature: f64,
    code: u8,
    observed_at: u64,
    fetched_at: u64,
}

#[derive(Deserialize)]
struct Geocoding {
    #[serde(default)]
    results: Vec<City>,
}
#[derive(Deserialize)]
struct City {
    name: String,
    latitude: f64,
    longitude: f64,
    admin1: Option<String>,
    country: Option<String>,
}
#[derive(Deserialize)]
struct Forecast {
    current: Observation,
}
#[derive(Deserialize)]
struct Observation {
    temperature_2m: f64,
    weather_code: u8,
    time: u64,
}

/// A place from OpenStreetMap's Nominatim search, which sends coordinates as text.
#[derive(Deserialize)]
struct OsmPlace {
    #[serde(default)]
    name: String,
    lat: String,
    lon: String,
    #[serde(default)]
    address: OsmAddress,
}
#[derive(Default, Deserialize)]
struct OsmAddress {
    state: Option<String>,
    country: Option<String>,
}

const MAX_CITIES: usize = 8;
/// Nominatim's usage policy asks every application to name itself.
const USER_AGENT: &str = concat!(
    "Skerry/",
    env!("CARGO_PKG_VERSION"),
    " (https://github.com/ahmad-maqsood/skerry-island)"
);

fn coordinates(latitude: f64, longitude: f64) -> Result<(), String> {
    if latitude.is_finite()
        && longitude.is_finite()
        && latitude.abs() <= 90.0
        && longitude.abs() <= 180.0
    {
        Ok(())
    } else {
        Err("Invalid weather coordinates.".into())
    }
}
fn client() -> Result<Client, String> {
    Client::builder()
        .timeout(Duration::from_secs(12))
        .redirect(Policy::none())
        .build()
        .map_err(|error| format!("Could not create weather request: {error}"))
}
async fn response(request: reqwest::RequestBuilder) -> Result<Vec<u8>, String> {
    let mut response = request
        .send()
        .await
        .map_err(|error| format!("Weather request failed: {error}"))?
        .error_for_status()
        .map_err(|error| format!("Weather service unavailable: {error}"))?;
    let mut data = Vec::new();
    while let Some(chunk) = response
        .chunk()
        .await
        .map_err(|error| format!("Could not read weather: {error}"))?
    {
        if data.len() + chunk.len() > 256 * 1024 {
            return Err("Weather response is too large.".into());
        }
        data.extend_from_slice(&chunk);
    }
    Ok(data)
}
/// The name shown for a place: "City · Region · Country", without blanks or repeats.
fn city(
    name: &str,
    region: Option<String>,
    country: Option<String>,
    latitude: f64,
    longitude: f64,
) -> Option<WeatherCity> {
    coordinates(latitude, longitude).ok()?;
    let mut names = vec![name.trim().to_string()];
    if names[0].is_empty() {
        return None;
    }
    for part in [region, country].into_iter().flatten() {
        let part = part.trim();
        if !part.is_empty() && !names.iter().any(|known| known == part) {
            names.push(part.to_string());
        }
    }
    Some(WeatherCity {
        name: names.join(" · "),
        latitude,
        longitude,
    })
}
fn cities(data: &[u8]) -> Result<Vec<WeatherCity>, String> {
    let result: Geocoding =
        serde_json::from_slice(data).map_err(|error| format!("Invalid city result: {error}"))?;
    Ok(result
        .results
        .into_iter()
        .filter_map(|found| {
            city(
                &found.name,
                found.admin1,
                found.country,
                found.latitude,
                found.longitude,
            )
        })
        .take(MAX_CITIES)
        .collect())
}
fn osm_cities(data: &[u8]) -> Result<Vec<WeatherCity>, String> {
    let places: Vec<OsmPlace> =
        serde_json::from_slice(data).map_err(|error| format!("Invalid city result: {error}"))?;
    Ok(places
        .into_iter()
        .filter_map(|place| {
            city(
                &place.name,
                place.address.state,
                place.address.country,
                place.lat.parse().ok()?,
                place.lon.parse().ok()?,
            )
        })
        .take(MAX_CITIES)
        .collect())
}
/// Whether one of the places is called exactly what was typed.
fn has_exact_name(list: &[WeatherCity], query: &str) -> bool {
    let query = query.to_lowercase();
    list.iter().any(|city| {
        city.name
            .split(" · ")
            .next()
            .unwrap_or_default()
            .to_lowercase()
            == query
    })
}
/// `first`, then whatever in `rest` is not about the same spot, up to the limit.
fn merged(mut first: Vec<WeatherCity>, rest: Vec<WeatherCity>) -> Vec<WeatherCity> {
    for city in rest {
        let known = first.iter().any(|other| {
            (other.latitude - city.latitude).abs() < 0.05
                && (other.longitude - city.longitude).abs() < 0.05
        });
        if !known {
            first.push(city);
        }
    }
    first.truncate(MAX_CITIES);
    first
}
fn reading(data: &[u8], fetched_at: u64) -> Result<CurrentWeather, String> {
    let result: Forecast =
        serde_json::from_slice(data).map_err(|error| format!("Invalid weather result: {error}"))?;
    let current = result.current;
    let observed_at = current
        .time
        .checked_mul(1000)
        .ok_or("Invalid weather time.")?;
    if !current.temperature_2m.is_finite()
        || current.temperature_2m.abs() > 150.0
        || observed_at == 0
    {
        return Err("Invalid weather observation.".into());
    }
    Ok(CurrentWeather {
        temperature: current.temperature_2m,
        code: current.weather_code,
        observed_at,
        fetched_at,
    })
}

#[tauri::command]
pub async fn search_weather_cities(
    name: String,
    language: String,
) -> Result<Vec<WeatherCity>, String> {
    let name = name.trim();
    if !(2..=100).contains(&name.chars().count()) {
        return Err("Enter a city name (2–100 characters).".into());
    }
    let language = if language == "zh" { "zh" } else { "en" };
    let listed = open_meteo_cities(name, language).await;
    if listed.as_ref().is_ok_and(|list| has_exact_name(list, name)) {
        return listed;
    }
    // Open-Meteo's list misses many smaller places, so OpenStreetMap is asked too.
    match (listed, openstreetmap_cities(name, language).await) {
        (Ok(listed), Ok(found)) => Ok(merged(found, listed)),
        (Ok(listed), Err(_)) => Ok(listed),
        (Err(_), Ok(found)) if !found.is_empty() => Ok(found),
        (Err(error), _) => Err(error),
    }
}
async fn open_meteo_cities(name: &str, language: &str) -> Result<Vec<WeatherCity>, String> {
    let mut url = reqwest::Url::parse("https://geocoding-api.open-meteo.com/v1/search")
        .map_err(|error| error.to_string())?;
    url.query_pairs_mut().extend_pairs([
        ("name", name),
        ("language", language),
        ("count", "8"),
        ("format", "json"),
    ]);
    let data = response(client()?.get(url)).await?;
    cities(&data)
}
/// Only ever runs for a search the user asked for, never while typing (Nominatim's policy).
async fn openstreetmap_cities(name: &str, language: &str) -> Result<Vec<WeatherCity>, String> {
    let mut url = reqwest::Url::parse("https://nominatim.openstreetmap.org/search")
        .map_err(|error| error.to_string())?;
    url.query_pairs_mut().extend_pairs([
        ("q", name),
        ("accept-language", language),
        ("limit", "8"),
        ("format", "jsonv2"),
        ("addressdetails", "1"),
        ("featureType", "settlement"),
    ]);
    let request = client()?
        .get(url)
        .header(reqwest::header::USER_AGENT, USER_AGENT);
    let data = response(request).await?;
    osm_cities(&data)
}
#[tauri::command]
pub async fn get_current_weather(latitude: f64, longitude: f64) -> Result<CurrentWeather, String> {
    coordinates(latitude, longitude)?;
    let mut url = reqwest::Url::parse("https://api.open-meteo.com/v1/forecast")
        .map_err(|error| error.to_string())?;
    url.query_pairs_mut().extend_pairs([
        ("latitude", latitude.to_string()),
        ("longitude", longitude.to_string()),
        ("current", "temperature_2m,weather_code".into()),
        ("temperature_unit", "celsius".into()),
        ("timeformat", "unixtime".into()),
    ]);
    let data = response(client()?.get(url)).await?;
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|error| error.to_string())?
        .as_millis() as u64;
    reading(&data, now)
}

macro_rules! tauri_commands {
    ($next:ident [$($done:tt)*] $($rest:tt)*) => {
        $next!([$($done)* crate::weather::search_weather_cities, crate::weather::get_current_weather, crate::weather::forecast::get_weather_forecast,] $($rest)*)
    };
}
pub(crate) use tauri_commands;

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn validates_coordinates() {
        assert!(coordinates(90.0, -180.0).is_ok());
        for (lat, lon) in [
            (91.0, 0.0),
            (0.0, 181.0),
            (f64::NAN, 0.0),
            (0.0, f64::INFINITY),
        ] {
            assert!(coordinates(lat, lon).is_err());
        }
    }
    #[test]
    fn parses_cities_and_empty_results() {
        assert!(cities(b"{}").unwrap().is_empty());
        let list = cities(br#"{"results":[{"name":"Beijing","latitude":39.9,"longitude":116.4,"admin1":"Beijing","country":"China"},{"name":"invalid","latitude":999,"longitude":0}]}"#).unwrap();
        assert_eq!(list.len(), 1);
        assert_eq!(list[0].name, "Beijing · China");
        assert!(cities(b"not json").is_err());
    }
    #[test]
    fn parses_openstreetmap_places_and_merges_them() {
        let found = osm_cities(br#"[{"name":"Sample Town","lat":"10.5","lon":"20.5","address":{"state":"Region","country":"Land"}},{"name":"bad","lat":"x","lon":"0"}]"#).unwrap();
        assert_eq!(found.len(), 1);
        assert_eq!(found[0].name, "Sample Town · Region · Land");
        assert!(has_exact_name(&found, "sample town"));
        assert!(!has_exact_name(&found, "sample"));
        let again = osm_cities(br#"[{"name":"Sample Town","lat":"10.51","lon":"20.49"}]"#).unwrap();
        assert_eq!(merged(found, again).len(), 1);
    }
    #[test]
    fn observation_uses_service_time_in_milliseconds() {
        let current = reading(
            br#"{"current":{"temperature_2m":-2.5,"weather_code":71,"time":1795089600}}"#,
            1795089700000,
        )
        .unwrap();
        assert_eq!(current.temperature, -2.5);
        assert_eq!(current.code, 71);
        assert_eq!(current.observed_at, 1795089600000);
        assert_eq!(current.fetched_at, 1795089700000);
        assert!(reading(
            br#"{"current":{"temperature_2m":999,"weather_code":0,"time":1}}"#,
            1
        )
        .is_err());
        assert!(reading(br#"{"current":{"weather_code":0,"time":1}}"#, 1).is_err());
    }
}
