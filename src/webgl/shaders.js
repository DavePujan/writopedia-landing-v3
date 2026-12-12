// Shared GLSL shaders tuned to apekon.com's monochrome silk folds, crisp wireframe dome, and white/chromatic triangle portal

export const TRIANGLE_COMMON_GLSL = /* glsl */ `
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise21(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

void triGrid(vec2 cp, float sizePx, float pxRatio, out vec2 cell, out vec2 cc, out float grid, out vec3 kf, out vec3 kc) {
  float H = sizePx * 0.8660254;
  vec3 k = vec3(cp.y, dot(cp, vec2(0.8660254, 0.5)), dot(cp, vec2(-0.8660254, 0.5))) / H;
  vec3 ki = floor(k);
  cell = vec2(2.0 * ki.y + (ki.x - ki.y - ki.z), ki.z);
  cc.y = H * (ki.x + 0.5);
  cc.x = 0.5 * ((H * (ki.y + 0.5) - 0.5 * cc.y) + (0.5 * cc.y - H * (ki.z + 0.5))) / 0.8660254;
  vec3 kd = abs(fract(k) - 0.5);
  grid = 1.0 - smoothstep(0.0, 1.1, (0.5 - max(kd.x, max(kd.y, kd.z))) * H * pxRatio);
  kf = k - ki;
  kc = vec3(cc.y, dot(cc, vec2(0.8660254, 0.5)), dot(cc, vec2(-0.8660254, 0.5))) / H - ki;
}

float triShrunk(vec3 kf, vec3 kc, float sizePx, float s, float pxRatio) {
  float H = sizePx * 0.8660254;
  vec3 f = kc + (kf - kc) / max(s, 0.001);
  if (any(lessThan(f, vec3(0.0))) || any(greaterThan(f, vec3(1.0)))) return -1.0;
  vec3 e = min(f, 1.0 - f);
  return 1.0 - smoothstep(0.0, 1.1, min(e.x, min(e.y, e.z)) * H * s * pxRatio);
}
`;

export const BACKGROUND_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const BACKGROUND_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;

uniform vec2 u_resolution;
uniform vec2 u_pointer;
uniform float u_time;
uniform float u_reveal;
uniform float u_portal;
uniform float u_whiteBg;
uniform float u_bleed;
uniform float u_audioLevel;
uniform float u_audioPunch;
uniform float u_pxRatio;
uniform vec3 u_wave;

${TRIANGLE_COMMON_GLSL}

float heightAt(vec2 p) {
  float drift = u_time * 0.065;
  p += 0.13 * vec2(sin(p.y * 2.1 + drift), cos(p.x * 1.5 - drift));
  vec2 hand = (u_pointer - 0.5) * vec2(u_resolution.x / max(1.0, u_resolution.y), 1.0) * 2.0;
  float influence = exp(-dot(p - hand, p - hand) * 1.6);
  float fold = p.x * 0.83 + p.y * 0.56 + 0.32 * sin(p.y * 1.7 - p.x * 0.45 + drift);
  return (sin(fold * 4.5 + drift) * 0.22 * (1.0 + u_audioLevel * 0.5)
        + sin(fold * 8.7 - drift * 0.6) * 0.045
        + influence * 0.18) * smoothstep(0.0, 1.0, u_reveal);
}

void main() {
  vec2 uv = vUv;
  float aspect = u_resolution.x / max(1.0, u_resolution.y);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0) * 2.0;

  float h = heightAt(p);
  float e = 0.006;
  vec3 n = normalize(vec3(
    (h - heightAt(p + vec2(e, 0.0))) / e,
    (h - heightAt(p + vec2(0.0, e))) / e,
    1.0
  ));

  vec3 light = normalize(vec3((u_pointer.x - 0.5) * 1.4 - 0.5, (u_pointer.y - 0.5) * 0.6 + 0.8, 1.0));
  vec3 reflected = reflect(vec3(0.0, 0.0, -1.0), n);

  float broad = pow(max(dot(reflected, light), 0.0), 8.0);
  float edge = pow(max(dot(reflected, normalize(vec3(-0.8, 0.3, 0.7))), 0.0), 60.0);
  float sheen = smoothstep(0.60, 0.92, reflected.y) * 0.14;

  // Neutral silver silk folds + whisper-subtle lens dispersion on outer screen edges only
  float sideRim = smoothstep(0.28, 0.52, abs(uv.x - 0.5));
  float bend = sideRim * 0.25;
  float edgeR = pow(max(dot(reflect(vec3(0.0, 0.0, -1.0), normalize(n + vec3(0.014 * bend, 0.0, 0.0))), normalize(vec3(-0.8, 0.3, 0.7))), 0.0), 48.0);
  float edgeB = pow(max(dot(reflect(vec3(0.0, 0.0, -1.0), normalize(n - vec3(0.014 * bend, 0.0, 0.0))), normalize(vec3(-0.8, 0.3, 0.7))), 0.0), 48.0);
  vec3 prism = vec3(edgeR * 0.11, edge * 0.09, edgeB * 0.11) * sideRim;

  float vignette = 1.0 - smoothstep(0.15, 1.55, length((uv - 0.5) * vec2(1.0, 0.8)));
  float center = 1.0 - 0.22 * exp(-pow((uv.y - 0.50) * 5.0, 2.0));

  vec3 color = vec3(0.044, 0.045, 0.047)
    + vec3(0.28, 0.28, 0.275) * (broad * 0.65 + edge * 0.3 + sheen * 1.1) * (1.0 + u_audioPunch * 0.35) * vignette * center
    + prism * vignette;

  color += vec3(0.12, 0.125, 0.135) * u_bleed * smoothstep(1.0, 0.0, uv.y);

  // Subtle triangle click shockwave
  if (u_wave.z >= 0.0 && u_portal < 0.5) {
    vec2 cp = gl_FragCoord.xy / max(1.0, u_pxRatio);
    vec2 cell, cc;
    float grid;
    vec3 kf, kc;
    triGrid(cp, 30.0, u_pxRatio, cell, cc, grid, kf, kc);
    float lag = u_wave.z * 900.0 - length(cc - u_wave.xy) + (hash21(cell) - 0.5) * 44.0;
    if (lag > 0.0 && lag < 220.0) {
      float ring = (1.0 - smoothstep(0.0, 220.0, lag)) * smoothstep(0.0, 24.0, lag);
      color += grid * ring * 0.2 + (1.0 - grid) * ring * 0.035;
    }
  }

  // Smooth radial white silk reveal during portal + full white silk inside About
  float silkLit = clamp(broad * 0.55 + sheen * 0.9, 0.0, 1.0);
  vec3 whiteSilk = vec3(0.982 - silkLit * 0.055);
  float circleR = length((uv - 0.5) * vec2(aspect, 1.0));
  float portalRadius = u_portal * 1.15;
  float innerWhite = u_portal > 0.005 ? (1.0 - smoothstep(portalRadius - 0.08, portalRadius + 0.02, circleR)) : 0.0;
  float whiteMix = clamp(max(u_whiteBg, innerWhite), 0.0, 1.0);
  if (whiteMix > 0.001) {
    color = mix(color, whiteSilk, whiteMix);
  }

  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  color += (grain - 0.5) / 255.0;
  gl_FragColor = vec4(color, 1.0);
}
`;

// Dedicated transparent overlay shader for the crisp monochrome+RGB-fringed triangular mosaic portal
export const PORTAL_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;

uniform vec2 u_resolution;
uniform float u_pxRatio;
uniform float u_portal;
uniform float u_time;

${TRIANGLE_COMMON_GLSL}

void main() {
  if (u_portal <= 0.001 || u_portal >= 0.999) discard;

  vec2 cp = gl_FragCoord.xy / max(1.0, u_pxRatio);
  vec2 view = u_resolution / max(1.0, u_pxRatio);
  vec2 cell, cc;
  float grid;
  vec3 kf, kc;
  triGrid(cp, 32.0, u_pxRatio, cell, cc, grid, kf, kc);

  float dist = length((cc - view * 0.5) / (max(view.x, view.y) * 0.5));
  float jitter = (noise21(cell * 0.35) * 0.65 + hash21(cell) * 0.35) * 0.18;
  float cellN = dist * 0.82 + jitter;
  float front = u_portal * 1.48 - 0.06;

  // Inside the opened iris: paint pure white silk so #about HTML blends seamlessly over WebGL
  float opened = smoothstep(cellN + 0.16, cellN + 0.34, front);
  if (opened >= 0.99) discard;

  // Leading ring of monochrome + subtle chromatic-dispersion triangles bridging dark -> white
  float ringStart = smoothstep(cellN - 0.02, cellN + 0.08, front);
  if (ringStart <= 0.005) discard;

  float life = clamp((front - cellN) / 0.34, 0.0, 1.0);
  float shade = 0.25 + 0.75 * hash21(cell + 7.1);
  vec3 mono = vec3(mix(shade, 0.98, life));

  // Subtle RGB chromatic edge split only at the outer shattering edge
  float edgeFringe = (1.0 - life) * smoothstep(0.0, 0.25, life);
  vec3 chroma = vec3(
    sin(cell.x * 0.8 + u_time) * 0.5 + 0.5,
    sin(cell.y * 0.8 + 2.1) * 0.5 + 0.5,
    cos((cell.x + cell.y) * 0.6 + 4.2) * 0.5 + 0.5
  );
  vec3 col = mix(mono, mix(mono, chroma, 0.35), edgeFringe * 0.55);
  col = mix(col, vec3(0.07), grid * (1.0 - life * 0.6) * 0.85);

  float alpha = ringStart * (1.0 - opened);
  gl_FragColor = vec4(col, alpha);
}
`;

export const ORB_VERT = /* glsl */ `
uniform float u_time;
uniform float u_soundIntensity;
uniform float u_beat;
uniform float u_smoothSphere;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec3 vReflect;

float random(in vec2 st) {
  return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

float noise(in vec2 st) {
  vec2 i = floor(st);
  vec2 f = fract(st);
  float a = random(i);
  float b = random(i + vec2(1.0, 0.0));
  float c = random(i + vec2(0.0, 1.0));
  float d = random(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}

void main() {
  vUv = uv;
  vec3 pos = position;
  float displacement = noise(pos.xy * 2.0 + u_time * 0.5);
  float distFromCenter = length(pos.xy);
  float influence = smoothstep(0.0, 1.0, distFromCenter);
  // Matches apekon.com: smooth center & organic silhouette; u_beat pulses radially when random cue fires
  float energy = (u_soundIntensity + u_beat) * (1.0 - u_smoothSphere * 0.88);
  pos += normalize(pos) * (influence * energy) * displacement * 0.1;

  vNormal = normalize(normalMatrix * normal);
  vec4 viewPosition = modelViewMatrix * vec4(pos, 1.0);
  vReflect = reflect(viewPosition.xyz, vNormal);
  vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
  vWorldPos = worldPosition.xyz;
  gl_Position = projectionMatrix * viewPosition;
}
`;

export const ORB_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D u_envMap;
uniform float u_time;
uniform float u_alpha;
uniform float u_wireMix;
uniform float u_break;
uniform float u_beat;
uniform float u_bleed;
uniform float u_rotationY;
uniform float u_rotationX;
uniform float u_pxRatio;
uniform vec2 u_resolution;
uniform vec2 u_pointer;
uniform float u_isWirePass;

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec3 vReflect;

${TRIANGLE_COMMON_GLSL}

void main() {
  if (u_alpha <= 0.005) discard;

  vec2 cp = gl_FragCoord.xy / max(1.0, u_pxRatio);
  vec2 view = u_resolution / max(1.0, u_pxRatio);
  vec2 cell, cc;
  float grid;
  vec3 kf, kc;
  triGrid(cp, 26.0, u_pxRatio, cell, cc, grid, kf, kc);

  vec2 pointerPx = u_pointer * view;
  float ptrDist = length(cc - pointerPx);
  float ptrReveal = 1.0 - smoothstep(20.0, 120.0, ptrDist);

  if (u_break > 0.001) {
    float n = length((cc - view * 0.5) / (max(view.x, view.y) * 0.5)) * 0.82 + hash21(cell) * 0.18;
    float a = u_break * 1.45;
    float q = clamp((1.0 - (a - n) / 0.42), 0.0, 1.0);
    if (q <= 0.02) discard;
    float shrunk = triShrunk(kf, kc, 26.0, q, u_pxRatio);
    if (shrunk < 0.0) discard;
  }

  vec3 normal = normalize(vNormal);
  vec3 viewDir = normalize(cameraPosition - vWorldPos);
  vec3 reflectedVector = reflect(normalize(cameraPosition), normal);

  float cosY = cos(u_rotationY);
  float sinY = sin(u_rotationY);
  mat3 rotY = mat3(
    cosY, 0.0, sinY,
    0.0, 1.0, 0.0,
    -sinY, 0.0, cosY
  );
  reflectedVector = rotY * reflectedVector;

  float cosX = cos(u_rotationX);
  float sinX = sin(u_rotationX);
  mat3 rotX = mat3(
    1.0, 0.0, 0.0,
    0.0, cosX, -sinX,
    0.0, sinX, cosX
  );
  reflectedVector = rotX * reflectedVector;

  vec2 envUv = vec2(
    atan(reflectedVector.z, reflectedVector.x) / 6.2831853 + 0.5,
    acos(clamp(reflectedVector.y, -1.0, 1.0)) / 3.14159265
  );
  vec3 envCol = texture2D(u_envMap, envUv).rgb;
  // apekon.com reflection brightness (0.8) & contrast (1.2)
  envCol = max((envCol * 0.8 - 0.5) * 1.2 + 0.5, 0.0);
  vec3 chromeBase = vec3(0.9);
  vec3 chromeColor = mix(chromeBase, envCol, smoothstep(0.0, 10.0, normal.y));
  vec3 reflectedChrome = mix(chromeColor, envCol, 0.9);
  reflectedChrome += vec3(0.88, 0.91, 0.96) * u_bleed * 0.55 * pow(1.0 - abs(normal.z), 2.0) * (0.6 - 0.4 * normal.y);

  vec3 reflectedView = reflect(-viewDir, normal);
  float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 2.8);
  float specHot = pow(max(dot(reflectedView, normalize(vec3(0.45, 0.65, 0.6))), 0.0), 18.0);
  float specHot2 = pow(max(dot(reflectedView, normalize(vec3(-0.6, -0.25, 0.7))), 0.0), 14.0);
  float highlight = clamp(specHot * 1.1 + specHot2 * 0.65 + fresnel * 0.45, 0.0, 1.0);
  float beatFactor = clamp(u_beat / 12.0, 0.0, 1.0);
  float envLuma = dot(reflectedChrome, vec3(0.299, 0.587, 0.114));

  if (u_isWirePass > 0.5) {
    // 32-subdivision geodesic wire reflects studio HDR highlights + sharpens hover triangle grid
    float hoverFade = 1.0 - ptrReveal * 0.65;
    float restWire = clamp(0.08 + envLuma * 0.42 + highlight * 0.72 + fresnel * 0.35 + beatFactor * 0.32, 0.0, 1.0) * hoverFade;
    float hoverGrid = ptrReveal * grid * 0.62 * (1.0 - u_wireMix);
    float domeWire = 0.04 + highlight * 0.16 + ptrReveal * 0.22 + fresnel * 0.06;
    float wireAlpha = max(mix(restWire, domeWire, u_wireMix), hoverGrid);
    vec3 rimChroma = vec3(0.32, 0.16, 0.36) * fresnel * u_wireMix;
    vec3 wireCol = mix(reflectedChrome, vec3(0.92), clamp(highlight * 0.65 + hoverGrid * 0.7 + beatFactor * 0.35, 0.0, 1.0)) + rimChroma;
    gl_FragColor = vec4(wireCol, wireAlpha * u_alpha);
    return;
  }

  // Deep obsidian body + hovered solid chrome facets (matching apekon Lr solid-on-hover layer)
  float solidVis = (1.0 - u_wireMix * 0.88);
  if (solidVis <= 0.02) discard;
  vec3 obsidian = mix(vec3(0.022, 0.024, 0.028), reflectedChrome * 0.72, 0.14 + highlight * 0.58 + ptrReveal * 0.42 + beatFactor * 0.22);
  gl_FragColor = vec4(obsidian, solidVis * u_alpha);
}
`;

export const DUST_VERT = /* glsl */ `
attribute float aSeed;
uniform float u_time;
uniform float u_pointSize;
varying float vOpacity;
varying float vSeed;

void main() {
  vSeed = aSeed;
  vec3 p = position;
  p.y += sin(u_time * 0.25 + aSeed * 12.0) * 0.18;
  p.x += cos(u_time * 0.20 + aSeed * 9.0) * 0.15;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = u_pointSize * (6.0 / max(1.0, -mv.z));
  vOpacity = 0.22 + 0.5 * (0.5 + 0.5 * sin(u_time * 1.1 + aSeed * 20.0));
  gl_Position = projectionMatrix * mv;
}
`;

export const DUST_FRAG = /* glsl */ `
precision highp float;
varying float vOpacity;
varying float vSeed;
uniform float u_appear;
uniform float u_time;

float hash(float n) { return fract(sin(n * 91.3458) * 47453.5453); }

void main() {
  float turn = vSeed * 6.283;
  vec2 local = gl_PointCoord - vec2(0.5);
  local = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * local;
  float shape = smoothstep(0.42, 0.06, length(local * vec2(1.0, 1.6)));
  float angle = turn + u_time * (0.08 + hash(vSeed + 4.1) * 0.13);
  vec3 facet = normalize(vec3(cos(angle) * 0.72, sin(angle) * 0.72, 0.69));
  vec3 light = normalize(vec3(-0.3, 0.5, 0.8));
  float glint = pow(max(dot(light, facet), 0.0), 18.0);
  gl_FragColor = vec4(vec3(0.92) * (0.35 + glint * 2.5), shape * vOpacity * u_appear);
}
`;


export const EMBLEM_VERT = /* glsl */ `
varying vec3 vNormal;
varying vec3 vWorldPos;

void main() {
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPos = worldPos.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

export const EMBLEM_FRAG = /* glsl */ `
precision highp float;

uniform sampler2D u_envMap;
uniform float u_alpha;
uniform float u_hoverSpot;
uniform float u_pxRatio;
uniform vec2 u_resolution;
uniform vec2 u_pointer;
uniform float u_isWirePass;

varying vec3 vNormal;
varying vec3 vWorldPos;

${TRIANGLE_COMMON_GLSL}

void main() {
  if (u_alpha <= 0.005) discard;

  vec2 cp = gl_FragCoord.xy / max(1.0, u_pxRatio);
  vec2 view = u_resolution / max(1.0, u_pxRatio);
  vec2 cell, cc;
  float grid;
  vec3 kf, kc;
  triGrid(cp, 28.0, u_pxRatio, cell, cc, grid, kf, kc);

  vec2 pointerPx = u_pointer * view;
  float cellDist = length(cc - pointerPx);
  float spotRadius = 112.0 * u_hoverSpot;
  float inSpot = step(cellDist, spotRadius) * step(0.02, u_hoverSpot);

  vec3 normal = normalize(vNormal);
  vec3 viewDir = normalize(cameraPosition - vWorldPos);
  vec3 reflected = reflect(-viewDir, normal);

  vec2 envUv = vec2(
    atan(reflected.z, reflected.x) / 6.2831853 + 0.5,
    acos(clamp(reflected.y, -1.0, 1.0)) / 3.14159265
  );
  vec3 envCol = texture2D(u_envMap, envUv).rgb;
  // ACES-like shoulder lift for rich mirror liquid-chrome reflections
  vec3 chromeEnv = envCol / (envCol + vec3(0.45)) * 1.48;
  float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 2.5);
  float keySpec = pow(max(dot(reflected, normalize(vec3(0.45, 0.72, 0.55))), 0.0), 26.0);
  float fillSpec = pow(max(dot(reflected, normalize(vec3(-0.65, -0.15, 0.72))), 0.0), 14.0);
  vec3 liquidChrome = chromeEnv * (0.85 + fresnel * 0.45) + vec3(1.0) * (keySpec * 0.85 + fillSpec * 0.35);

  if (u_isWirePass > 0.5) {
    // Wireframe lattice shines inside the cursor spotlight triangles
    if (inSpot < 0.5) discard;
    float rimFade = 1.0 - smoothstep(spotRadius * 0.65, spotRadius, cellDist);
    gl_FragColor = vec4(vec3(0.95), (0.35 + fresnel * 0.45) * rimFade * u_alpha);
    return;
  }

  // Dark tinted smoked-glass cutout with crisp triangle grid lines inside the hover spotlight (matches apekon.com!)
  vec3 darkGlass = vec3(0.075, 0.078, 0.082) + liquidChrome * 0.14 + vec3(grid * 0.24);
  vec3 finalCol = mix(liquidChrome, darkGlass, inSpot);
  float finalAlpha = mix(1.0, 0.78 + grid * 0.18, inSpot) * u_alpha;
  gl_FragColor = vec4(finalCol, finalAlpha);
}
`;
