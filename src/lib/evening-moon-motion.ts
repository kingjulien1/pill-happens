/** A centered turn into the light, followed by one slow cycle of libration. */
const rest = "rotate(-3deg) scale(1)";
const tideEase = "cubic-bezier(0.45, 0, 0.4, 1)";

export const eveningMoonMotion = {
  arrival: {
    duration: 1600,
    frames: [
      { offset: 0, transform: "rotate(-15deg) scale(0.82)", opacity: 0 },
      { offset: 0.62, transform: "rotate(-5deg) scale(0.985)", opacity: 0.94 },
      { offset: 1, transform: rest, opacity: 1 },
    ],
  },
  libration: {
    duration: 8800,
    frames: [
      { offset: 0, transform: rest, easing: tideEase },
      {
        offset: 0.46,
        transform: "rotate(4deg) scale(1.026)",
        easing: tideEase,
      },
      { offset: 1, transform: rest },
    ],
  },
};

export function getEveningStarSize(sample: number) {
  // Scaling the SVG viewport enlarges the four-point core and all strokes together.
  return (7 + sample * 2.4) * 1.436;
}

export function getEveningStarDuration(sample: number) {
  return ((1250 + sample * 1450) * 4) / 3;
}
