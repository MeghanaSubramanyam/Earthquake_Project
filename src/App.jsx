import React, { useState } from "react";
import LandingPage from "./components/LandingPage";
import EarthquakeMap from "./components/EarthquakeMap";
import "./App.css";

function App() {
  const [showMap, setShowMap] = useState(false);

  return (
    <div className="App">
      {!showMap ? (
        <LandingPage onStart={() => setShowMap(true)} />
      ) : (
        <EarthquakeMap />
      )}
    </div>
  );
}

export default App;
