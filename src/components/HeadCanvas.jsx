import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';

export default function HeadCanvas({ className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let disposed = false;
    const parent = canvas.parentElement;
    const getSize = () => ({
      w: Math.max(1, parent?.clientWidth || 600),
      h: Math.max(1, parent?.clientHeight || 400),
    });

    const { w, h } = getSize();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 50);
    camera.position.set(0, 0.05, 4.1);

    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(3, 4, 4);
    const fill = new THREE.DirectionalLight(0xcdd7e6, 0.85);
    fill.position.set(-3, 0, 2);
    const ambient = new THREE.AmbientLight(0xffffff, 0.15);
    scene.add(key, fill, ambient);

    const headGroup = new THREE.Group();
    scene.add(headGroup);

    // Subtle soft studio contact shadow ellipse under bust
    const shadowGeo = new THREE.PlaneGeometry(1.75, 0.45);
    const shadowMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        varying vec2 vUv;
        void main(){
          vec2 d = (vUv - 0.5) * 2.0;
          float r = length(d);
          float a = smoothstep(1.0, 0.0, r) * 0.24;
          gl_FragColor = vec4(0.05, 0.06, 0.08, a);
        }
      `,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI * 0.48;
    shadowPlane.position.set(0, -1.08, 0);
    scene.add(shadowPlane);

    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const exrLoader = new EXRLoader();
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('/draco/');
    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);
    gltfLoader.setMeshoptDecoder(MeshoptDecoder);

    let envRT = null;
    const materials = [];

    exrLoader.load('/textures/hdr_map.exr', (tex) => {
      if (disposed) {
        tex.dispose();
        return;
      }
      tex.mapping = THREE.EquirectangularReflectionMapping;
      envRT = pmrem.fromEquirectangular(tex);
      scene.environment = envRT.texture;
      materials.forEach((m) => {
        m.envMap = envRT.texture;
        m.needsUpdate = true;
      });
      tex.dispose();
    });

    gltfLoader.load('/models/andreas-head.glb', (gltf) => {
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
      const s = 1.85 / maxDim;
      model.scale.setScalar(s);
      model.position.sub(center.multiplyScalar(s));

      model.traverse((child) => {
        if (child.isMesh) {
          const mat = new THREE.MeshPhysicalMaterial({
            color: 0xd0d4da,
            metalness: 0.94,
            roughness: 0.24,
            clearcoat: 0.65,
            clearcoatRoughness: 0.14,
            envMapIntensity: 1.5,
            envMap: envRT ? envRT.texture : null,
          });
          child.material = mat;
          materials.push(mat);
        }
      });
      headGroup.add(model);
    });

    const targetRot = { x: 0, y: 0 };
    const currentRot = { x: 0, y: 0 };

    const handlePointerMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
      targetRot.y = Math.max(-0.55, Math.min(0.55, nx * 0.42));
      targetRot.x = Math.max(-0.28, Math.min(0.28, ny * 0.22));
    };

    const handlePointerLeave = () => {
      targetRot.x = 0;
      targetRot.y = 0;
    };

    const host = canvas.closest('.product-panel') || canvas;
    host.addEventListener('pointermove', handlePointerMove, { passive: true });
    host.addEventListener('pointerleave', handlePointerLeave);

    const ro = new ResizeObserver(() => {
      const next = getSize();
      const r = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(r);
      renderer.setSize(next.w, next.h, false);
      camera.aspect = next.w / next.h;
      camera.updateProjectionMatrix();
    });
    if (parent) ro.observe(parent);

    let inView = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);

    // Trigger immediate resize after mount so container size is exact
    requestAnimationFrame(() => {
      const next = getSize();
      const r = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(r);
      renderer.setSize(next.w, next.h, false);
      camera.aspect = next.w / next.h;
      camera.updateProjectionMatrix();
    });

    const clock = new THREE.Clock();
    renderer.setAnimationLoop(() => {
      if (!inView) return;
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.elapsedTime;
      const damp = 1 - Math.exp(-5 * dt);
      currentRot.x += (targetRot.x - currentRot.x) * damp;
      currentRot.y += (targetRot.y - currentRot.y) * damp;

      headGroup.rotation.y = currentRot.y + Math.sin(t * 0.55) * 0.08;
      headGroup.rotation.x = currentRot.x + Math.cos(t * 0.45) * 0.04;
      headGroup.position.y = Math.sin(t * 0.9) * 0.035;

      renderer.render(scene, camera);
    });

    return () => {
      disposed = true;
      renderer.setAnimationLoop(null);
      host.removeEventListener('pointermove', handlePointerMove);
      host.removeEventListener('pointerleave', handlePointerLeave);
      ro.disconnect();
      io.disconnect();
      dracoLoader.dispose();
      pmrem.dispose();
      envRT?.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      materials.forEach((m) => m.dispose());
      renderer.dispose();
    };
  }, []);

  return (
    <div
      className={className}
      style={{
        width: '100%',
        height: '100%',
        background: 'radial-gradient(circle at 50% 42%, #d8dce2 0%, #c6cbd3 58%, #b9bfc8 100%)',
      }}
    >
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
    </div>
  );
}
