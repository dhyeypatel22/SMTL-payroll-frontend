// src/components/LoaderComponent.jsx
import React from "react";

const LoaderComponent = ({ 
  text = "Loading...", 
  variant = "fullscreen", // "fullscreen", "inline", "button"
  size = "medium" // "small", "medium", "large"
}) => {
  // Size configurations
  const sizeConfig = {
    small: { spinner: "w-4 h-4 border-2", text: "text-xs" },
    medium: { spinner: "w-8 h-8 border-3", text: "text-sm" },
    large: { spinner: "w-12 h-12 border-4", text: "text-base" }
  };

  const { spinner, text: textSize } = sizeConfig[size];

  // Variant configurations
  const variants = {
    fullscreen: "flex flex-col items-center justify-center h-screen w-screen bg-white fixed inset-0 z-50",
    inline: "flex flex-col items-center justify-center py-8 px-4",
    button: "flex items-center justify-center"
  };

  return (
    <div className={variants[variant]}>
      {/* Spinner */}
      <div className={`${spinner} border-blue-500 border-t-transparent rounded-full animate-spin`}></div>

      {/* Optional text */}
      {text && variant !== "button" && (
        <p className={`mt-3 text-gray-600 font-medium ${textSize}`}>{text}</p>
      )}
      
      {/* Button variant text (inline) */}
      {text && variant === "button" && (
        <span className={`ml-2 text-gray-600 font-medium ${textSize}`}>{text}</span>
      )}
    </div>
  );
};

export default LoaderComponent;
