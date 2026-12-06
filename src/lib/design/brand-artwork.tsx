// The same four contours are used at every size, including the home-screen icon.
const BRAND_VIEW_BOX = "0 0 128 128";

// Standalone SVG and launcher PNGs need literal colors even without the app stylesheet.
const sky = "#74d4ff";
const indigo = "#7c86ff";
const violet = "#a684ff";
const fuchsia = "#ed6bff";
const pink = "#fb91cb";
const violet50 = "#f5f3ff";

const lobes = [
  {
    corner: "upper-left",
    stops: [sky, "#93acff", indigo],
    axis: [13, 10, 78, 64],
    path: "M23.3 56.5C12.8 47.3 5.8 38.1 6.1 26.9 6.4 13.8 16.4 4.1 30.1 4.4 43.3 4.4 56.2 12.4 67.7 23.8 79.9 36.1 85.7 47.4 82.4 57.1 80.4 63.1 75 66.3 69.5 66.3 60.5 66.2 44.6 50.1 35.2 50.1 31.3 50.1 27.1 52.3 23.3 56.5Z",
  },
  {
    corner: "upper-right",
    stops: ["#e1c4ff", violet, "#9169dd"],
    axis: [110, 9, 81, 68],
    path: "M68 18.3C77.1 8.6 86.9 3.4 97.7 3.4 112.9 3.4 123.1 13.1 123.1 26.6 123.1 42.7 105.7 61.2 91.8 69.6 87 72.6 81.7 71 75.8 69 85.8 64.8 89.2 56.5 86.4 46 83.8 35.9 76.4 26.4 68 18.3Z",
  },
  {
    corner: "lower-left",
    stops: [pink, fuchsia, "#a573e1"],
    axis: [13, 117, 57, 65],
    path: "M58.4 108.7C49.4 118.3 40.3 124.3 28.6 124.3 14.3 124.3 5 114.2 5 99.8 5 85.9 17.1 67.2 30.4 56.2 33.6 53.6 36.6 53.9 40.5 55.8 46.5 58.6 55.4 65.8 63.3 68.5 49.4 73.1 46 86.5 50.6 97.3 52.3 101.6 55.2 105.2 58.4 108.7Z",
  },
  {
    corner: "lower-right",
    stops: ["#95c9ff", "#90a3ff", "#9781ec"],
    axis: [117, 115, 59, 76],
    path: "M102.9 66.4C113.3 76.1 123.2 90.1 123.2 102.1 123.2 115.5 113.1 124.1 99.9 124.1 84.3 124.1 66.4 111.3 56.5 96.6 48.5 84.6 54.3 74.4 66.1 71.5 74 69.5 82.5 78.1 91.4 74.1 95.1 72.4 99.1 69.4 102.9 66.4Z",
  },
] as const;

/** Shared by the inline mark and the install-icon generator. Each inline instance
 * needs its own prefix because SVG paint references resolve across the document. */
export function BrandArtwork({
  idPrefix,
  className,
  label,
  tile,
}: {
  idPrefix: string;
  className?: string;
  label?: string;
  tile?: { inset: number; radius: number };
}) {
  const glyph = (
    <>
      <defs>
        {lobes.map(({ corner, stops, axis: [x1, y1, x2, y2] }) => (
          <linearGradient
            key={corner}
            id={`${idPrefix}-${corner}`}
            gradientUnits="userSpaceOnUse"
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
          >
            <stop stopColor={stops[0]} />
            <stop offset="56%" stopColor={stops[1]} />
            <stop offset="100%" stopColor={stops[2]} />
          </linearGradient>
        ))}
      </defs>
      <g stroke={violet50} strokeWidth="2.1" strokeLinejoin="round">
        {lobes.map(({ corner, path }) => (
          <path key={corner} fill={`url(#${idPrefix}-${corner})`} d={path} />
        ))}
      </g>
    </>
  );

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={BRAND_VIEW_BOX}
      className={className}
      focusable="false"
      role={label ? "img" : undefined}
      aria-label={label}
    >
      {tile ? (
        <>
          <rect width="128" height="128" rx={tile.radius} fill="#520b6d" />
          <g
            transform={`translate(${tile.inset} ${tile.inset}) scale(${(128 - 2 * tile.inset) / 128})`}
          >
            {glyph}
          </g>
        </>
      ) : (
        glyph
      )}
    </svg>
  );
}
