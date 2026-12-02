/** pdf.js "100%" = 96 CSS px per inch over 72 points per inch. */
export const CSS_UNITS = 96 / 72;
export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 4;
export const MAX_FIT_ZOOM = 3;
export const ZOOM_STEPS = [
  0.5, 0.67, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4,
];

export const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/** The next zoom step above (1) or below (-1) `zoom`, or undefined at the end. */
export function nextZoomStep(zoom: number, direction: 1 | -1) {
  return direction > 0
    ? ZOOM_STEPS.find((step) => step > zoom + 0.001)
    : ZOOM_STEPS.toReversed().find((step) => step < zoom - 0.001);
}
