import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { Eye, EyeOff, Layers, RotateCw, SunMedium, RefreshCw } from 'lucide-react';
import { Product } from '../types/elixir';
import { BottleCssFallback } from './BottleCssFallback';

interface BottleViewer3DProps {
  product: Product;
  className?: string;
  compact?: boolean;
}

const _targetCapPos = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3(0, 0.25, 0);

function detectSoftwareGl(): boolean {
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createLabelTexture(
  product: Product,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const tone = product.bottle3D.labelTone;
    const bg =
      tone === 'obsidian' ? '#171916' : tone === 'emerald' ? '#123B32' : '#F7F3EB';
    const fg = tone === 'ivory' ? '#171916' : '#F7F3EB';
    const gold = '#C6A46C';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Double architectural border
    ctx.strokeStyle = gold;
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

    ctx.strokeStyle = 'rgba(198,164,108,0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(32, 32, canvas.width - 64, canvas.height - 64);

    // Brand mark
    ctx.fillStyle = gold;
    ctx.font = '600 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('ÉLIXIR', canvas.width / 2, 130);

    ctx.font = '400 16px sans-serif';
    ctx.fillStyle = fg;
    ctx.globalAlpha = 0.68;
    ctx.fillText('HAUTE PARFUMERIE', canvas.width / 2, 166);
    ctx.globalAlpha = 1;

    // Divider line
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2 - 54, 210);
    ctx.lineTo(canvas.width / 2 + 54, 210);
    ctx.stroke();

    // Fragrance title (wrap if two words)
    ctx.fillStyle = fg;
    ctx.font = '600 50px Georgia, serif';
    const words = product.name.split(' ');
    if (words.length >= 2) {
      ctx.fillText(words[0], canvas.width / 2, 305);
      ctx.fillText(words.slice(1).join(' '), canvas.width / 2, 365);
    } else {
      ctx.fillText(product.name, canvas.width / 2, 335);
    }

    // Family & Concentration
    ctx.fillStyle = gold;
    ctx.font = '500 20px sans-serif';
    ctx.fillText(product.family.toUpperCase(), canvas.width / 2, 445);

    ctx.fillStyle = fg;
    ctx.globalAlpha = 0.72;
    ctx.font = '400 18px sans-serif';
    ctx.fillText(product.concentration.toUpperCase(), canvas.width / 2, 515);
    ctx.fillText('50 ML  ·  1.7 FL.OZ', canvas.width / 2, 550);
    ctx.globalAlpha = 1;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
    grad.addColorStop(0, 'rgba(10, 12, 10, 0.58)');
    grad.addColorStop(0.55, 'rgba(10, 12, 10, 0.22)');
    grad.addColorStop(1, 'rgba(10, 12, 10, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function BottleViewer3D({
  product,
  className = '',
  compact = false,
}: BottleViewer3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [capOpen, setCapOpen] = useState(false);
  const [lightingMood, setLightingMood] = useState<'atelier' | 'nocturne'>('atelier');
  const [controlsCollapsed, setControlsCollapsed] = useState(false);

  const stateRef = useRef({
    autoRotate: true,
    capOpen: false,
    lightingMood: 'atelier' as 'atelier' | 'nocturne',
    resetRequested: false,
  });

  useEffect(() => {
    stateRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    stateRef.current.capOpen = capOpen;
  }, [capOpen]);

  useEffect(() => {
    stateRef.current.lightingMood = lightingMood;
  }, [lightingMood]);

  // Respect prefers-reduced-motion for auto-rotation default
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) {
      setAutoRotate(false);
      stateRef.current.autoRotate = false;
    }
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 300);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    const handleContextRestored = () => {
      setWebglFailed(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    const atelierBg = new THREE.Color('#EFE8DB');
    const nocturneBg = new THREE.Color('#0E1F1B');
    scene.background = atelierBg.clone();
    scene.fog = new THREE.FogExp2('#EFE8DB', 0.032);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    camera.position.set(0.35, 1.15, 5.25);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 3.1;
    controls.maxDistance = 7.4;
    controls.minPolarAngle = Math.PI * 0.18;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.target.set(0, 0.28, 0);

    // 3-Point Warm/Cool Studio Lighting
    const hemiLight = new THREE.HemisphereLight('#F7F3EB', '#203830', 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF3DC', 2.4);
    keyLight.position.set(3.5, 5.2, 3.8);
    keyLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 16;
      const d = 3;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#C6A46C', 1.5);
    rimLight.position.set(-3.8, 3.4, -3.4);
    scene.add(rimLight);

    const rectLights: THREE.RectAreaLight[] = [];
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const leftSoftbox = new THREE.RectAreaLight('#FFF7E8', 3.2, 2.2, 4.2);
      leftSoftbox.position.set(-3.2, 1.4, 1.8);
      leftSoftbox.lookAt(0, 0.4, 0);
      scene.add(leftSoftbox);
      rectLights.push(leftSoftbox);

      const rightSoftbox = new THREE.RectAreaLight('#E3EFEA', 2.1, 1.8, 3.6);
      rightSoftbox.position.set(3.2, 1.2, 1.6);
      rightSoftbox.lookAt(0, 0.4, 0);
      scene.add(rightSoftbox);
      rectLights.push(rightSoftbox);
    }

    // Track disposable resources
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // --- Pedestal & Contact Shadow ---
    const plinthGroup = new THREE.Group();
    const plinthGeo = new THREE.CylinderGeometry(1.55, 1.62, 0.24, 64);
    geometries.push(plinthGeo);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: '#123B32',
      roughness: 0.36,
      metalness: 0.12,
    });
    materials.push(plinthMat);
    const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
    plinthMesh.position.y = -1.16;
    plinthMesh.receiveShadow = true;
    plinthGroup.add(plinthMesh);

    // Champagne bevel trim on pedestal
    const plinthRimGeo = new THREE.TorusGeometry(1.55, 0.016, 16, 72);
    geometries.push(plinthRimGeo);
    const goldColor =
      product.bottle3D.capMetal === 'antique-gold'
        ? '#B8914E'
        : product.bottle3D.capMetal === 'brushed-bronze'
        ? '#8D6F47'
        : '#C6A46C';

    const brushedGoldMat = new THREE.MeshPhysicalMaterial({
      color: goldColor,
      metalness: 0.94,
      roughness: 0.18,
      anisotropy: 0.8,
      clearcoat: 0.35,
      clearcoatRoughness: 0.12,
    });
    materials.push(brushedGoldMat);

    const plinthRim = new THREE.Mesh(plinthRimGeo, brushedGoldMat);
    plinthRim.rotation.x = Math.PI / 2;
    plinthRim.position.y = -1.04;
    plinthGroup.add(plinthRim);

    const shadowTex = createContactShadowTexture();
    textures.push(shadowTex);
    const shadowGeo = new THREE.PlaneGeometry(2.4, 2.4);
    geometries.push(shadowGeo);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    });
    materials.push(shadowMat);
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = -1.035;
    plinthGroup.add(contactShadow);
    scene.add(plinthGroup);

    // --- Multi-Part Procedural Perfume Bottle Group (8+ parts) ---
    const bottleGroup = new THREE.Group();
    bottleGroup.position.y = -1.02; // Bottom-center pivot flush on plinth top

    const isFaceted = product.bottle3D.silhouette === 'faceted';
    const isApothecary = product.bottle3D.silhouette === 'apothecary';

    // 1. Outer Crystal Glass Vessel
    let glassGeo: THREE.BufferGeometry;
    if (isApothecary) {
      const points = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.68, 0.0),
        new THREE.Vector2(0.72, 0.08),
        new THREE.Vector2(0.72, 1.38),
        new THREE.Vector2(0.55, 1.62),
        new THREE.Vector2(0.26, 1.68),
        new THREE.Vector2(0.26, 1.88),
        new THREE.Vector2(0.0, 1.88),
      ];
      glassGeo = new THREE.LatheGeometry(points, 48);
    } else {
      const shape = new THREE.Shape();
      const w = isFaceted ? 0.64 : 0.68;
      const d = isFaceted ? 0.38 : 0.42;
      const c = isFaceted ? 0.16 : 0.08;
      shape.moveTo(-w + c, -d);
      shape.lineTo(w - c, -d);
      shape.lineTo(w, -d + c);
      shape.lineTo(w, d - c);
      shape.lineTo(w - c, d);
      shape.lineTo(-w + c, d);
      shape.lineTo(-w, d - c);
      shape.lineTo(-w, -d + c);
      shape.closePath();

      glassGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 1.56,
        bevelEnabled: true,
        bevelSegments: isFaceted ? 2 : 5,
        steps: 1,
        bevelSize: 0.06,
        bevelThickness: 0.08,
      });
      glassGeo.rotateX(-Math.PI / 2);
      glassGeo.translate(0, 0.08, 0);
    }
    glassGeo.computeVertexNormals();
    geometries.push(glassGeo);

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: product.bottle3D.glassTint,
      metalness: 0.0,
      roughness: 0.05,
      transmission: isSoftwareGl ? 0 : 0.92,
      transparent: true,
      opacity: isSoftwareGl ? 0.34 : 1.0,
      ior: 1.54,
      thickness: 1.1,
      attenuationColor: new THREE.Color(product.bottle3D.glassTint),
      attenuationDistance: 2.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      depthWrite: false,
    });
    materials.push(glassMat);

    const glassMesh = new THREE.Mesh(glassGeo, glassMat);
    glassMesh.castShadow = true;
    glassMesh.renderOrder = 3;
    bottleGroup.add(glassMesh);

    // 2. Heavy Crystal Heel (Base Glass Thickness)
    const heelGeo = isApothecary
      ? new THREE.CylinderGeometry(0.66, 0.64, 0.2, 48)
      : new THREE.BoxGeometry(1.18, 0.2, 0.72);
    geometries.push(heelGeo);
    const heelMat = new THREE.MeshPhysicalMaterial({
      color: '#FFFFFF',
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: 0.45,
      clearcoat: 1.0,
    });
    materials.push(heelMat);
    const heelMesh = new THREE.Mesh(heelGeo, heelMat);
    heelMesh.position.y = 0.11;
    heelMesh.renderOrder = 1;
    bottleGroup.add(heelMesh);

    // 3. Inner Perfume Liquid Core
    const liquidGeo = isApothecary
      ? new THREE.CylinderGeometry(0.6, 0.6, 1.24, 40)
      : new THREE.BoxGeometry(1.16, 1.24, 0.66);
    geometries.push(liquidGeo);
    const liquidMat = new THREE.MeshPhysicalMaterial({
      color: product.bottle3D.liquidColor,
      roughness: 0.08,
      metalness: 0.04,
      transparent: true,
      opacity: 0.88,
      clearcoat: 0.85,
      ior: 1.38,
    });
    materials.push(liquidMat);
    const liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
    liquidMesh.position.y = 0.84;
    liquidMesh.renderOrder = 2;
    bottleGroup.add(liquidMesh);

    // 4. Atomizer Dip Tube Inside Liquid
    const tubeGeo = new THREE.CylinderGeometry(0.018, 0.018, 1.42, 12);
    geometries.push(tubeGeo);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: '#EAE3D2',
      transparent: true,
      opacity: 0.65,
      roughness: 0.2,
    });
    materials.push(tubeMat);
    const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
    tubeMesh.position.y = 0.94;
    tubeMesh.renderOrder = 2;
    bottleGroup.add(tubeMesh);

    // 5. Stepped Metallic Collar & Neck
    const collarGeo = new THREE.CylinderGeometry(0.25, 0.3, 0.18, 40);
    geometries.push(collarGeo);
    const collarMesh = new THREE.Mesh(collarGeo, brushedGoldMat);
    collarMesh.position.y = 1.78;
    collarMesh.castShadow = true;
    bottleGroup.add(collarMesh);

    const neckRingGeo = new THREE.TorusGeometry(0.255, 0.018, 14, 40);
    geometries.push(neckRingGeo);
    const neckRingMesh = new THREE.Mesh(neckRingGeo, brushedGoldMat);
    neckRingMesh.rotation.x = Math.PI / 2;
    neckRingMesh.position.y = 1.7;
    bottleGroup.add(neckRingMesh);

    // 6. Atomizer Spray Head (revealed when cap is lifted)
    const nozzleGroup = new THREE.Group();
    const nozzleBodyGeo = new THREE.CylinderGeometry(0.145, 0.155, 0.22, 32);
    geometries.push(nozzleBodyGeo);
    const nozzleBody = new THREE.Mesh(nozzleBodyGeo, brushedGoldMat);
    nozzleBody.position.y = 1.98;
    nozzleGroup.add(nozzleBody);

    const orificeGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.04, 16);
    geometries.push(orificeGeo);
    const orificeMat = new THREE.MeshStandardMaterial({
      color: '#171916',
      roughness: 0.4,
      metalness: 0.3,
    });
    materials.push(orificeMat);
    const orifice = new THREE.Mesh(orificeGeo, orificeMat);
    orifice.rotation.x = Math.PI / 2;
    orifice.position.set(0, 2.02, 0.145);
    nozzleGroup.add(orifice);
    bottleGroup.add(nozzleGroup);

    // 7. Sculpted Removable Cap (animates smoothly along Y)
    const capGroup = new THREE.Group();
    const capBaseY = 2.08;
    capGroup.position.y = capBaseY;

    if (product.bottle3D.capStyle === 'faceted') {
      const capGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.5, 8);
      geometries.push(capGeo);
      const capMesh = new THREE.Mesh(capGeo, brushedGoldMat);
      capMesh.castShadow = true;
      capGroup.add(capMesh);
    } else if (product.bottle3D.capStyle === 'crown') {
      const lowerCapGeo = new THREE.CylinderGeometry(0.31, 0.29, 0.36, 32);
      const upperCapGeo = new THREE.CylinderGeometry(0.24, 0.31, 0.16, 32);
      geometries.push(lowerCapGeo, upperCapGeo);
      const lower = new THREE.Mesh(lowerCapGeo, brushedGoldMat);
      const upper = new THREE.Mesh(upperCapGeo, brushedGoldMat);
      upper.position.y = 0.26;
      lower.castShadow = true;
      upper.castShadow = true;
      capGroup.add(lower, upper);
    } else {
      const capGeo = new THREE.CylinderGeometry(0.31, 0.31, 0.48, 48);
      geometries.push(capGeo);
      const capMesh = new THREE.Mesh(capGeo, brushedGoldMat);
      capMesh.castShadow = true;
      capGroup.add(capMesh);

      const capBevelGeo = new THREE.TorusGeometry(0.295, 0.015, 12, 48);
      geometries.push(capBevelGeo);
      const capBevel = new THREE.Mesh(capBevelGeo, brushedGoldMat);
      capBevel.rotation.x = Math.PI / 2;
      capBevel.position.y = 0.24;
      capGroup.add(capBevel);
    }
    bottleGroup.add(capGroup);

    // 8. Front Embossed Plaque with Procedural CanvasTexture
    const labelTex = createLabelTexture(product, maxAnisotropy);
    textures.push(labelTex);
    const labelGeo = new THREE.PlaneGeometry(0.84, 1.05);
    geometries.push(labelGeo);
    const labelMat = new THREE.MeshStandardMaterial({
      map: labelTex,
      roughness: 0.42,
      metalness: 0.15,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    materials.push(labelMat);
    const labelMesh = new THREE.Mesh(labelGeo, labelMat);
    labelMesh.position.set(
      0,
      0.88,
      isApothecary ? 0.728 : isFaceted ? 0.468 : 0.508
    );
    labelMesh.renderOrder = 4;
    bottleGroup.add(labelMesh);

    scene.add(bottleGroup);

    // Pre-warm shaders once on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Animation & On-Demand Render Loop
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || !gl.fenceSync) {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } catch {
        frameId = window.setTimeout(cb, 80);
      }
    }

    const onControlStart = () => {
      stateRef.current.resetRequested = false;
    };
    controls.addEventListener('start', onControlStart);

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);

      // Smooth cap animation using exponential damp
      const desiredCapY = stateRef.current.capOpen ? capBaseY + 0.62 : capBaseY;
      _targetCapPos.set(0, desiredCapY, 0);
      capGroup.position.y = THREE.MathUtils.damp(
        capGroup.position.y,
        _targetCapPos.y,
        7.5,
        delta
      );

      // Smooth lighting mood color transition
      const isNocturne = stateRef.current.lightingMood === 'nocturne';
      const targetBg = isNocturne ? nocturneBg : atelierBg;
      (scene.background as THREE.Color).lerp(targetBg, 1 - Math.exp(-5 * delta));
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(scene.background as THREE.Color);
      }
      hemiLight.intensity = THREE.MathUtils.damp(
        hemiLight.intensity,
        isNocturne ? 0.45 : 0.85,
        6,
        delta
      );
      rimLight.intensity = THREE.MathUtils.damp(
        rimLight.intensity,
        isNocturne ? 2.4 : 1.5,
        6,
        delta
      );

      // Smooth reset camera transition
      if (stateRef.current.resetRequested) {
        _targetCamPos.set(0.35, 1.15, 5.25);
        camera.position.lerp(_targetCamPos, 1 - Math.exp(-6 * delta));
        controls.target.lerp(_targetLookAt, 1 - Math.exp(-6 * delta));
        if (camera.position.distanceTo(_targetCamPos) < 0.02) {
          stateRef.current.resetRequested = false;
        }
      }

      // Gentle idle rotation on GPU when enabled
      if (stateRef.current.autoRotate && !isSoftwareGl) {
        bottleGroup.rotation.y += delta * 0.34;
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 260);
      const h = Math.max(container.clientHeight, 260);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Expose reset helper via custom event on container
    const handleResetEvent = () => {
      stateRef.current.resetRequested = true;
      bottleGroup.rotation.y = 0;
    };
    container.addEventListener('elixir-reset-camera', handleResetEvent);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      container.removeEventListener('elixir-reset-camera', handleResetEvent);
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTexture.dispose();
      renderer.dispose();
    };
  }, [product]);

  const triggerReset = () => {
    mountRef.current?.dispatchEvent(new CustomEvent('elixir-reset-camera'));
  };

  if (webglFailed) {
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <BottleCssFallback
          product={product}
          capOpen={capOpen}
          onToggleCap={() => setCapOpen((v) => !v)}
          lightingMood={lightingMood}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden border border-[#171916]/10 ${
        lightingMood === 'nocturne' ? 'bg-[#0E1F1B]' : 'bg-[#EFE8DB]'
      } ${className}`}
    >
      {/* Dedicated WebGL Mount Container */}
      <div
        ref={mountRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        aria-label={`Interactive 3D flacon viewer for ${product.name}`}
      />

      {/* Minimal Top-Left Specimen Title */}
      <div className="pointer-events-none absolute top-4 left-4 z-10">
        <p
          className={`text-[11px] tracking-[0.2em] uppercase ${
            lightingMood === 'nocturne' ? 'text-[#C6A46C]' : 'text-[#123B32]'
          }`}
        >
          Interactive 3D Flacon
        </p>
        <p
          className={`font-serif-display text-lg font-semibold ${
            lightingMood === 'nocturne' ? 'text-[#F7F3EB]' : 'text-[#171916]'
          }`}
        >
          {product.name}
        </p>
      </div>

      {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
      <div
        className={`absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center transition-transform duration-300 ${
          controlsCollapsed ? 'translate-y-[calc(100%-26px)]' : 'translate-y-0'
        }`}
      >
        <button
          type="button"
          onClick={() => setControlsCollapsed((v) => !v)}
          className="mb-1 flex items-center gap-1.5 border border-[#C6A46C]/40 bg-[#171916]/90 px-3 py-1 text-[11px] tracking-wider text-[#F7F3EB] uppercase transition-colors hover:bg-[#123B32]"
        >
          {controlsCollapsed ? (
            <>
              <Eye className="h-3 w-3 text-[#C6A46C]" /> Show Studio Controls
            </>
          ) : (
            <>
              <EyeOff className="h-3 w-3 text-[#C6A46C]" /> Hide Controls
            </>
          )}
        </button>

        {!compact && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 border border-[#C6A46C]/30 bg-[#171916]/92 px-3 py-2 text-xs text-[#F7F3EB] shadow-xl">
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 whitespace-nowrap transition-colors ${
                autoRotate
                  ? 'bg-[#123B32] text-[#C6A46C]'
                  : 'text-[#F7F3EB]/80 hover:text-[#F7F3EB]'
              }`}
            >
              <RotateCw className="h-3.5 w-3.5" />
              {autoRotate ? 'Auto-Rotate On' : 'Auto-Rotate Off'}
            </button>

            <span className="h-4 w-px bg-white/15" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setCapOpen((v) => !v)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 whitespace-nowrap transition-colors ${
                capOpen
                  ? 'bg-[#123B32] text-[#C6A46C]'
                  : 'text-[#F7F3EB]/80 hover:text-[#F7F3EB]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              {capOpen ? 'Close Cap' : 'Lift Cap'}
            </button>

            <span className="h-4 w-px bg-white/15" aria-hidden="true" />

            <button
              type="button"
              onClick={() =>
                setLightingMood((m) => (m === 'atelier' ? 'nocturne' : 'atelier'))
              }
              className="flex items-center gap-1.5 px-2.5 py-1.5 whitespace-nowrap text-[#F7F3EB]/85 transition-colors hover:text-[#C6A46C]"
            >
              <SunMedium className="h-3.5 w-3.5 text-[#C6A46C]" />
              {lightingMood === 'atelier' ? 'Atelier Light' : 'Nocturne Mood'}
            </button>

            <span className="h-4 w-px bg-white/15" aria-hidden="true" />

            <button
              type="button"
              onClick={triggerReset}
              className="flex items-center gap-1.5 px-2.5 py-1.5 whitespace-nowrap text-[#F7F3EB]/80 transition-colors hover:text-[#C6A46C]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        )}

        {compact && (
          <div className="flex items-center gap-1.5 border border-[#C6A46C]/30 bg-[#171916]/92 px-2.5 py-1.5 text-[11px] text-[#F7F3EB]">
            <button
              type="button"
              onClick={() => setCapOpen((v) => !v)}
              className="px-2 py-1 whitespace-nowrap hover:text-[#C6A46C]"
            >
              {capOpen ? 'Close Cap' : 'Lift Cap'}
            </button>
            <span className="h-3 w-px bg-white/15" aria-hidden="true" />
            <button
              type="button"
              onClick={() =>
                setLightingMood((m) => (m === 'atelier' ? 'nocturne' : 'atelier'))
              }
              className="px-2 py-1 whitespace-nowrap hover:text-[#C6A46C]"
            >
              {lightingMood === 'atelier' ? 'Nocturne' : 'Atelier'}
            </button>
            <span className="h-3 w-px bg-white/15" aria-hidden="true" />
            <button
              type="button"
              onClick={triggerReset}
              className="px-2 py-1 whitespace-nowrap hover:text-[#C6A46C]"
            >
              Reset
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
