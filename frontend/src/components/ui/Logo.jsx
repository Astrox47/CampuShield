import brand from "../../data/brandPaths.json" with { type: "json" };

/**
 * Official CampuShield inline SVG logo component.
 * - `variant`: "mark" | "full"
 * - `theme`: "auto" | "light" | "dark" | "mono"
 * - `size`: mark height in px (clamped to minimum 20px)
 * - Enforces minimum 25% of mark width as clear space around the SVG.
 */
export default function Logo({
  variant = "mark",
  theme = "auto",
  size = 30,
  decorative = false,
  className = "",
  style,
}) {
  const markAspect = brand.markW / brand.markH;
  const fullAspect = brand.fullW / brand.fullH;
  // Minimum mark size 20px in both width and height without stretching
  const minHeightFor20pxMark =
    variant === "full"
      ? Math.ceil(20 / ((112 / brand.fullH) * markAspect))
      : Math.ceil(20 / markAspect);
  const heightPx = Math.max(minHeightFor20pxMark, Number(size) || 34);

  // Compute rendered mark width so clear-space padding is always >= 25% of mark width
  const markWidthPx =
    variant === "full" ? heightPx * (112 / brand.fullH) * markAspect : heightPx * markAspect;
  const clearSpace = Math.round(markWidthPx * 0.25 * 10) / 10;

  const isMono = theme === "mono";
  const primaryColor =
    theme === "light"
      ? "var(--brand-mark-navy)"
      : theme === "dark"
        ? "var(--ivory)"
        : isMono
          ? "currentColor"
          : "var(--logo-primary)";
  const secondaryColor =
    theme === "light"
      ? "var(--brand-mark-gold)"
      : theme === "dark"
        ? "var(--amber)"
        : isMono
          ? "currentColor"
          : "var(--logo-secondary)";
  const wordmarkColor =
    theme === "light"
      ? "var(--brand-mark-navy)"
      : theme === "dark"
        ? "var(--ivory)"
        : isMono
          ? "currentColor"
          : "var(--logo-wordmark)";

  const svgWidth = Math.round(heightPx * (variant === "full" ? fullAspect : markAspect) * 10) / 10;

  const a11yProps = decorative
    ? { "aria-hidden": true }
    : { role: "img", "aria-label": "CampuShield" };

  return (
    <span
      className={`cs-logo ${className}`.trim()}
      style={{
        padding: clearSpace,
        ...style,
      }}
    >
      {variant === "full" ? (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox={brand.fullViewBox}
          width={svgWidth}
          height={heightPx}
          preserveAspectRatio="xMidYMid meet"
          style={{ display: "block", flexShrink: 0 }}
          {...a11yProps}
        >
          <g transform={brand.fullMarkTransform}>
            {isMono ? (
              brand.monoPaths.map((p, idx) => (
                <path key={`m-${idx}`} d={p.d} transform={p.transform || undefined} fill={primaryColor} />
              ))
            ) : (
              <>
                {brand.goldPaths.map((p, idx) => (
                  <path key={`g-${idx}`} d={p.d} transform={p.transform || undefined} fill={secondaryColor} />
                ))}
                {brand.navyPaths.map((p, idx) => (
                  <path key={`n-${idx}`} d={p.d} transform={p.transform || undefined} fill={primaryColor} />
                ))}
              </>
            )}
          </g>
          <g fill={wordmarkColor}>
            {brand.wordGlyphs.map((g, idx) => (
              <path key={`w-${idx}`} d={g.d} transform={g.transform} />
            ))}
          </g>
        </svg>
      ) : (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox={brand.markViewBox}
          width={svgWidth}
          height={heightPx}
          preserveAspectRatio="xMidYMid meet"
          style={{ display: "block", flexShrink: 0 }}
          {...a11yProps}
        >
          {isMono ? (
            brand.monoPaths.map((p, idx) => (
              <path key={`m-${idx}`} d={p.d} transform={p.transform || undefined} fill={primaryColor} />
            ))
          ) : (
            <>
              {brand.goldPaths.map((p, idx) => (
                <path key={`g-${idx}`} d={p.d} transform={p.transform || undefined} fill={secondaryColor} />
              ))}
              {brand.navyPaths.map((p, idx) => (
                <path key={`n-${idx}`} d={p.d} transform={p.transform || undefined} fill={primaryColor} />
              ))}
            </>
          )}
        </svg>
      )}
    </span>
  );
}
