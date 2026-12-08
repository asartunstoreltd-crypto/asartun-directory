import React from 'react';

export function AsartunLoader({
  message = 'Processing your request...'
}) {
  return (
    <div className="asartun-loading-overlay" role="status">
      <div className="asartun-circular-loader">
        <svg viewBox="0 0 180 160" width="150" height="150">
          <defs>
            <path
              id="asartun-circle-path"
              d="M90,80 m-59,0 a59,59 0 1,1 118,0 a59,59 0 1,1 -118,0"
            />
          </defs>

          <g className="asartun-rotating-text">
            <text fontSize="12" fontWeight="800">
              <textPath href="#asartun-circle-path">
                <tspan fill="#16a34a">ASARTUN </tspan>
                <tspan fill="#ffffff">DATA </tspan>
                <tspan fill="#16a34a">
                  LINK • ASARTUN
                </tspan>
                <tspan fill="#ffffff"> DATA </tspan>
                <tspan fill="#16a34a">LINK • </tspan>
              </textPath>
            </text>
          </g>

          <circle
            cx="90"
            cy="80"
            r="22"
            fill="none"
            stroke="#16a34a"
            strokeWidth="3"
            opacity="0.2"
          />

          <path
            className="asartun-rotating-spinner"
            d="M90 58 A22 22 0 0 1 112 80"
            stroke="#16a34a"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
        </svg>

        <div className="asartun-loader-message">
          {message}
        </div>
      </div>
    </div>
  );
}
