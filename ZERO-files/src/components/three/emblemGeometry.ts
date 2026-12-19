import * as THREE from 'three';

export interface EmblemTextures {
  albedoMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  particleMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

export interface EmblemComposite {
  root: THREE.Group;
  upperHalfGroup: THREE.Group;
  lowerHalfGroup: THREE.Group;
  outerHaloGroup: THREE.Group;
  outerHaloSecondary: THREE.Mesh;
  chronoTicks: THREE.InstancedMesh;
  innerCollar: THREE.Mesh;
  innerCore: THREE.Mesh;
  innerGlowRing: THREE.Mesh;
  seamGlowMat: THREE.MeshStandardMaterial;
  glowRingMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

/**
 * Generates procedural brushed concentric albedo, roughness, and lathe-turned
 * normal maps matching the diagonal-slashed circular emblem (zero text).
 */
export function createEmblemTextures(maxAnisotropy: number): EmblemTextures {
  const size = 1024;
  const cx = size / 2;
  const cy = size / 2;

  // 1. Albedo CanvasTexture (sRGB)
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, size, size);

  const outerPx = size * 0.5;
  const innerPx = size * (0.62 / 1.65) * 0.5;

  const baseGrad = ctx.createRadialGradient(cx, cy, innerPx, cx, cy, outerPx);
  baseGrad.addColorStop(0.0, '#ffffff');
  baseGrad.addColorStop(0.55, '#f1f5f9');
  baseGrad.addColorStop(0.75, '#cbd5e1');
  baseGrad.addColorStop(0.89, '#334155');
  baseGrad.addColorStop(1.0, '#090b10');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Signature concentric brushed arc strokes fading near outer rim
  for (let i = 0; i < 420; i++) {
    const t = i / 420;
    const r = innerPx + (outerPx - innerPx) * (0.42 + 0.58 * t);
    const startAngle = ((i * 137.5) % 360) * (Math.PI / 180);
    const span = (0.3 + ((i * 29) % 100) / 75) * Math.PI;
    const isLight = i % 3 !== 0;
    const alpha = t < 0.32 ? 0.18 : t < 0.72 ? 0.45 : 0.7;

    ctx.beginPath();
    ctx.arc(cx, cy, r, startAngle, startAngle + span);
    ctx.lineWidth = 0.8 + (i % 4) * 0.65;
    ctx.strokeStyle = isLight
      ? `rgba(255, 255, 255, ${alpha * (1 - t * 0.4)})`
      : `rgba(8, 10, 15, ${alpha * (0.35 + t * 0.65)})`;
    ctx.stroke();
  }

  // Fine inner micro-turned metallic striations
  for (let i = 0; i < 200; i++) {
    const r = innerPx + (outerPx - innerPx) * (0.03 + (i / 200) * 0.58);
    const a0 = ((i * 73) % 360) * (Math.PI / 180);
    ctx.beginPath();
    ctx.arc(cx, cy, r, a0, a0 + Math.PI * 0.72);
    ctx.lineWidth = 0.7;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.2)' : 'rgba(100, 116, 139, 0.14)';
    ctx.stroke();
  }

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.anisotropy = maxAnisotropy;
  albedoMap.needsUpdate = true;

  // 2. Roughness CanvasTexture (Linear - NoColorSpace)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 512;
  roughCanvas.height = 512;
  const rCtx = roughCanvas.getContext('2d')!;
  const rHalf = 256;

  rCtx.fillStyle = '#363636';
  rCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) {
    const t = i / 260;
    const rad = 78 + t * 176;
    const v = Math.round(38 + t * 105 + (i % 7) * 9);
    rCtx.beginPath();
    rCtx.arc(rHalf, rHalf, rad, 0, Math.PI * 2);
    rCtx.lineWidth = 1.25;
    rCtx.strokeStyle = `rgb(${v},${v},${v})`;
    rCtx.stroke();
  }
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.anisotropy = maxAnisotropy;
  roughnessMap.needsUpdate = true;

  // 3. Procedural Concentric Lathe-Turned Normal Map (Linear DataTexture)
  const nSize = 512;
  const nData = new Uint8Array(nSize * nSize * 4);
  const nHalf = nSize / 2;
  for (let y = 0; y < nSize; y++) {
    for (let x = 0; x < nSize; x++) {
      const dx = (x - nHalf) / nHalf;
      const dy = (y - nHalf) / nHalf;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx);

      let nx = 0;
      let ny = 0;
      if (dist > 0.001) {
        // High-frequency radial concentric groove wave + subtle angular brush modulation
        const grooveSlope =
          Math.cos(dist * 185.0) * 0.22 +
          Math.cos(dist * 72.0 + Math.sin(angle * 3.0) * 0.4) * 0.12;
        const ux = dx / dist;
        const uy = dy / dist;
        nx = ux * grooveSlope;
        ny = uy * grooveSlope;
      }
      const nz = Math.sqrt(Math.max(0.1, 1.0 - nx * nx - ny * ny));
      const idx = (y * nSize + x) * 4;
      nData[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      nData[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nData[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      nData[idx + 3] = 255;
    }
  }
  const normalMap = new THREE.DataTexture(nData, nSize, nSize, THREE.RGBAFormat);
  normalMap.minFilter = THREE.LinearMipmapLinearFilter;
  normalMap.magFilter = THREE.LinearFilter;
  normalMap.generateMipmaps = true;
  normalMap.anisotropy = maxAnisotropy;
  normalMap.needsUpdate = true;

  // 4. Optical Bokeh Glow Sprite for atmospheric particles
  const pCanvas = document.createElement('canvas');
  pCanvas.width = 64;
  pCanvas.height = 64;
  const pCtx = pCanvas.getContext('2d')!;
  const pGrad = pCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
  pGrad.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
  pGrad.addColorStop(0.28, 'rgba(186, 230, 253, 0.72)');
  pGrad.addColorStop(0.6, 'rgba(56, 189, 248, 0.22)');
  pGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
  pCtx.fillStyle = pGrad;
  pCtx.fillRect(0, 0, 64, 64);
  const particleMap = new THREE.CanvasTexture(pCanvas);
  particleMap.colorSpace = THREE.SRGBColorSpace;
  particleMap.needsUpdate = true;

  // 5. Soft radial contact shadow beneath emblem
  const sCanvas = document.createElement('canvas');
  sCanvas.width = 256;
  sCanvas.height = 256;
  const sCtx = sCanvas.getContext('2d')!;
  const sGrad = sCtx.createRadialGradient(128, 128, 10, 128, 128, 124);
  sGrad.addColorStop(0.0, 'rgba(0, 0, 0, 0.92)');
  sGrad.addColorStop(0.5, 'rgba(0, 0, 0, 0.38)');
  sGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 256, 256);
  const contactShadowMap = new THREE.CanvasTexture(sCanvas);
  contactShadowMap.colorSpace = THREE.SRGBColorSpace;
  contactShadowMap.needsUpdate = true;

  return {
    albedoMap,
    roughnessMap,
    normalMap,
    particleMap,
    contactShadowMap,
    dispose: () => {
      albedoMap.dispose();
      roughnessMap.dispose();
      normalMap.dispose();
      particleMap.dispose();
      contactShadowMap.dispose();
    },
  };
}

/**
 * Builds one symmetric extruded crescent half of the slashed circular emblem
 * bounded along the 45-degree line (y = x) with offset gapHalfWidth.
 */
function createSplitCrescentGeometry(
  innerRadius: number,
  outerRadius: number,
  gapHalfWidth: number,
  depth: number,
  bevelThickness: number,
  bevelSize: number
): THREE.ExtrudeGeometry {
  const safeGapIn = Math.min(gapHalfWidth, innerRadius * 0.88);
  const safeGapOut = Math.min(gapHalfWidth, outerRadius * 0.88);

  const inStart = Math.PI / 4 + Math.asin(safeGapIn / innerRadius);
  const inEnd = (5 * Math.PI) / 4 - Math.asin(safeGapIn / innerRadius);
  const outStart = Math.PI / 4 + Math.asin(safeGapOut / outerRadius);
  const outEnd = (5 * Math.PI) / 4 - Math.asin(safeGapOut / outerRadius);

  const shape = new THREE.Shape();
  shape.moveTo(
    Math.cos(inStart) * innerRadius,
    Math.sin(inStart) * innerRadius
  );
  shape.absarc(0, 0, innerRadius, inStart, inEnd, false);
  shape.lineTo(
    Math.cos(outEnd) * outerRadius,
    Math.sin(outEnd) * outerRadius
  );
  shape.absarc(0, 0, outerRadius, outEnd, outStart, true);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 8,
    curveSegments: 96,
  });

  geometry.translate(0, 0, -depth / 2);

  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  const span = outerRadius * 2.08;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, x / span + 0.5, y / span + 0.5);
  }
  uv.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeTangents();
  return geometry;
}

/**
 * Builds a 9-part precision mechanical composite sculpture of the slashed
 * circular emblem with concentric brushed titanium, chamfered bevels, optical
 * edge filaments, and instanced radial chrono-index perimeter markers (no text).
 */
export function buildEmblemComposite(
  textures: EmblemTextures,
  isSoftwareGl: boolean
): EmblemComposite {
  const root = new THREE.Group();
  const upperHalfGroup = new THREE.Group();
  const lowerHalfGroup = new THREE.Group();
  const outerHaloGroup = new THREE.Group();

  // Materials with >= 0.25 roughness/metalness contrast across adjacent layers
  const brushedPlatinumMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.albedoMap,
    roughnessMap: textures.roughnessMap,
    normalMap: textures.normalMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.24,
    metalness: 0.72,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    anisotropy: isSoftwareGl ? 0 : 0.85,
    envMapIntensity: 1.55,
  });

  const outerRimTitaniumMat = new THREE.MeshPhysicalMaterial({
    color: 0x94a3b8,
    map: textures.albedoMap,
    roughnessMap: textures.roughnessMap,
    normalMap: textures.normalMap,
    normalScale: new THREE.Vector2(0.2, 0.2),
    roughness: 0.45,
    metalness: 0.9,
    clearcoat: 0.32,
    clearcoatRoughness: 0.26,
    envMapIntensity: 1.35,
  });

  const innerChamferChromeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.12,
    metalness: 0.98,
    envMapIntensity: 1.75,
  });

  const machinedCollarMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.2,
    metalness: 0.95,
    envMapIntensity: 1.45,
  });

  const obsidianCoreMat = new THREE.MeshStandardMaterial({
    color: 0x07090e,
    roughness: 0.82,
    metalness: 0.12,
    envMapIntensity: 0.55,
  });

  const diagonalRailMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.12,
    metalness: 0.98,
    envMapIntensity: 1.7,
  });

  const seamGlowMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.25,
    roughness: 0.2,
    metalness: 0.4,
    toneMapped: false,
  });

  const glowRingMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x7dd3fc,
    emissiveIntensity: 1.15,
    roughness: 0.18,
    metalness: 0.5,
    toneMapped: false,
  });

  const haloRingMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.22,
    metalness: 0.94,
    envMapIntensity: 1.5,
  });

  const tickMetalMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.18,
    metalness: 0.95,
    envMapIntensity: 1.55,
  });

  // 1 & 2. Primary sculpted crescent halves
  const crescentGeo = createSplitCrescentGeometry(0.62, 1.58, 0.145, 0.36, 0.06, 0.045);
  const upperSlab = new THREE.Mesh(crescentGeo, brushedPlatinumMat);
  upperSlab.castShadow = !isSoftwareGl;
  upperSlab.receiveShadow = !isSoftwareGl;

  const lowerSlab = new THREE.Mesh(crescentGeo, brushedPlatinumMat);
  lowerSlab.rotation.z = Math.PI;
  lowerSlab.castShadow = !isSoftwareGl;
  lowerSlab.receiveShadow = !isSoftwareGl;

  // 3 & 4. Outer stepped dark-titanium brushed rims
  const outerRimGeo = createSplitCrescentGeometry(1.47, 1.74, 0.165, 0.22, 0.03, 0.025);
  const upperRim = new THREE.Mesh(outerRimGeo, outerRimTitaniumMat);
  upperRim.position.z = -0.028;
  upperRim.castShadow = !isSoftwareGl;
  upperRim.receiveShadow = !isSoftwareGl;

  const lowerRim = new THREE.Mesh(outerRimGeo, outerRimTitaniumMat);
  lowerRim.position.z = -0.028;
  lowerRim.rotation.z = Math.PI;
  lowerRim.castShadow = !isSoftwareGl;
  lowerRim.receiveShadow = !isSoftwareGl;

  // 5. Inner chrome chamfer bezel arcs framing central bore
  const innerChamferGeo = createSplitCrescentGeometry(0.60, 0.68, 0.148, 0.40, 0.02, 0.018);
  const upperInnerChamfer = new THREE.Mesh(innerChamferGeo, innerChamferChromeMat);
  upperInnerChamfer.position.z = 0.015;

  const lowerInnerChamfer = new THREE.Mesh(innerChamferGeo, innerChamferChromeMat);
  lowerInnerChamfer.position.z = 0.015;
  lowerInnerChamfer.rotation.z = Math.PI;

  // 6. Diagonal 45-degree mirror-chrome rails + recessed optical micro-filaments
  const railGeo = new THREE.BoxGeometry(0.90, 0.024, 0.34);
  const filamentGeo = new THREE.BoxGeometry(0.86, 0.008, 0.36);

  const upperRailTR = new THREE.Mesh(railGeo, diagonalRailMat);
  upperRailTR.rotation.z = Math.PI / 4;
  upperRailTR.position.set(0.675, 0.88, 0.0);

  const upperRailBL = new THREE.Mesh(railGeo, diagonalRailMat);
  upperRailBL.rotation.z = Math.PI / 4;
  upperRailBL.position.set(-0.88, -0.675, 0.0);

  const lowerRailTR = new THREE.Mesh(railGeo, diagonalRailMat);
  lowerRailTR.rotation.z = Math.PI / 4;
  lowerRailTR.position.set(0.88, 0.675, 0.0);

  const lowerRailBL = new THREE.Mesh(railGeo, diagonalRailMat);
  lowerRailBL.rotation.z = Math.PI / 4;
  lowerRailBL.position.set(-0.675, -0.88, 0.0);

  const upperSeamTR = new THREE.Mesh(filamentGeo, seamGlowMat);
  upperSeamTR.rotation.z = Math.PI / 4;
  upperSeamTR.position.set(0.667, 0.872, 0.0);

  const upperSeamBL = new THREE.Mesh(filamentGeo, seamGlowMat);
  upperSeamBL.rotation.z = Math.PI / 4;
  upperSeamBL.position.set(-0.872, -0.667, 0.0);

  const lowerSeamTR = new THREE.Mesh(filamentGeo, seamGlowMat);
  lowerSeamTR.rotation.z = Math.PI / 4;
  lowerSeamTR.position.set(0.872, 0.667, 0.0);

  const lowerSeamBL = new THREE.Mesh(filamentGeo, seamGlowMat);
  lowerSeamBL.rotation.z = Math.PI / 4;
  lowerSeamBL.position.set(-0.667, -0.872, 0.0);

  upperHalfGroup.add(
    upperSlab,
    upperRim,
    upperInnerChamfer,
    upperRailTR,
    upperRailBL,
    upperSeamTR,
    upperSeamBL
  );
  lowerHalfGroup.add(
    lowerSlab,
    lowerRim,
    lowerInnerChamfer,
    lowerRailTR,
    lowerRailBL,
    lowerSeamTR,
    lowerSeamBL
  );

  // 7. Central machined titanium bore collar + precision optical glow ring
  const collarGeo = new THREE.TorusGeometry(0.585, 0.036, 24, 84);
  const innerCollar = new THREE.Mesh(collarGeo, machinedCollarMat);
  innerCollar.castShadow = !isSoftwareGl;

  const glowRingGeo = new THREE.TorusGeometry(0.548, 0.011, 16, 84);
  const innerGlowRing = new THREE.Mesh(glowRingGeo, glowRingMat);
  innerGlowRing.position.z = 0.028;

  // 8. Recessed matte obsidian central core cylinder
  const coreGeo = new THREE.CylinderGeometry(0.545, 0.545, 0.12, 56);
  coreGeo.rotateX(Math.PI / 2);
  const innerCore = new THREE.Mesh(coreGeo, obsidianCoreMat);
  innerCore.position.z = -0.06;
  innerCore.receiveShadow = !isSoftwareGl;

  // 9. Precision orbital halo rings + 36 InstancedMesh radial index markers
  const haloPrimaryGeo = new THREE.TorusGeometry(2.04, 0.0085, 12, 128);
  const outerHaloPrimary = new THREE.Mesh(haloPrimaryGeo, haloRingMat);

  const haloSecondaryGeo = new THREE.TorusGeometry(2.26, 0.0055, 12, 128);
  const outerHaloSecondary = new THREE.Mesh(haloSecondaryGeo, haloRingMat);

  const tickGeo = new THREE.BoxGeometry(0.018, 0.085, 0.028);
  const tickCount = 36;
  const chronoTicks = new THREE.InstancedMesh(tickGeo, tickMetalMat, tickCount);
  const dummy = new THREE.Object3D();
  const tickTint = new THREE.Color();

  for (let i = 0; i < tickCount; i++) {
    const theta = (i / tickCount) * Math.PI * 2;
    const isMajor = i % 3 === 0;
    const rad = 2.15;
    dummy.position.set(Math.cos(theta) * rad, Math.sin(theta) * rad, 0);
    dummy.rotation.set(0, 0, theta - Math.PI / 2);
    dummy.scale.set(isMajor ? 1.45 : 0.85, isMajor ? 1.45 : 0.72, 1);
    dummy.updateMatrix();
    chronoTicks.setMatrixAt(i, dummy.matrix);
    tickTint.setHex(isMajor ? 0xf8fafc : 0x64748b);
    chronoTicks.setColorAt(i, tickTint);
  }
  chronoTicks.instanceMatrix.needsUpdate = true;
  if (chronoTicks.instanceColor) chronoTicks.instanceColor.needsUpdate = true;
  chronoTicks.computeBoundingSphere();

  outerHaloGroup.add(outerHaloPrimary, outerHaloSecondary, chronoTicks);

  root.add(
    upperHalfGroup,
    lowerHalfGroup,
    innerCollar,
    innerGlowRing,
    innerCore,
    outerHaloGroup
  );

  return {
    root,
    upperHalfGroup,
    lowerHalfGroup,
    outerHaloGroup,
    outerHaloSecondary,
    chronoTicks,
    innerCollar,
    innerCore,
    innerGlowRing,
    seamGlowMat,
    glowRingMat,
    dispose: () => {
      crescentGeo.dispose();
      outerRimGeo.dispose();
      innerChamferGeo.dispose();
      railGeo.dispose();
      filamentGeo.dispose();
      collarGeo.dispose();
      glowRingGeo.dispose();
      coreGeo.dispose();
      haloPrimaryGeo.dispose();
      haloSecondaryGeo.dispose();
      tickGeo.dispose();
      chronoTicks.dispose();

      brushedPlatinumMat.dispose();
      outerRimTitaniumMat.dispose();
      innerChamferChromeMat.dispose();
      machinedCollarMat.dispose();
      obsidianCoreMat.dispose();
      diagonalRailMat.dispose();
      seamGlowMat.dispose();
      glowRingMat.dispose();
      haloRingMat.dispose();
      tickMetalMat.dispose();
    },
  };
}
