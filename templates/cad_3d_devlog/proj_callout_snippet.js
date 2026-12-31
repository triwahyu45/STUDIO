/**
 * Drop-in Three.js -> SVG macro callout projection helper (zero hardcoded pixels).
 *
 * Usage:
 *   1. Ensure your <svg id="leaders" viewBox="0 0 960 1290"> sits inside a #safe container
 *      positioned at left:60px top:240px inside a 1080x1920 stage (adjust SAFE_* if yours differs).
 *   2. Call renderer.render(scene, camera) or camera.updateMatrixWorld() before projecting.
 *   3. Pass the exact target mesh/sub-mesh (NOT just a parent bounding box when parts are asymmetric).
 */
import * as THREE from 'three';

const DEFAULT_SAFE = {
  stageW: 1080,
  stageH: 1920,
  safeLeft: 60,
  safeTop: 240,
  safeW: 960,
  safeH: 1290,
};

export const CALLOUT_TEXT_ATTRS =
  'font-family="Code, monospace" font-size="22" font-weight="700" ' +
  'text-anchor="middle" stroke="#050910" stroke-width="5" paint-order="stroke"';

/**
 * Project a Three.js Object3D world-space Box3 center into local SVG #leaders coordinates.
 * Works accurately with camera.setViewOffset(...) because projectionMatrix already includes it.
 */
export function projToSafe(obj, camera, safe = DEFAULT_SAFE) {
  const box = new THREE.Box3().setFromObject(obj);
  const center = new THREE.Vector3();
  box.getCenter(center);
  center.project(camera);
  const x = (center.x + 1) * (safe.stageW / 2) - safe.safeLeft;
  const y = (1 - center.y) * (safe.stageH / 2) - safe.safeTop;
  return [x, y];
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/**
 * Build a crisp left/right macro comparison SVG callout (dashed coral vs solid teal)
 * with guaranteed horizontal label clamping so text never clips the viewport edge.
 */
export function buildCompareCalloutSvg({
  leftObj,
  rightObj,
  camera,
  leftLabel = 'OLD',
  rightLabel = 'FIXED',
  radius = 80,
  pulse = 0,
  safe = DEFAULT_SAFE,
}) {
  const [lx, ly] = projToSafe(leftObj, camera, safe);
  const [rx, ry] = projToSafe(rightObj, camera, safe);
  const r = radius + pulse;
  const padX = 145;
  const ltx = clamp(lx, padX, safe.safeW / 2 - 110);
  const rtx = clamp(rx, safe.safeW / 2 + 110, safe.safeW - padX);

  return (
    `<circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="${r.toFixed(1)}" ` +
    `fill="none" stroke="#ff2e54" stroke-width="5" stroke-dasharray="16 10"/>` +
    `<circle cx="${rx.toFixed(1)}" cy="${ry.toFixed(1)}" r="${r.toFixed(1)}" ` +
    `fill="none" stroke="#2ebda3" stroke-width="5"/>` +
    `<text x="${ltx.toFixed(1)}" y="${(ly - r - 20).toFixed(1)}" fill="#ff8099" ${CALLOUT_TEXT_ATTRS}>${leftLabel}</text>` +
    `<text x="${rtx.toFixed(1)}" y="${(ry - r - 20).toFixed(1)}" fill="#5eead4" ${CALLOUT_TEXT_ATTRS}>${rightLabel}</text>`
  );
}
