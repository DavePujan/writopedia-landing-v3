const TILT_RANGE_DEG = 25;
const DAMP_RATE = 4;
const REST_ADAPT_RATE = 0.15;

const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

/**
 * Self-calibrating relative DeviceOrientation controller (apekon.com sq/rq pattern).
 * Compensates for portrait/landscape screen orientation, handles iOS 13+ permission
 * on first user gesture, and only marks itself active once real readings arrive.
 */
export function createDeviceGyroscope() {
  const hasAPI =
    typeof window !== 'undefined' &&
    typeof window.DeviceOrientationEvent !== 'undefined' &&
    ('ondeviceorientation' in window ||
      typeof window.DeviceOrientationEvent.requestPermission === 'function');

  const isTouchCapable =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(pointer: coarse)')?.matches || (navigator.maxTouchPoints || 0) > 0);

  let disposed = false;
  let listening = false;
  let permissionPending = false;
  let permissionGranted = false;
  let hasReading = false;
  let screenAngle = 0;

  let rawBeta = 0;
  let rawGamma = 0;
  let rest = null;
  let x = 0;
  let y = 0;
  let prevX = 0;
  let prevY = 0;

  const syncScreenAngle = () => {
    screenAngle = window.screen?.orientation?.angle ?? window.orientation ?? 0;
    rest = null;
  };

  // Project sensor (gamma, beta) into view-aligned axes regardless of 0/90/-90/180° orientation
  const projectTilt = (beta, gamma) => {
    const rad = (screenAngle * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    return {
      lx: gamma * cos + beta * sin,
      ly: beta * cos - gamma * sin,
    };
  };

  const onOrientation = (e) => {
    if (disposed || e.beta == null || e.gamma == null) return;
    rawBeta = e.beta;
    rawGamma = e.gamma;
    const proj = projectTilt(rawBeta, rawGamma);
    if (!rest) {
      rest = { lx: proj.lx, ly: proj.ly };
    }
    hasReading = true;
  };

  const startListeners = () => {
    if (disposed || listening) return;
    listening = true;
    permissionGranted = true;
    syncScreenAngle();
    window.addEventListener('orientationchange', syncScreenAngle, { passive: true });
    window.screen?.orientation?.addEventListener?.('change', syncScreenAngle, { passive: true });
    window.addEventListener('deviceorientation', onOrientation, { passive: true });
  };

  const requestIOSPermission = () => {
    if (disposed || permissionGranted || permissionPending || !hasAPI) return;
    if (typeof window.DeviceOrientationEvent.requestPermission !== 'function') {
      startListeners();
      return;
    }
    permissionPending = true;
    window.DeviceOrientationEvent.requestPermission()
      .then((res) => {
        permissionPending = false;
        if (!disposed && res === 'granted') {
          startListeners();
        }
      })
      .catch(() => {
        permissionPending = false;
      });
  };

  const onFirstGesture = () => {
    if (permissionGranted || permissionPending) {
      window.removeEventListener('touchend', onFirstGesture, true);
      window.removeEventListener('click', onFirstGesture, true);
      return;
    }
    requestIOSPermission();
  };

  if (hasAPI && isTouchCapable && window.isSecureContext !== false) {
    if (typeof window.DeviceOrientationEvent.requestPermission === 'function') {
      window.addEventListener('touchend', onFirstGesture, true);
      window.addEventListener('click', onFirstGesture, true);
    } else {
      startListeners();
    }
  }

  const update = (dt, disabled = false) => {
    if (!hasReading || !rest) {
      return { active: false, hasReading: false, x: 0, y: 0, deltaX: 0, deltaY: 0 };
    }

    const safeDt = Math.min(0.1, Math.max(0, dt));
    const proj = projectTilt(rawBeta, rawGamma);

    // Drift neutral resting baseline toward current posture so holding at a new angle re-zeros
    const restAlpha = 1 - Math.exp(-safeDt * REST_ADAPT_RATE);
    rest.lx += (proj.lx - rest.lx) * restAlpha;
    rest.ly += (proj.ly - rest.ly) * restAlpha;

    const targetX = disabled ? 0 : clamp((proj.lx - rest.lx) / TILT_RANGE_DEG, -1, 1);
    const targetY = disabled ? 0 : clamp((proj.ly - rest.ly) / TILT_RANGE_DEG, -1, 1);

    const smooth = 1 - Math.exp(-safeDt * DAMP_RATE);
    prevX = x;
    prevY = y;
    x += (targetX - x) * smooth;
    y += (targetY - y) * smooth;

    return {
      active: !disabled,
      hasReading: true,
      x,
      y,
      deltaX: x - prevX,
      deltaY: y - prevY,
    };
  };

  const dispose = () => {
    disposed = true;
    window.removeEventListener('touchend', onFirstGesture, true);
    window.removeEventListener('click', onFirstGesture, true);
    window.removeEventListener('orientationchange', syncScreenAngle);
    window.screen?.orientation?.removeEventListener?.('change', syncScreenAngle);
    window.removeEventListener('deviceorientation', onOrientation);
  };

  return { update, dispose };
}
