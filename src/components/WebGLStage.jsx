import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';
import { createDeviceGyroscope } from '../webgl/deviceGyroscope.js';
import {
  BACKGROUND_FRAG,
  BACKGROUND_VERT,
  DUST_FRAG,
  DUST_VERT,
  EMBLEM_FRAG,
  EMBLEM_VERT,
  ORB_FRAG,
  ORB_VERT,
  PORTAL_FRAG,
} from '../webgl/shaders.js';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function createFallbackEnvTexture() {
  const data = new Uint8Array(64 * 32 * 4);
  for (let y = 0; y < 32; y++) {
    const v = y / 31;
    const lum = Math.round(16 + Math.pow(Math.sin(v * Math.PI), 2) * 210);
    for (let x = 0; x < 64; x++) {
      const idx = (y * 64 + x) * 4;
      const band = Math.sin((x / 64) * Math.PI * 6) * 65;
      const c = Math.max(0, Math.min(255, lum + band));
      data[idx] = c;
      data[idx + 1] = c;
      data[idx + 2] = Math.min(255, c + 6);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, 64, 32, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

export default function WebGLStage({
  scrollStateRef,
  audioLevelRef,
  paused,
  reduceMotion,
  onReadyProgress,
}) {
  const canvasRef = useRef(null);
  const portalCanvasRef = useRef(null);
  const pausedRef = useRef(paused);
  const reduceMotionRef = useRef(reduceMotion);

  pausedRef.current = paused;
  reduceMotionRef.current = reduceMotion;

  useEffect(() => {
    const canvas = canvasRef.current;
    const portalCanvas = portalCanvasRef.current;
    if (!canvas || !portalCanvas) return undefined;

    let disposed = false;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;

    // Transparent portal overlay renderer sitting above the HTML #about section during the iris break!
    const portalRenderer = new THREE.WebGLRenderer({
      canvas: portalCanvas,
      antialias: true,
      alpha: true,
    });
    portalRenderer.setPixelRatio(dpr);
    portalRenderer.setSize(width, height, false);
    portalRenderer.setClearColor(0x000000, 0);

    const portalScene = new THREE.Scene();
    const portalCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const portalUniforms = {
      u_resolution: { value: new THREE.Vector2(width * dpr, height * dpr) },
      u_pxRatio: { value: dpr },
      u_portal: { value: 0 },
      u_time: { value: 0 },
    };
    const portalGeo = new THREE.PlaneGeometry(2, 2);
    const portalMat = new THREE.ShaderMaterial({
      uniforms: portalUniforms,
      vertexShader: BACKGROUND_VERT,
      fragmentShader: PORTAL_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    portalScene.add(new THREE.Mesh(portalGeo, portalMat));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 0, 5.4);

    // Background folded silk shader
    const bgScene = new THREE.Scene();
    const bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const bgGeo = new THREE.PlaneGeometry(2, 2);
    const bgUniforms = {
      u_resolution: { value: new THREE.Vector2(width * dpr, height * dpr) },
      u_pointer: { value: new THREE.Vector2(0.5, 0.5) },
      u_time: { value: 0 },
      u_reveal: { value: 1 },
      u_portal: { value: 0 },
      u_whiteBg: { value: 0 },
      u_bleed: { value: 0 },
      u_audioLevel: { value: 0 },
      u_audioPunch: { value: 0 },
      u_pxRatio: { value: dpr },
      u_wave: { value: new THREE.Vector3(0, 0, -1) },
    };
    const bgMat = new THREE.ShaderMaterial({
      uniforms: bgUniforms,
      vertexShader: BACKGROUND_VERT,
      fragmentShader: BACKGROUND_FRAG,
      depthTest: false,
      depthWrite: false,
    });
    bgScene.add(new THREE.Mesh(bgGeo, bgMat));

    // Hero Orb matching apekon.com: radius 1.6 Icosahedron(32) with subtle organic rim & random beat+spin cues
    const fallbackEnv = createFallbackEnvTexture();
    const ORB_BASE_RADIUS = 1.6;
    const orbGeo = new THREE.IcosahedronGeometry(ORB_BASE_RADIUS, 32);
    const orbSharedUniforms = {
      u_envMap: { value: fallbackEnv },
      u_time: { value: 0 },
      u_soundIntensity: { value: 0.5 },
      u_beat: { value: 0 },
      u_smoothSphere: { value: 0 },
      u_alpha: { value: 1 },
      u_wireMix: { value: 0 },
      u_break: { value: 0 },
      u_bleed: { value: 0 },
      u_rotationY: { value: 0 },
      u_rotationX: { value: 0 },
      u_pxRatio: { value: dpr },
      u_resolution: { value: new THREE.Vector2(width * dpr, height * dpr) },
      u_pointer: { value: new THREE.Vector2(0.5, 0.5) },
    };

    const orbSolidMat = new THREE.ShaderMaterial({
      uniforms: { ...orbSharedUniforms, u_isWirePass: { value: 0 } },
      vertexShader: ORB_VERT,
      fragmentShader: ORB_FRAG,
      transparent: true,
      depthWrite: true,
    });

    const orbWireMat = new THREE.ShaderMaterial({
      uniforms: { ...orbSharedUniforms, u_isWirePass: { value: 1 } },
      vertexShader: ORB_VERT,
      fragmentShader: ORB_FRAG,
      transparent: true,
      wireframe: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    const orbGroup = new THREE.Group();
    orbGroup.add(new THREE.Mesh(orbGeo, orbSolidMat), new THREE.Mesh(orbGeo, orbWireMat));
    scene.add(orbGroup);

    // Dust glints
    const dustCount = 110;
    const dustPos = new Float32Array(dustCount * 3);
    const dustSeeds = new Float32Array(dustCount);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 14;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 9;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 7 - 1;
      dustSeeds[i] = Math.random();
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    dustGeo.setAttribute('aSeed', new THREE.BufferAttribute(dustSeeds, 1));
    const dustUniforms = {
      u_time: { value: 0 },
      u_pointSize: { value: 14 * dpr },
      u_appear: { value: 1 },
    };
    const dustMat = new THREE.ShaderMaterial({
      uniforms: dustUniforms,
      vertexShader: DUST_VERT,
      fragmentShader: DUST_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    // Footer liquid-chrome emblem (pure envMap reflection, minimal diffuse fill)
    const emblemGroup = new THREE.Group();
    emblemGroup.visible = false;
    scene.add(emblemGroup);

    const keyLight = new THREE.DirectionalLight(0xffffff, 0.9);
    keyLight.position.set(2.5, 4, 4);
    const rimLight = new THREE.DirectionalLight(0xeef2ff, 0.65);
    rimLight.position.set(-4, -1, 2);
    scene.add(keyLight, rimLight);

    const emblemUniforms = {
      u_envMap: { value: fallbackEnv },
      u_alpha: { value: 1 },
      u_hoverSpot: { value: 0 },
      u_pxRatio: { value: dpr },
      u_resolution: { value: new THREE.Vector2(window.innerWidth * dpr, window.innerHeight * dpr) },
      u_pointer: { value: new THREE.Vector2(0.5, 0.5) },
    };

    const emblemSolidMat = new THREE.ShaderMaterial({
      uniforms: { ...emblemUniforms, u_isWirePass: { value: 0 } },
      vertexShader: EMBLEM_VERT,
      fragmentShader: EMBLEM_FRAG,
      transparent: true,
      depthWrite: true,
    });
    const emblemWireMat = new THREE.ShaderMaterial({
      uniforms: { ...emblemUniforms, u_isWirePass: { value: 1 } },
      vertexShader: EMBLEM_VERT,
      fragmentShader: EMBLEM_FRAG,
      wireframe: true,
      transparent: true,
      depthWrite: false,
    });
    let emblemHovered = false;
    let emblemHoverMix = 0;
    let hasPointerMoved = false;

    let loadedEnvRT = null;
    let loadedEnvRaw = null;
    const emblemMatList = [emblemSolidMat, emblemWireMat];

    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('/draco/');

    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);
    gltfLoader.setMeshoptDecoder(MeshoptDecoder);

    const exrLoader = new EXRLoader();

    onReadyProgress?.(25);

    exrLoader.load(
      '/textures/hdr_map.exr',
      (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.mapping = THREE.EquirectangularReflectionMapping;
        loadedEnvRaw = tex;
        loadedEnvRT = pmrem.fromEquirectangular(tex);
        scene.environment = loadedEnvRT.texture;
        orbSharedUniforms.u_envMap.value = tex;
        emblemSolidMat.uniforms.u_envMap.value = tex;
        emblemWireMat.uniforms.u_envMap.value = tex;
        onReadyProgress?.(65);
      },
      undefined,
      () => onReadyProgress?.(65)
    );

    const applyEmblemScene = (gltf) => {
      if (disposed) return;
      const model = gltf.scene;
      model.traverse((child) => {
        if (child.isMesh) {
          child.geometry.computeBoundingBox();
          child.geometry.computeBoundingSphere();
        }
      });
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const scale = 1.95 / maxDim;
      model.scale.setScalar(scale);
      model.position.sub(center.multiplyScalar(scale));

      const wireClones = [];
      model.traverse((child) => {
        if (child.isMesh) {
          child.material = emblemSolidMat;
          const wireMesh = new THREE.Mesh(child.geometry, emblemWireMat);
          wireMesh.scale.setScalar(1.003);
          wireClones.push({ parent: child.parent, mesh: wireMesh });
        }
      });
      wireClones.forEach(({ parent, mesh }) => parent.add(mesh));
      emblemGroup.add(model);
      onReadyProgress?.(100);
    };

    gltfLoader.load(
      '/models/w-emblem.glb',
      applyEmblemScene,
      undefined,
      () => {
        // Fallback to original A emblem.glb if w-emblem.glb fails to load
        gltfLoader.load(
          '/models/emblem.glb',
          applyEmblemScene,
          undefined,
          () => onReadyProgress?.(100)
        );
      }
    );

    const pointerTarget = new THREE.Vector2(0.5, 0.5);
    const pointerCurrent = new THREE.Vector2(0.5, 0.5);
    let lastClientX = window.innerWidth * 0.5;
    let lastClientY = window.innerHeight * 0.5;
    let lastPointerMoveAt = 0;
    let ptrTargetRotX = 0;
    let ptrTargetRotY = 0;
    let easedRotX = 0;
    let easedRotY = 0;
    let orbRotX = 0;
    let orbRotY = 0;
    let envRotX = 0;
    let envRotY = 0;
    let waveStart = -10;
    let isTouchActive = false;

    const gyro = createDeviceGyroscope();

    // apekon.com periodic beat + spinOrb constants
    const BEAT_TURN_TARGET = Math.PI * 2 * 1.05; // nI
    const SPIN_SPEED = (266 * Math.PI) / 180; // pA
    const SPIN_HYPOT = Math.hypot(-1299, 678);
    const SPIN_AXIS_Y = -1299 / SPIN_HYPOT;
    const SPIN_AXIS_X = 678 / SPIN_HYPOT;
    const SPIN_EASE_RATE = -Math.log(1 - 0.1) * 60;
    const BEAT_PEAK = 12;
    const BEAT_RISE_SEC = 0.25;
    const BEAT_INTERVAL_MIN = 6;
    const BEAT_INTERVAL_MAX = 12;
    const BEAT_RETRY_SEC = 2;

    let beatState = null;
    // Trigger initial landing swell right after loading overlay clears, then random 6-12s idle bursts
    let nextBeatAt = 2.4;

    const triggerOrbBeat = (nowSec) => {
      beatState = {
        speed: SPIN_SPEED / 2,
        from: nowSec,
        held: BEAT_TURN_TARGET / SPIN_SPEED,
        eased: 0,
        turned: 0,
      };
    };

    const handlePointerMove = (e) => {
      hasPointerMoved = true;
      const dx = e.clientX - lastClientX;
      const dy = e.clientY - lastClientY;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      const rawRY = dx * 8e-4;
      const rawRX = dy * 8e-4;
      const mag = Math.hypot(rawRX, rawRY);
      const clamped = mag > 0 ? (0.0785 * Math.tanh(mag / 0.0785)) / mag : 0;
      ptrTargetRotY = rawRY * clamped;
      ptrTargetRotX = rawRX * clamped;
      lastPointerMoveAt = performance.now();

      pointerTarget.set(
        e.clientX / Math.max(1, window.innerWidth),
        1 - e.clientY / Math.max(1, window.innerHeight)
      );
      emblemHovered = Boolean(e.target?.closest?.('.footer__emblem-stage'));
    };

    const handlePointerDown = (e) => {
      if (e.target?.closest?.('a, button, input, textarea, [role="dialog"]')) return;
      bgUniforms.u_wave.value.set(e.clientX, window.innerHeight - e.clientY, 0);
      waveStart = clock.getElapsedTime();
    };

    const handleTouchStart = () => {
      isTouchActive = true;
    };
    const handleTouchEnd = () => {
      isTouchActive = false;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true });

    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      portalRenderer.setPixelRatio(ratio);
      portalRenderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      bgUniforms.u_resolution.value.set(w * ratio, h * ratio);
      bgUniforms.u_pxRatio.value = ratio;
      portalUniforms.u_resolution.value.set(w * ratio, h * ratio);
      portalUniforms.u_pxRatio.value = ratio;
      orbSharedUniforms.u_resolution.value.set(w * ratio, h * ratio);
      orbSharedUniforms.u_pxRatio.value = ratio;
      emblemSolidMat.uniforms.u_resolution.value.set(w * ratio, h * ratio);
      emblemSolidMat.uniforms.u_pxRatio.value = ratio;
      emblemWireMat.uniforms.u_resolution.value.set(w * ratio, h * ratio);
      emblemWireMat.uniforms.u_pxRatio.value = ratio;
      dustUniforms.u_pointSize.value = 14 * ratio;
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let elapsed = 0;

    renderer.autoClear = false;
    renderer.setAnimationLoop(() => {
      const dt = Math.min(0.05, clock.getDelta());
      const isStatic = pausedRef.current || reduceMotionRef.current;
      if (!isStatic) {
        elapsed += dt;
      }

      const tilt = gyro.update(dt, isStatic);
      if (tilt.hasReading) {
        camera.position.x = tilt.x * Math.min(0.65, camera.aspect * 0.85);
        camera.position.y = -tilt.y * 0.55;
        if (tilt.active && !isTouchActive) {
          pointerTarget.set(0.5 + tilt.x * 0.35, 0.5 - tilt.y * 0.35);
        }
      }

      const damp = 1 - Math.exp(-6 * dt);
      pointerCurrent.lerp(pointerTarget, damp);

      bgUniforms.u_pointer.value.copy(pointerCurrent);
      orbSharedUniforms.u_pointer.value.copy(pointerCurrent);
      emblemSolidMat.uniforms.u_pointer.value.copy(pointerCurrent);
      emblemWireMat.uniforms.u_pointer.value.copy(pointerCurrent);
      bgUniforms.u_time.value = elapsed;
      portalUniforms.u_time.value = elapsed;
      orbSharedUniforms.u_time.value = elapsed;
      dustUniforms.u_time.value = elapsed;

      const audioVal = audioLevelRef?.current || 0;
      bgUniforms.u_audioLevel.value = audioVal;
      bgUniforms.u_audioPunch.value = audioVal * 1.4;
      const targetSound = Math.max(0.5, audioVal * 2.5 + 0.5);
      orbSharedUniforms.u_soundIntensity.value +=
        (targetSound - orbSharedUniforms.u_soundIntensity.value) * Math.min(1, dt * 10);

      const waveAge = elapsed - waveStart;
      bgUniforms.u_wave.value.z = waveAge >= 0 && waveAge < 1.2 ? waveAge : -1;

      const st = scrollStateRef?.current || {
        progress: 0,
        heroToDome: 0,
        portal: 0,
        aboutWhite: 0,
        footer: 0,
      };

      const domeGrow = st.heroToDome;
      const domePush = st.domePush || 0;
      const portalVal = st.portal;
      const portalActive = portalVal > 0.005 && portalVal < 0.995;

      bgUniforms.u_portal.value = portalVal;
      bgUniforms.u_whiteBg.value = st.aboutWhite;
      portalUniforms.u_portal.value = portalActive ? portalVal : 0;
      portalCanvas.style.opacity = portalActive ? '1' : '0';

      const footerEnter = st.footer;
      const heroOrbVisible = (st.portalRaw ?? st.portal) < 0.98 && st.aboutWhite < 0.85 && st.progress < 0.35;
      const footerTerrainVisible = footerEnter > 0.01;
      const responsiveScale = Math.min(1, camera.aspect * 1.05);

      // Random periodic beat + diagonal spin effect (matches apekon.com nX / sI / iX)
      const inHeroSection = heroOrbVisible && !footerTerrainVisible && st.progress < 0.18;
      if (!isStatic) {
        if (elapsed >= nextBeatAt) {
          const canBeat = inHeroSection && !beatState && audioVal < 0.08 && !document.hidden;
          if (canBeat) {
            triggerOrbBeat(elapsed);
            nextBeatAt =
              elapsed + BEAT_INTERVAL_MIN + Math.random() * (BEAT_INTERVAL_MAX - BEAT_INTERVAL_MIN);
          } else {
            nextBeatAt = elapsed + BEAT_RETRY_SEC;
          }
        }

        if (beatState) {
          const age = elapsed - beatState.from;
          const holding = age < beatState.held;
          const base = holding ? beatState.speed : 0;
          beatState.eased += (base - beatState.eased) * (1 - Math.exp(-SPIN_EASE_RATE * dt));
          const angularVel = base + beatState.eased;
          if (!holding && angularVel < 0.01) {
            beatState = null;
            orbSharedUniforms.u_beat.value = 0;
          } else {
            beatState.turned += angularVel * dt;
            const decay = Math.max(0, 1 - beatState.turned / BEAT_TURN_TARGET);
            const tRise = Math.min(1, age / BEAT_RISE_SEC);
            orbSharedUniforms.u_beat.value = BEAT_PEAK * tRise * tRise * (3 - 2 * tRise) * decay;
            orbRotY += angularVel * dt * SPIN_AXIS_Y;
            orbRotX += angularVel * dt * SPIN_AXIS_X;
          }
        } else {
          orbSharedUniforms.u_beat.value = 0;
        }

        // Pointer-driven tumble vs idle diagonal drift + slow env rotation
        const rotInfluence = THREE.MathUtils.lerp(1, 0.05, Math.min(1, domeGrow));
        const pointerIdle = performance.now() - lastPointerMoveAt > 1000;
        if (pointerIdle) {
          ptrTargetRotX = 0;
          ptrTargetRotY = 0;
          orbRotX += 0.18 * dt;
          orbRotY += 0.18 * dt;
        } else {
          orbRotX += ptrTargetRotX * rotInfluence * (dt * 60);
          orbRotY += ptrTargetRotY * rotInfluence * (dt * 60);
        }
        easedRotX += (ptrTargetRotX * rotInfluence - easedRotX) * 0.1;
        easedRotY += (ptrTargetRotY * rotInfluence - easedRotY) * 0.1;
        orbRotX += easedRotX;
        orbRotY += easedRotY;
        if (tilt.active) {
          orbRotY += tilt.deltaX * 0.9 * rotInfluence;
          orbRotX += tilt.deltaY * 0.9 * rotInfluence;
          envRotY += tilt.deltaX * 1.4 * rotInfluence;
          envRotX += tilt.deltaY * 1.1 * rotInfluence;
        } else {
          envRotX += (0 - envRotX) * Math.min(1, dt * 4);
        }
        envRotY -= 0.06 * dt;
      } else {
        orbSharedUniforms.u_beat.value = 0;
        envRotX += (0 - envRotX) * Math.min(1, dt * 6);
      }

      orbSharedUniforms.u_rotationY.value = envRotY;
      orbSharedUniforms.u_rotationX.value = envRotX;
      orbSharedUniforms.u_bleed.value = footerEnter * 0.65;

      if (heroOrbVisible) {
        orbGroup.visible = true;
        // Radius 1.6 base calibrated so rest screen diameter matches apekon.com (~31.3% half-height)
        const scale = ((0.684 + domeGrow * 0.236 + domePush * 2.75) / ORB_BASE_RADIUS) * responsiveScale;
        orbGroup.scale.setScalar(scale);
        orbGroup.position.set(0, 0, domeGrow * 0.25 + domePush * 2.05);
        orbGroup.rotation.y = orbRotY + st.progress * 7.5;
        orbGroup.rotation.x = orbRotX;
        orbSharedUniforms.u_smoothSphere.value = smoothstep(0.08, 0.72, domeGrow);
        orbSharedUniforms.u_wireMix.value = smoothstep(0.15, 0.9, domePush) * 0.88;
        orbSharedUniforms.u_break.value = smoothstep(0.0, 0.82, portalVal);
        orbSharedUniforms.u_alpha.value = 1 - smoothstep(0.45, 0.9, portalVal);
      } else if (footerTerrainVisible) {
        orbGroup.visible = true;
        orbGroup.scale.setScalar((2.6 / ORB_BASE_RADIUS) * responsiveScale);
        orbGroup.position.set(0, -4.35 + footerEnter * 0.92, 0.5);
        orbGroup.rotation.y = elapsed * 0.09;
        orbGroup.rotation.x = 0.22;
        orbSharedUniforms.u_smoothSphere.value = 0.25;
        orbSharedUniforms.u_wireMix.value = 1.0;
        orbSharedUniforms.u_break.value = 0.0;
        orbSharedUniforms.u_alpha.value = footerEnter * 0.88;
      } else {
        orbGroup.visible = false;
      }

      dustUniforms.u_appear.value = 1 - st.aboutWhite;
      dustPoints.rotation.y = elapsed * 0.02;

      const emblemFade = smoothstep(0.28, 0.92, footerEnter);
      const emblemProj = emblemGroup.position.clone().project(camera);
      const ex = emblemProj.x * 0.5 + 0.5;
      const ey = emblemProj.y * 0.5 + 0.5;
      const dScreen = Math.hypot((pointerCurrent.x - ex) * (camera.aspect || 1), pointerCurrent.y - ey);
      const isNearEmblem = hasPointerMoved && (emblemHovered || dScreen < 0.17) && emblemFade > 0.35;

      emblemHoverMix += ((isNearEmblem ? 1 : 0) - emblemHoverMix) * Math.min(1, dt * 8);
      emblemSolidMat.uniforms.u_hoverSpot.value = emblemHoverMix;
      emblemWireMat.uniforms.u_hoverSpot.value = emblemHoverMix;
      emblemSolidMat.uniforms.u_alpha.value = emblemFade;
      emblemWireMat.uniforms.u_alpha.value = emblemFade;

      if (emblemFade > 0.01) {
        emblemGroup.visible = true;
        emblemGroup.position.set(0, 1.04 - (1 - emblemFade) * 0.28, 0.8);
        emblemGroup.rotation.y =
          Math.sin(elapsed * 0.55) * 0.4 + (pointerCurrent.x - 0.5) * 0.55 + tilt.x * 0.35;
        emblemGroup.rotation.x =
          Math.sin(elapsed * 0.7) * 0.1 + (pointerCurrent.y - 0.5) * 0.25 + tilt.y * 0.25;
        emblemGroup.scale.setScalar((0.8 + emblemFade * 0.2) * responsiveScale);
      } else {
        emblemGroup.visible = false;
      }

      bgUniforms.u_bleed.value = footerEnter * 0.65;

      renderer.clear();
      renderer.render(bgScene, bgCam);
      renderer.clearDepth();
      renderer.render(scene, camera);

      if (portalActive) {
        portalRenderer.clear();
        portalRenderer.render(portalScene, portalCam);
      }
    });

    return () => {
      disposed = true;
      renderer.setAnimationLoop(null);
      gyro.dispose();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
      window.removeEventListener('resize', handleResize);
      dracoLoader.dispose();
      pmrem.dispose();
      bgGeo.dispose();
      bgMat.dispose();
      portalGeo.dispose();
      portalMat.dispose();
      orbGeo.dispose();
      orbSolidMat.dispose();
      orbWireMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      fallbackEnv.dispose();
      loadedEnvRaw?.dispose();
      loadedEnvRT?.dispose();
      emblemMatList.forEach((m) => m.dispose());
      portalRenderer.dispose();
      renderer.dispose();
    };
  }, [scrollStateRef, audioLevelRef, onReadyProgress]);

  return (
    <>
      <canvas ref={canvasRef} className="webgl" aria-hidden="true" />
      <canvas ref={portalCanvasRef} className="webgl-portal" aria-hidden="true" />
    </>
  );
}
