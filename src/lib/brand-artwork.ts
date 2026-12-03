// The same four contours are used at every size, including the home-screen icon.
export const BRAND_VIEW_BOX = "0 0 128 128";

const lavender = "#cfa7fa";
const pink = "#f579fc";
const fuchsia800 = "#8a0194";

export const BRAND_LOBES = [
  {
    corner: "upper-left",
    ink: lavender,
    launcher: fuchsia800,
    path: "M23.3 56.5C12.8 47.3 5.8 38.1 6.1 26.9 6.4 13.8 16.4 4.1 30.1 4.4 43.3 4.4 56.2 12.4 67.7 23.8 79.9 36.1 85.7 47.4 82.4 57.1 80.4 63.1 75 66.3 69.5 66.3 60.5 66.2 44.6 50.1 35.2 50.1 31.3 50.1 27.1 52.3 23.3 56.5Z",
  },
  {
    corner: "upper-right",
    ink: pink,
    launcher: "#ad46ff", // Purple 500
    path: "M68 18.3C77.1 8.6 86.9 3.4 97.7 3.4 112.9 3.4 123.1 13.1 123.1 26.6 123.1 42.7 105.7 61.2 91.8 69.6 87 72.6 81.7 71 75.8 69 85.8 64.8 89.2 56.5 86.4 46 83.8 35.9 76.4 26.4 68 18.3Z",
  },
  {
    corner: "lower-left",
    ink: pink,
    launcher: "#2b7fff", // Blue 500
    path: "M58.4 108.7C49.4 118.3 40.3 124.3 28.6 124.3 14.3 124.3 5 114.2 5 99.8 5 85.9 17.1 67.2 30.4 56.2 33.6 53.6 36.6 53.9 40.5 55.8 46.5 58.6 55.4 65.8 63.3 68.5 49.4 73.1 46 86.5 50.6 97.3 52.3 101.6 55.2 105.2 58.4 108.7Z",
  },
  {
    corner: "lower-right",
    ink: lavender,
    launcher: fuchsia800,
    path: "M102.9 66.4C113.3 76.1 123.2 90.1 123.2 102.1 123.2 115.5 113.1 124.1 99.9 124.1 84.3 124.1 66.4 111.3 56.5 96.6 48.5 84.6 54.3 74.4 66.1 71.5 74 69.5 82.5 78.1 91.4 74.1 95.1 72.4 99.1 69.4 102.9 66.4Z",
  },
] as const;
