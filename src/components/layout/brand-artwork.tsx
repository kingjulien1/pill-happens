import type { ReactNode } from "react";
import { brandFills, brandPockets } from "../../lib/design/brand-artwork";

const offsets = ["0%", "28%", "47%", "62%", "100%"];

export function BrandArtwork({
  idPrefix,
  className,
  label,
  tile,
  children,
}: {
  idPrefix: string;
  className?: string;
  label?: string;
  tile?: { inset: number; radius: number };
  children?: ReactNode;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      className={className}
      focusable="false"
      role={label ? "img" : undefined}
      aria-label={label}
    >
      <defs>
        {Object.entries(brandFills).map(([tone, stops]) => (
          <linearGradient
            key={tone}
            id={`${idPrefix}-${tone}`}
            x1="0%"
            y1="75%"
            x2="100%"
            y2="25%"
          >
            {stops.map((color, i) => (
              <stop key={color} offset={offsets[i]} stopColor={color} />
            ))}
          </linearGradient>
        ))}
      </defs>
      {tile && (
        <rect width="128" height="128" rx={tile.radius} fill="#271c39" />
      )}
      <g
        transform={
          tile
            ? `translate(${tile.inset} ${tile.inset}) scale(${1 - tile.inset / 64})`
            : undefined
        }
      >
        <g className="brand-pockets">
          {brandPockets.map(({ tone, path }) => (
            <path key={path} d={path} fill={`url(#${idPrefix}-${tone})`} />
          ))}
          {children}
        </g>
      </g>
    </svg>
  );
}
