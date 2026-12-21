import * as THREE from 'three';

const sharedOutlineMat = new THREE.MeshBasicMaterial({
  color: 0x22172a, // Deep plum-ink outline typical of sunset anime
  side: THREE.BackSide,
});

export function createToonMat(
  color: THREE.ColorRepresentation,
  gradientMap: THREE.DataTexture,
  options?: {
    emissive?: THREE.ColorRepresentation;
    emissiveIntensity?: number;
    map?: THREE.Texture;
    side?: THREE.Side;
    transparent?: boolean;
    opacity?: number;
  }
): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap,
    emissive: options?.emissive ?? 0x000000,
    emissiveIntensity: options?.emissiveIntensity ?? 0,
    map: options?.map ?? null,
    side: options?.side ?? THREE.FrontSide,
    transparent: options?.transparent ?? false,
    opacity: options?.opacity ?? 1,
  });
}

export function addInkOutline(
  mesh: THREE.Mesh,
  thickness = 1.055
): THREE.Mesh {
  const outline = new THREE.Mesh(mesh.geometry, sharedOutlineMat);
  outline.scale.setScalar(thickness);
  outline.castShadow = false;
  outline.receiveShadow = false;
  mesh.add(outline);
  return outline;
}

export function createSlashArcGeometry(
  innerR: number,
  outerR: number,
  arcAngle: number,
  segments = 24
): THREE.BufferGeometry {
  const geom = new THREE.BufferGeometry();
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const angle = -arcAngle / 2 + t * arcAngle;
    const taper = Math.sin(t * Math.PI);
    const rOut = innerR + (outerR - innerR) * (0.25 + 0.75 * taper);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    positions.push(cos * innerR, 0, sin * innerR);
    uvs.push(t, 0);

    positions.push(cos * rOut, 0, sin * rOut);
    uvs.push(t, 1);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}
