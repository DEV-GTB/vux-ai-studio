// Dependency-free GLB generator. Returns a cube, sphere, or pyramid so the 3D
// workspace always has something real to render, even when every external 3D
// service is unavailable.

import { Buffer } from 'node:buffer';

const SHAPES = {
  cube: {
    vertices: [
      -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1,
      -1, -1, -1, -1, 1, -1, 1, 1, -1, 1, -1, -1,
      -1, 1, -1, -1, 1, 1, 1, 1, 1, 1, 1, -1,
      -1, -1, -1, 1, -1, -1, 1, -1, 1, -1, -1, 1,
      1, -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1,
      -1, -1, -1, -1, -1, 1, -1, 1, 1, -1, 1, -1,
    ],
    indices: [
      0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7,
      8, 9, 10, 8, 10, 11, 12, 13, 14, 12, 14, 15,
      16, 17, 18, 16, 18, 19, 20, 21, 22, 20, 22, 23,
    ],
  },
  pyramid: {
    vertices: [
      -1, -1, -1, 1, -1, -1, 1, -1, 1, -1, -1, 1,
      0, 1, 0,
    ],
    indices: [0, 1, 2, 0, 2, 3, 0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4],
  },
};

function sphere(radius = 1, segments = 16) {
  const vertices = [];
  const indices = [];
  for (let ring = 0; ring <= segments; ring += 1) {
    const phi = (Math.PI * ring) / segments;
    for (let sector = 0; sector <= segments; sector += 1) {
      const theta = (2 * Math.PI * sector) / segments;
      vertices.push(
        radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.cos(phi),
        radius * Math.sin(phi) * Math.sin(theta),
      );
    }
  }
  for (let ring = 0; ring < segments; ring += 1) {
    for (let sector = 0; sector < segments; sector += 1) {
      const first = ring * (segments + 1) + sector;
      const second = first + segments + 1;
      indices.push(first, second, first + 1, second, second + 1, first + 1);
    }
  }
  return { vertices, indices };
}

function pickShape(prompt) {
  const value = String(prompt || '').toLowerCase();
  if (/sphere|ball|globe|planet|orb/.test(value)) return 'sphere';
  if (/pyramid|cone|triangle|tent|roof/.test(value)) return 'pyramid';
  return 'cube';
}

export function generateSimple3DModel(prompt) {
  const shape = pickShape(prompt);
  const { vertices, indices } = shape === 'sphere' ? sphere(1, 16) : SHAPES[shape];

  const positionBuffer = new Float32Array(vertices);
  const indexBuffer = new Uint16Array(indices);
  const posBytes = positionBuffer.byteLength;
  const idxBytes = indexBuffer.byteLength;
  const posPadded = Math.ceil(posBytes / 4) * 4;
  const idxPadded = Math.ceil(idxBytes / 4) * 4;

  const gltf = {
    asset: { version: '2.0', generator: 'VUX AI' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1, mode: 4 }] }],
    accessors: [
      { bufferView: 0, byteOffset: 0, componentType: 5126, count: vertices.length / 3, type: 'VEC3', min: [-1, -1, -1], max: [1, 1, 1] },
      { bufferView: 1, byteOffset: 0, componentType: 5123, count: indices.length, type: 'SCALAR' },
    ],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: posBytes, target: 34962 },
      { buffer: 0, byteOffset: posPadded, byteLength: idxBytes, target: 34963 },
    ],
    buffers: [{ byteLength: posPadded + idxPadded }],
  };

  const jsonBytes = Buffer.from(JSON.stringify(gltf), 'utf8');
  const jsonPadded = Math.ceil(jsonBytes.length / 4) * 4;
  const jsonPadding = jsonPadded - jsonBytes.length;

  const binBuffer = Buffer.alloc(posPadded + idxPadded);
  Buffer.from(positionBuffer.buffer).copy(binBuffer, 0);
  Buffer.from(indexBuffer.buffer).copy(binBuffer, posPadded);

  const totalLength = 12 + 8 + jsonPadded + 8 + posPadded + idxPadded;
  const glb = Buffer.alloc(totalLength);

  glb.writeUInt32LE(0x46546c67, 0);
  glb.writeUInt32LE(2, 4);
  glb.writeUInt32LE(totalLength, 8);

  let offset = 12;
  glb.writeUInt32LE(jsonPadded, offset);
  glb.writeUInt32LE(0x4e4f534a, offset + 4);
  jsonBytes.copy(glb, offset + 8);
  for (let index = 0; index < jsonPadding; index += 1) {
    glb.writeUInt8(0x20, offset + 8 + jsonBytes.length + index);
  }
  offset += 8 + jsonPadded;

  glb.writeUInt32LE(posPadded + idxPadded, offset);
  glb.writeUInt32LE(0x004e4942, offset + 4);
  binBuffer.copy(glb, offset + 8);

  return glb;
}
