import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import "./EarthquakeMap.css";

const userIcon = new L.Icon({
  iconUrl: "https://cdn-icons-png.flaticon.com/512/149/149060.png",
  iconSize: [35, 35],
});

const getColorByMagnitude = (mag) => {
  if (mag < 3) return "#00e676";
  if (mag < 5) return "#ffeb3b";
  if (mag < 7) return "#ff9100";
  return "#ff1744";
};

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const ChangeView = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (center) map.flyTo(center, zoom, { animate: true, duration: 2 });
  }, [center, zoom, map]);
  return null;
};

const EarthquakeMap = () => {
  const [earthquakes, setEarthquakes] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [search, setSearch] = useState("");
  const [radius, setRadius] = useState(500);
  const [statusMsg, setStatusMsg] = useState("");
  const [error, setError] = useState("");
  const [center, setCenter] = useState([20, 0]);
  const [zoom, setZoom] = useState(2);
  const mapRef = useRef(null);

  // Fetch earthquake data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(
          "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson"
        );
        setEarthquakes(res.data.features);
        setFiltered(res.data.features);
      } catch {
        setError("Failed to load earthquake data.");
      }
    };
    fetchData();
  }, []);

  // Get user location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setUserLocation([latitude, longitude]);
          setCenter([latitude, longitude]);
          setZoom(5);
        },
        () => setError("Unable to access your location.")
      );
    } else setError("Geolocation not supported.");
  }, []);

  // Search location
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!search.trim()) {
      setStatusMsg("Please enter a location.");
      return;
    }

    try {
      setStatusMsg("Searching location...");
      const response = await axios.get(
        "https://nominatim.openstreetmap.org/search",
        {
          params: { q: search, format: "json", limit: 1 },
          headers: {
            "User-Agent": "EarthquakeVisualizerApp/1.0",
            "Accept-Language": "en",
          },
        }
      );

      if (!response.data.length) {
        setStatusMsg("Location not found.");
        return;
      }

      const { lat, lon, display_name } = response.data[0];
      const latitude = parseFloat(lat);
      const longitude = parseFloat(lon);
      setCenter([latitude, longitude]);
      setZoom(7);

      const nearby = earthquakes.filter((eq) => {
        const [eqLon, eqLat] = eq.geometry.coordinates;
        return haversine(latitude, longitude, eqLat, eqLon) <= radius;
      });

      setFiltered(nearby);
      setStatusMsg(
        nearby.length > 0
          ? `${nearby.length} earthquakes near "${display_name}"`
          : `No earthquakes near "${display_name}".`
      );
    } catch (err) {
      console.error(err);
      setError("Search failed. Try again.");
    }
  };

  const resetMap = () => {
    setFiltered(earthquakes);
    setSearch("");
    setRadius(500);
    setStatusMsg("");
    setCenter([20, 0]);
    setZoom(2);
  };

  return (
    <div className="map-wrapper">
      <div className="map-overlay">
        <h2>🛰 Earthquake Visualizer</h2>
        <form onSubmit={handleSearch} className="search-form">
          <input
            type="text"
            placeholder="Search location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <input
            type="number"
            value={radius}
            onChange={(e) => setRadius(e.target.value)}
            min="100"
            max="5000"
            className="radius-input"
          />
          <button type="submit" className="search-btn">Search</button>
          <button type="button" className="reset-btn" onClick={resetMap}>
            Reset
          </button>
        </form>
        {statusMsg && <p className="info">{statusMsg}</p>}
        {error && <p className="error">{error}</p>}
      </div>

      <div className="map-border">
        <MapContainer
          center={center}
          zoom={zoom}
          whenCreated={(map) => (mapRef.current = map)}
          className="map-container"
        >
          <ChangeView center={center} zoom={zoom} />
          <TileLayer
            attribution='&copy; Esri & OpenStreetMap'
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          />

          {userLocation && (
            <Marker position={userLocation} icon={userIcon}>
              <Popup><strong>Your Location</strong></Popup>
            </Marker>
          )}

          {filtered.map((eq) => {
            const [lon, lat, depth] = eq.geometry.coordinates;
            const { mag, place, time } = eq.properties;
            const color = getColorByMagnitude(mag);
            return (
              <CircleMarker
                key={eq.id}
                center={[lat, lon]}
                radius={4 + mag * 1.8}
                color={color}
                fillColor={color}
                fillOpacity={0.8}
              >
                <Popup>
                  <div className="popup">
                    <strong>Location:</strong> {place} <br />
                    <strong>Magnitude:</strong> <span style={{ color }}>{mag}</span> <br />
                    <strong>Depth:</strong> {depth} km <br />
                    <strong>Time:</strong> {new Date(time).toLocaleString()}
                  </div>
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
};

export default EarthquakeMap;
