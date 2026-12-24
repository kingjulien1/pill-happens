/** Active outlined mark for the header, intake launcher and save actions. */
// The alternate two-curl drawing is available as SecIconLogo in "./sec-icon-logo".
export { MainIconLogo as BrandingOutlined } from "./main-icon-logo";

/** Both placements share the same drawing and optical weight in viewBox units. */
export const intakeBrandSize = 25 * (1 + 1 / 7.75);
export const intakeBrandStroke = 15 * (1 - 1 / 6.5);
export const headerBrandSize = 44 * 0.74 * 0.875;

/** The intro and the top-bar button use the same optical dimensions. */
export const headerBrandIconProps = {
  size: headerBrandSize,
  strokeWidth:
    intakeBrandStroke * (1 + (headerBrandSize / intakeBrandSize - 1) / 2),
};
