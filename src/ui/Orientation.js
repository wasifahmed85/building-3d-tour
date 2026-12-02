/**
 * Phones always show the tour in landscape, like a tablet.
 *
 *  1. Where the browser allows it (Android Chrome & co., inside fullscreen) the screen is locked to landscape.
 *  2. Everywhere else (iPhone Safari, lock refused), while the phone is held upright the whole page is drawn
 *     rotated by 90° — the visitor simply turns the phone, and the picture is already the right way round.
 *
 * Everything that measures the screen asks this module (`viewW` / `viewH` — the logical, landscape size) and
 * touch drags are turned into the rotated frame with `toLocal`.
 */

const root = document.documentElement;

/** a phone (not a tablet, not a desktop with a touch screen) */
export const isPhone = () => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;

/** is the page currently drawn rotated (phone held upright)? */
export const rotated = () => root.classList.contains('rot');

/** logical width / height of the app (landscape on a phone) */
export const viewW = () => (rotated() ? innerHeight : innerWidth);
export const viewH = () => (rotated() ? innerWidth : innerHeight);

/**
 * A movement on the screen (dx, dy in screen pixels) expressed in the page's own frame.
 * The page is turned 90° clockwise: its x axis points down the screen, its y axis to the left.
 */
export function toLocal(dx, dy) {
  return rotated() ? [dy, -dx] : [dx, dy];
}

/** re-evaluate after a resize / turn of the phone; returns true when the logical size changed */
export function applyOrientation() {
  const phone = isPhone();
  root.classList.toggle('phone', phone);
  const rot = phone && innerHeight > innerWidth;
  root.classList.toggle('rot', rot);
  const body = document.body;
  if (rot) {
    body.style.width = `${innerHeight}px`;
    body.style.height = `${innerWidth}px`;
  } else {
    body.style.width = '';
    body.style.height = '';
  }
  root.style.setProperty('--app-w', `${viewW()}px`);
  root.style.setProperty('--app-h', `${viewH()}px`);
}

/** Called from a tap (a user gesture): fullscreen + real landscape lock where the browser supports it. */
export async function requestLandscape() {
  if (!isPhone()) return;
  try {
    if (!document.fullscreenElement && root.requestFullscreen) await root.requestFullscreen({ navigationUI: 'hide' });
    await screen.orientation?.lock?.('landscape');
  } catch { /* not supported (e.g. iPhone): the rotated layout takes over */ }
  applyOrientation();
}

/** set up before the renderer is created; every resize re-checks (registered first, so the app sees the new size) */
export function initOrientation() {
  applyOrientation();
  addEventListener('resize', applyOrientation);
  // turning the phone: some browsers (iOS) report the new size late and without a resize — nudge the app
  const turned = () => setTimeout(() => dispatchEvent(new Event('resize')), 250);
  addEventListener('orientationchange', turned);
  screen.orientation?.addEventListener?.('change', turned);
}
