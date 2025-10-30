import React from "react";
import "./LandingPage.css";

const LandingPage = ({ onStart }) => {
  return (
    <div className="landing-container">
      <div className="overlay">
        <h1 className="title">🌎 Earthquake Visualizer</h1>
        <p className="subtitle">
          Explore real-time earthquake data from across the world.
        </p>
        <button className="start-btn" onClick={onStart}>
          Get Started
        </button>
      </div>
    </div>
  );
};

export default LandingPage;
