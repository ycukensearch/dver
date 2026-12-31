// ============================================================
//  ДВЕРЬ · 3D-движок · WebGL2
//  Автоинстансинг · ленивые матрицы · декларативный PostFX
// ============================================================

// ---------- МАТЕМАТИКА ----------

export class Vec3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  clone() { return new Vec3(this.x, this.y, this.z); }
  add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
  sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
  scale(s) { this.x *= s; this.y *= s; this.z *= s; return this; }
  length() { return Math.hypot(this.x, this.y, this.z); }
  distanceTo(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); }
  toArray() { return [this.x, this.y, this.z]; }
}

export class Mat4 {
  constructor() { this.e = new Float32Array(16); this.identity(); }

  identity() {
    const e = this.e;
    e[0]=1;e[1]=0;e[2]=0;e[3]=0; e[4]=0;e[5]=1;e[6]=0;e[7]=0;
    e[8]=0;e[9]=0;e[10]=1;e[11]=0; e[12]=0;e[13]=0;e[14]=0;e[15]=1;
    return this;
  }

  copy(m) { this.e.set(m.e); return this; }

  multiply(b) {
    const a = this.e, bb = b.e;
    const r = new Float32Array(16);
    for (let i = 0; i < 4; i++) {
      const a0 = a[i], a1 = a[4+i], a2 = a[8+i], a3 = a[12+i];
      r[i]    = a0*bb[0] + a1*bb[1] + a2*bb[2]  + a3*bb[3];
      r[4+i]  = a0*bb[4] + a1*bb[5] + a2*bb[6]  + a3*bb[7];
      r[8+i]  = a0*bb[8] + a1*bb[9] + a2*bb[10] + a3*bb[11];
      r[12+i] = a0*bb[12]+ a1*bb[13]+ a2*bb[14] + a3*bb[15];
    }
    this.e.set(r);
    return this;
  }

  compose(p, r, s) {
    const cx = Math.cos(r.x * 0.5), sx = Math.sin(r.x * 0.5);
    const cy = Math.cos(r.y * 0.5), sy = Math.sin(r.y * 0.5);
    const cz = Math.cos(r.z * 0.5), sz = Math.sin(r.z * 0.5);
    const qx = sx*cy*cz + cx*sy*sz;
    const qy = cx*sy*cz - sx*cy*sz;
    const qz = cx*cy*sz + sx*sy*cz;
    const qw = cx*cy*cz - sx*sy*sz;
    const x2 = qx+qx, y2 = qy+qy, z2 = qz+qz;
    const xx = qx*x2, xy = qx*y2, xz = qx*z2;
    const yy = qy*y2, yz = qy*z2, zz = qz*z2;
    const wx = qw*x2, wy = qw*y2, wz = qw*z2;
    const e = this.e;
    e[0]=(1-(yy+zz))*s.x; e[1]=(xy+wz)*s.x;     e[2]=(xz-wy)*s.x;     e[3]=0;
    e[4]=(xy-wz)*s.y;     e[5]=(1-(xx+zz))*s.y; e[6]=(yz+wx)*s.y;     e[7]=0;
    e[8]=(xz+wy)*s.z;     e[9]=(yz-wx)*s.z;     e[10]=(1-(xx+yy))*s.z; e[11]=0;
    e[12]=p.x; e[13]=p.y; e[14]=p.z; e[15]=1;
    return this;
  }

  perspective(fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
    const e = this.e;
    e[0]=f/aspect; e[1]=0; e[2]=0;              e[3]=0;
    e[4]=0;        e[5]=f; e[6]=0;              e[7]=0;
    e[8]=0;        e[9]=0; e[10]=(far+near)*nf; e[11]=-1;
    e[12]=0;       e[13]=0; e[14]=2*far*near*nf; e[15]=0;
    return this;
  }

  invert() {
    const m = this.e;
    const i = new Float32Array(16);
    i[0]  =  m[5]*m[10]*m[15] - m[5]*m[11]*m[14] - m[9]*m[6]*m[15] + m[9]*m[7]*m[14] + m[13]*m[6]*m[11] - m[13]*m[7]*m[10];
    i[4]  = -m[4]*m[10]*m[15] + m[4]*m[11]*m[14] + m[8]*m[6]*m[15] - m[8]*m[7]*m[14] - m[12]*m[6]*m[11] + m[12]*m[7]*m[10];
    i[8]  =  m[4]*m[9]*m[15]  - m[4]*m[11]*m[13] - m[8]*m[5]*m[15] + m[8]*m[7]*m[13] + m[12]*m[5]*m[11] - m[12]*m[7]*m[9];
    i[12] = -m[4]*m[9]*m[14]  + m[4]*m[10]*m[13] + m[8]*m[5]*m[14] - m[8]*m[6]*m[13] - m[12]*m[5]*m[10] + m[12]*m[6]*m[9];
    i[1]  = -m[1]*m[10]*m[15] + m[1]*m[11]*m[14] + m[9]*m[2]*m[15] - m[9]*m[3]*m[14] - m[13]*m[2]*m[11] + m[13]*m[3]*m[10];
    i[5]  =  m[0]*m[10]*m[15] - m[0]*m[11]*m[14] - m[8]*m[2]*m[15] + m[8]*m[3]*m[14] + m[12]*m[2]*m[11] - m[12]*m[3]*m[10];
    i[9]  = -m[0]*m[9]*m[15]  + m[0]*m[11]*m[13] + m[8]*m[1]*m[15] - m[8]*m[3]*m[13] - m[12]*m[1]*m[11] + m[12]*m[3]*m[9];
    i[13] =  m[0]*m[9]*m[14]  - m[0]*m[10]*m[13] - m[8]*m[1]*m[14] + m[8]*m[2]*m[13] + m[12]*m[1]*m[10] - m[12]*m[2]*m[9];
    i[2]  =  m[1]*m[6]*m[15]  - m[1]*m[7]*m[14]  - m[5]*m[2]*m[15] + m[5]*m[3]*m[14] + m[13]*m[2]*m[7]  - m[13]*m[3]*m[6];
    i[6]  = -m[0]*m[6]*m[15]  + m[0]*m[7]*m[14]  + m[4]*m[2]*m[15] - m[4]*m[3]*m[14] - m[12]*m[2]*m[7]  + m[12]*m[3]*m[6];
    i[10] =  m[0]*m[5]*m[15]  - m[0]*m[7]*m[13]  - m[4]*m[1]*m[15] + m[4]*m[3]*m[13] + m[12]*m[1]*m[7]  - m[12]*m[3]*m[5];
    i[14] = -m[0]*m[5]*m[14]  + m[0]*m[6]*m[13]  + m[4]*m[1]*m[14] - m[4]*m[2]*m[13] - m[12]*m[1]*m[6]  + m[12]*m[2]*m[5];
    i[3]  = -m[1]*m[6]*m[11]  + m[1]*m[7]*m[10]  + m[5]*m[2]*m[11] - m[5]*m[3]*m[10] - m[9]*m[2]*m[7]   + m[9]*m[3]*m[6];
    i[7]  =  m[0]*m[6]*m[11]  - m[0]*m[7]*m[10]  - m[4]*m[2]*m[11] + m[4]*m[3]*m[10] + m[8]*m[2]*m[7]   - m[8]*m[3]*m[6];
    i[11] = -m[0]*m[5]*m[11]  + m[0]*m[7]*m[9]   + m[4]*m[1]*m[11] - m[4]*m[3]*m[9]  - m[8]*m[1]*m[7]   + m[8]*m[3]*m[5];
    i[15] =  m[0]*m[5]*m[10]  - m[0]*m[6]*m[9]   - m[4]*m[1]*m[10] + m[4]*m[2]*m[9]  + m[8]*m[1]*m[6]   - m[8]*m[2]*m[5];
    let det = m[0]*i[0] + m[1]*i[4] + m[2]*i[8] + m[3]*i[12];
    if (!det) return this.identity();
    det = 1 / det;
    for (let k = 0; k < 16; k++) this.e[k] = i[k] * det;
    return this;
  }
}

const _PLANES = [0,1,2,3,4,5].map(() => new Float32Array(4));

export function extractFrustumPlanes(m, planes = _PLANES) {
  const e = m.e;
  const m0=e[0],m1=e[1],m2=e[2],m3=e[3],m4=e[4],m5=e[5],m6=e[6],m7=e[7],
        m8=e[8],m9=e[9],m10=e[10],m11=e[11],m12=e[12],m13=e[13],m14=e[14],m15=e[15];
  planes[0][0]=m3+m0; planes[0][1]=m7+m4; planes[0][2]=m11+m8;  planes[0][3]=m15+m12;
  planes[1][0]=m3-m0; planes[1][1]=m7-m4; planes[1][2]=m11-m8;  planes[1][3]=m15-m12;
  planes[2][0]=m3+m1; planes[2][1]=m7+m5; planes[2][2]=m11+m9;  planes[2][3]=m15+m13;
  planes[3][0]=m3-m1; planes[3][1]=m7-m5; planes[3][2]=m11-m9;  planes[3][3]=m15-m13;
  planes[4][0]=m3+m2; planes[4][1]=m7+m6; planes[4][2]=m11+m10; planes[4][3]=m15+m14;
  planes[5][0]=m3-m2; planes[5][1]=m7-m6; planes[5][2]=m11-m10; planes[5][3]=m15-m14;
  for (const p of planes) {
    const l = Math.hypot(p[0], p[1], p[2]) || 1;
    p[0]/=l; p[1]/=l; p[2]/=l; p[3]/=l;
  }
  return planes;
}

export function sphereInFrustum(planes, x, y, z, r) {
  for (let i = 0; i < 6; i++) {
    const p = planes[i];
    if (p[0]*x + p[1]*y + p[2]*z + p[3] < -r) return false;
  }
  return true;
}

// ---------- ГРАФ СЦЕНЫ ----------

export class Node {
  constructor(name = '') {
    this.name = name;
    this.position = new Vec3();
    this.rotation = new Vec3();
    this.scale = new Vec3(1, 1, 1);
    this.visible = true;
    this.parent = null;
    this.children = [];
    this.components = [];
    this.userData = {};
    this.localMatrix = new Mat4();
    this.worldMatrix = new Mat4();
    this._localDirty = true;
    this._worldDirty = true;
  }
  markDirty() {
    this._localDirty = true;
    this._worldDirty = true;
    return this;
  }
  add(...nodes) {
    for (const n of nodes) {
      if (n.parent) n.parent.remove(n);
      n.parent = this;
      this.children.push(n);
      n._worldDirty = true;
    }
    return this;
  }
  remove(node) {
    const i = this.children.indexOf(node);
    if (i >= 0) { this.children.splice(i, 1); node.parent = null; }
    return this;
  }
  addComponent(c) { c.node = this; this.components.push(c); return c; }
  traverse(fn) { fn(this); for (const c of this.children) c.traverse(fn); }
  updateWorld(parentWorld = null, parentDirty = true) {
    if (this._localDirty) {
      this.localMatrix.compose(this.position, this.rotation, this.scale);
      this._localDirty = false;
      this._worldDirty = true;
    }
    let branchDirty = parentDirty;
    if (this._worldDirty || parentDirty) {
      if (parentWorld) this.worldMatrix.multiply(parentWorld, this.localMatrix);
      else this.worldMatrix.copy(this.localMatrix);
      this._worldDirty = false;
      branchDirty = true;
    }
    for (const c of this.children) c.updateWorld(this.worldMatrix, branchDirty);
  }
  getWorldPosition(out = new Vec3()) {
    const e = this.worldMatrix.e;
    return out.set(e[12], e[13], e[14]);
  }
}

export class Mesh extends Node {
  constructor(geometry, material) {
    super();
    this.isMesh = true;
    this.geometry = geometry;
    this.material = material;
    this.instanceColor = [1, 1, 1];
  }
}

// ---------- КАМЕРА ----------

export class Camera extends Node {
  constructor(fov = 55, near = 0.1, far = 2000) {
    super('Camera');
    this.fov = fov; this.near = near; this.far = far; this.aspect = 1;
    this.projectionMatrix = new Mat4();
    this.viewMatrix = new Mat4();
    this.viewProjectionMatrix = new Mat4();
    this.updateProjection();
  }
  updateProjection() {
    this.projectionMatrix.perspective((this.fov * Math.PI) / 180, this.aspect, this.near, this.far);
    return this;
  }
  updateMatrices() {
    this.viewMatrix.copy(this.worldMatrix).invert();
    this.viewProjectionMatrix.copy(this.projectionMatrix).multiply(this.viewMatrix);
    return this;
  }
}

// ---------- ГЕОМЕТРИЯ ----------

let _geoId = 0;

export class Geometry {
  constructor(gl, { positions, normals, uvs, indices }) {
    this.gl = gl;
    this.id = _geoId++;
    this.attributes = [];
    this.attributes.push(this._attr(0, new Float32Array(positions), 3));
    if (normals) this.attributes.push(this._attr(1, new Float32Array(normals), 3));
    if (uvs)     this.attributes.push(this._attr(2, new Float32Array(uvs), 2));

    if (indices) {
      this.indexCount = indices.length;
      this.indexType = indices.length > 65535 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
      this.indexBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,
        this.indexType === gl.UNSIGNED_INT ? new Uint32Array(indices) : new Uint16Array(indices),
        gl.STATIC_DRAW);
    } else {
      this.indexCount = positions.length / 3;
      this.indexType = null;
      this.indexBuffer = null;
    }

    // bounding-сфера (для frustum culling) + AABB (для коллизий)
    let maxR = 0;
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (let i = 0; i < positions.length; i += 3) {
      const x = positions[i], y = positions[i + 1], z = positions[i + 2];
      const r = Math.hypot(x, y, z);
      if (r > maxR) maxR = r;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }
    this.boundingRadius = maxR;
    this.boundingHalf = {
      x: (maxX - minX) / 2,
      y: (maxY - minY) / 2,
      z: (maxZ - minZ) / 2,
    };
  }

  _attr(location, data, size) {
    const gl = this.gl;
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return { location, buffer, size };
  }

  static box(gl, w = 1, h = 1, d = 1) {
    const hw = w/2, hh = h/2, hd = d/2;
    const faces = [
      { n: [0,0,1],  v: [[-hw,-hh,hd],[hw,-hh,hd],[hw,hh,hd],[-hw,hh,hd]] },
      { n: [0,0,-1], v: [[hw,-hh,-hd],[-hw,-hh,-hd],[-hw,hh,-hd],[hw,hh,-hd]] },
      { n: [1,0,0],  v: [[hw,-hh,hd],[hw,-hh,-hd],[hw,hh,-hd],[hw,hh,hd]] },
      { n: [-1,0,0], v: [[-hw,-hh,-hd],[-hw,-hh,hd],[-hw,hh,hd],[-hw,hh,-hd]] },
      { n: [0,1,0],  v: [[-hw,hh,hd],[hw,hh,hd],[hw,hh,-hd],[-hw,hh,-hd]] },
      { n: [0,-1,0], v: [[-hw,-hh,-hd],[hw,-hh,-hd],[hw,-hh,hd],[-hw,-hh,hd]] },
    ];
    const positions = [], normals = [], uvs = [], indices = [];
    let base = 0;
    for (const f of faces) {
      for (const v of f.v) { positions.push(...v); normals.push(...f.n); }
      uvs.push(0,0, 1,0, 1,1, 0,1);
      indices.push(base, base+1, base+2, base, base+2, base+3);
      base += 4;
    }
    return new Geometry(gl, { positions, normals, uvs, indices });
  }

  static sphere(gl, radius = 1, wSeg = 32, hSeg = 16) {
    const positions = [], normals = [], uvs = [], indices = [];
    const row = wSeg + 1;
    for (let y = 0; y <= hSeg; y++) {
      const v = y / hSeg, theta = v * Math.PI;
      for (let x = 0; x <= wSeg; x++) {
        const u = x / wSeg, phi = u * Math.PI * 2;
        const nx = -Math.cos(phi) * Math.sin(theta);
        const ny = Math.cos(theta);
        const nz = Math.sin(phi) * Math.sin(theta);
        positions.push(nx*radius, ny*radius, nz*radius);
        normals.push(nx, ny, nz);
        uvs.push(u, 1 - v);
      }
    }
    for (let y = 0; y < hSeg; y++) {
      for (let x = 0; x < wSeg; x++) {
        const a = y*row + x + 1, b = y*row + x, c = (y+1)*row + x, d = (y+1)*row + x + 1;
        if (y !== 0) indices.push(a, b, d);
        if (y !== hSeg - 1) indices.push(b, c, d);
      }
    }
    return new Geometry(gl, { positions, normals, uvs, indices });
  }

  static plane(gl, w = 1, h = 1) {
    const hw = w/2, hh = h/2;
    return new Geometry(gl, {
      positions: [-hw,-hh,0, hw,-hh,0, hw,hh,0, -hw,hh,0],
      normals:   [0,0,1, 0,0,1, 0,0,1, 0,0,1],
      uvs:       [0,0, 1,0, 1,1, 0,1],
      indices:   [0,1,2, 0,2,3],
    });
  }

  static torus(gl, R = 1, r = 0.4, radSeg = 16, tubSeg = 48) {
    const positions = [], normals = [], uvs = [], indices = [];
    const row = tubSeg + 1;
    for (let j = 0; j <= radSeg; j++) {
      const v = (j / radSeg) * Math.PI * 2;
      const sinV = Math.sin(v), cosV = Math.cos(v);
      for (let i = 0; i <= tubSeg; i++) {
        const u = (i / tubSeg) * Math.PI * 2;
        const cosU = Math.cos(u), sinU = Math.sin(u);
        const nx = cosU * cosV, ny = sinV, nz = sinU * cosV;
        positions.push(cosU*R + nx*r, ny*r, sinU*R + nz*r);
        normals.push(nx, ny, nz);
        uvs.push(i / tubSeg, j / radSeg);
      }
    }
    for (let j = 0; j < radSeg; j++) {
      for (let i = 0; i < tubSeg; i++) {
        const a = row*(j+1) + i, b = row*j + i, c = row*j + i + 1, d = row*(j+1) + i + 1;
        indices.push(a, b, d, b, c, d);
      }
    }
    return new Geometry(gl, { positions, normals, uvs, indices });
  }
}

// ---------- МАТЕРИАЛ ----------

const VERT = `#version 300 es
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec2 aUV;
layout(location=3) in vec4 aM0;
layout(location=4) in vec4 aM1;
layout(location=5) in vec4 aM2;
layout(location=6) in vec4 aM3;
layout(location=7) in vec4 aColor;
uniform mat4 uView;
uniform mat4 uProjection;
out vec3 vWorldPos;
out vec3 vNormal;
out vec2 vUV;
out vec4 vColor;
void main() {
  mat4 model = mat4(aM0, aM1, aM2, aM3);
  vec4 wp = model * vec4(aPosition, 1.0);
  vWorldPos = wp.xyz;
  vNormal = normalize(mat3(model) * aNormal);
  vUV = aUV;
  vColor = aColor;
  gl_Position = uProjection * uView * wp;
}`;

const FRAG = `#version 300 es
precision highp float;
in vec3 vWorldPos;
in vec3 vNormal;
in vec2 vUV;
in vec4 vColor;
out vec4 fragColor;
uniform vec3 uBaseColor;
uniform vec3 uEmissive;
uniform float uRoughness;
uniform float uMetallic;
uniform float uUseInstanceColor;
uniform vec3 uCameraPos;
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform vec3 uAmbientSky;
uniform vec3 uAmbientGround;
void main() {
  vec3 base = mix(uBaseColor, vColor.rgb, uUseInstanceColor);
  vec3 N = normalize(vNormal);
  vec3 L = normalize(uLightDir);
  vec3 V = normalize(uCameraPos - vWorldPos);
  vec3 H = normalize(L + V);
  vec3 ambient = mix(uAmbientGround, uAmbientSky, N.y * 0.5 + 0.5);
  float diff = max(dot(N, L), 0.0);
  float shin = mix(256.0, 4.0, uRoughness);
  float spec = pow(max(dot(N, H), 0.0), shin) * (1.0 - uRoughness) * (0.3 + uMetallic);
  vec3 color = base * (ambient + uLightColor * diff) + uLightColor * spec + uEmissive;
  color = pow(max(color, 0.0), vec3(1.0 / 2.2));
  fragColor = vec4(color, 1.0);
}`;

let _matId = 0;

export class Material {
  constructor(opts = {}) {
    this.id = _matId++;
    this.vertex = opts.vertex || VERT;
    this.fragment = opts.fragment || FRAG;
    this.uniforms = {
      uBaseColor: opts.color ?? [0.8, 0.8, 0.85],
      uEmissive: opts.emissive ?? [0, 0, 0],
      uRoughness: opts.roughness ?? 0.5,
      uMetallic: opts.metallic ?? 0.0,
      uUseInstanceColor: opts.useInstanceColor ? 1.0 : 0.0,
    };
    this.transparent = !!opts.transparent;
    this.depthWrite = opts.depthWrite !== false;
  }
}

// ---------- POSTFX ----------

const QUAD_VERT = `#version 300 es
layout(location=0) in vec2 aPosition;
out vec2 vUV;
void main() {
  vUV = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

export class RenderTarget {
  constructor(gl, w = 1, h = 1) {
    this.gl = gl;
    this.fbo = gl.createFramebuffer();
    this.texture = gl.createTexture();
    this.width = 0; this.height = 0;
    this.resize(w, h);
  }
  resize(w, h) {
    if (w === this.width && h === this.height) return;
    const gl = this.gl;
    this.width = w; this.height = h;
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.texture, 0);
    if (!this.depth) this.depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.depth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
}

export class PostFX {
  constructor(gl, passes) {
    this.gl = gl;
    this.passes = passes;
    this.targets = [new RenderTarget(gl), new RenderTarget(gl)];
    this.width = 0; this.height = 0;
    this.quadVBO = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVBO);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    this.programs = passes.map(p => this._compile(p.fragment));
  }
  _compile(frag) {
    const gl = this.gl;
    const cmp = (t, s) => {
      const sh = gl.createShader(t);
      gl.shaderSource(sh, s); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      return sh;
    };
    const p = gl.createProgram();
    gl.attachShader(p, cmp(gl.VERTEX_SHADER, QUAD_VERT));
    gl.attachShader(p, cmp(gl.FRAGMENT_SHADER, frag));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }
  resize(w, h) {
    this.width = w; this.height = h;
    this.targets[0].resize(w, h);
    this.targets[1].resize(w, h);
  }
  begin() {
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, this.targets[0].fbo);
    return this.targets[0];
  }
  end(time) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.DEPTH_TEST);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVBO);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    let src = 0;
    for (let i = 0; i < this.passes.length; i++) {
      const last = i === this.passes.length - 1;
      const dst = 1 - src;
      const prog = this.programs[i];
      gl.bindFramebuffer(gl.FRAMEBUFFER, last ? null : this.targets[dst].fbo);
      gl.viewport(0, 0, this.width, this.height);
      gl.useProgram(prog);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.targets[src].texture);
      gl.uniform1i(gl.getUniformLocation(prog, 'uTexture'), 0);
      gl.uniform2f(gl.getUniformLocation(prog, 'uResolution'), this.width, this.height);
      gl.uniform1f(gl.getUniformLocation(prog, 'uTime'), time);
      const u = this.passes[i].uniforms;
      if (u) for (const k in u) {
        const loc = gl.getUniformLocation(prog, k);
        if (!loc) continue;
        const v = u[k];
        if (typeof v === 'number') gl.uniform1f(loc, v);
        else if (Array.isArray(v)) {
          if (v.length === 2) gl.uniform2f(loc, v[0], v[1]);
          else if (v.length === 3) gl.uniform3f(loc, v[0], v[1], v[2]);
          else if (v.length === 4) gl.uniform4f(loc, v[0], v[1], v[2], v[3]);
        }
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      src = dst;
    }
    gl.enable(gl.DEPTH_TEST);
  }
}

export const FX_VIGNETTE = `#version 300 es
precision highp float;
uniform sampler2D uTexture;
uniform vec2 uResolution;
uniform float uTime;
uniform float uIntensity;
in vec2 vUV;
out vec4 fragColor;
void main() {
  vec4 c = texture(uTexture, vUV);
  vec2 d = vUV - 0.5;
  float v = 1.0 - dot(d, d) * uIntensity;
  fragColor = vec4(c.rgb * v, 1.0);
}`;

export const FX_CHROMATIC = `#version 300 es
precision highp float;
uniform sampler2D uTexture;
uniform vec2 uResolution;
uniform float uTime;
uniform float uAmount;
in vec2 vUV;
out vec4 fragColor;
void main() {
  vec2 dir = normalize(vUV - 0.5 + 0.0001);
  float a = uAmount / max(uResolution.x, uResolution.y) * 400.0;
  float r = texture(uTexture, vUV + dir * a).r;
  float g = texture(uTexture, vUV).g;
  float b = texture(uTexture, vUV - dir * a).b;
  fragColor = vec4(r, g, b, 1.0);
}`;

// ---------- РЕНДЕРЕР ----------

const STRIDE = 20;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 не поддерживается');
    this.gl = gl;
    this.width = canvas.width;
    this.height = canvas.height;
    this.programs = new Map();
    this.planes = [0,1,2,3,4,5].map(() => new Float32Array(4));
    this.cameraPos = new Vec3();
    this.postfx = null;
    this.time = 0;
    this.instanceBuffer = gl.createBuffer();
    this.instanceData = new Float32Array(4096 * STRIDE);
    this.instanceCapacity = 4096;
    this._setupInstanceBuffer();

    const ld = new Vec3(-0.5, 0.8, 0.6);
    const ldLen = ld.length() || 1;
    this.light = {
      dir: ld.scale(1 / ldLen),
      color: [1.0, 0.96, 0.88],
      ambientSky: [0.28, 0.34, 0.5],
      ambientGround: [0.08, 0.07, 0.1],
    };

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.clearColor(0.04, 0.04, 0.07, 1);
  }

  _setupInstanceBuffer() {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.instanceData, gl.DYNAMIC_DRAW);
    const bytes = STRIDE * 4;
    for (let i = 0; i < 4; i++) {
      const loc = 3 + i;
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, bytes, i * 16);
      gl.vertexAttribDivisor(loc, 1);
    }
    gl.enableVertexAttribArray(7);
    gl.vertexAttribPointer(7, 4, gl.FLOAT, false, bytes, 64);
    gl.vertexAttribDivisor(7, 1);
  }

  setSize(w, h) {
    this.width = w; this.height = h;
    this.canvas.width = w; this.canvas.height = h;
    this.gl.viewport(0, 0, w, h);
    if (this.postfx) this.postfx.resize(w, h);
  }

  setPostFX(passes) {
    this.postfx = passes && passes.length ? new PostFX(this.gl, passes) : null;
  }

  _getProgram(material) {
    const key = material.vertex + '|' + material.fragment;
    let prog = this.programs.get(key);
    if (!prog) {
      const gl = this.gl;
      const cmp = (t, s) => {
        const sh = gl.createShader(t);
        gl.shaderSource(sh, s); gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
        return sh;
      };
      const p = gl.createProgram();
      gl.attachShader(p, cmp(gl.VERTEX_SHADER, material.vertex));
      gl.attachShader(p, cmp(gl.FRAGMENT_SHADER, material.fragment));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const locs = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) {
        const info = gl.getActiveUniform(p, i);
        locs[info.name] = gl.getUniformLocation(p, info.name);
      }
      prog = { program: p, locs };
      this.programs.set(key, prog);
    }
    return prog;
  }

  render(scene, camera) {
    const gl = this.gl;
    scene.updateWorld();
    camera.updateWorld();
    camera.updateMatrices();
    extractFrustumPlanes(camera.viewProjectionMatrix, this.planes);
    camera.getWorldPosition(this.cameraPos);

    const groups = new Map();
    const planes = this.planes;
    const collect = (node) => {
      if (!node.visible) return;
      if (node.isMesh) {
        const e = node.worldMatrix.e;
        const r = node.geometry.boundingRadius * Math.max(node.scale.x, node.scale.y, node.scale.z);
        if (sphereInFrustum(planes, e[12], e[13], e[14], r)) {
          const key = node.geometry.id + ':' + node.material.id;
          let g = groups.get(key);
          if (!g) { g = { geometry: node.geometry, material: node.material, nodes: [] }; groups.set(key, g); }
          g.nodes.push(node);
        }
      }
      for (const c of node.children) collect(c);
    };
    collect(scene);

    const opaque = [], transparent = [];
    for (const g of groups.values()) {
      (g.material.transparent ? transparent : opaque).push(g);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.width, this.height);
    if (this.postfx) {
      this.postfx.resize(this.width, this.height);
      this.postfx.begin();
    }
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    for (const g of opaque) this._drawGroup(g, camera);
    if (transparent.length) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      for (const g of transparent) this._drawGroup(g, camera);
      gl.disable(gl.BLEND);
    }
    if (this.postfx) this.postfx.end(this.time);
  }

  _drawGroup(group, camera) {
    const gl = this.gl;
    const { geometry, material, nodes } = group;
    const n = nodes.length;

    if (n > this.instanceCapacity) {
      this.instanceCapacity = n * 2;
      this.instanceData = new Float32Array(this.instanceCapacity * STRIDE);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, this.instanceData, gl.DYNAMIC_DRAW);
    }

    const buf = this.instanceData;
    for (let i = 0; i < n; i++) {
      const node = nodes[i];
      const off = i * STRIDE;
      const e = node.worldMatrix.e;
      for (let k = 0; k < 16; k++) buf[off + k] = e[k];
      const c = node.instanceColor;
      buf[off + 16] = c[0];
      buf[off + 17] = c[1];
      buf[off + 18] = c[2];
      buf[off + 19] = 1.0;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, buf.subarray(0, n * STRIDE), gl.DYNAMIC_DRAW);

    const prog = this._getProgram(material);
    gl.useProgram(prog.program);

    for (const attr of geometry.attributes) {
      gl.bindBuffer(gl.ARRAY_BUFFER, attr.buffer);
      gl.enableVertexAttribArray(attr.location);
      gl.vertexAttribPointer(attr.location, attr.size, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(attr.location, 0);
    }
    if (geometry.indexBuffer) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, geometry.indexBuffer);

    const L = prog.locs;
    gl.uniformMatrix4fv(L.uView, false, camera.viewMatrix.e);
    gl.uniformMatrix4fv(L.uProjection, false, camera.projectionMatrix.e);
    gl.uniform3f(L.uCameraPos, this.cameraPos.x, this.cameraPos.y, this.cameraPos.z);
    gl.uniform3f(L.uLightDir, this.light.dir.x, this.light.dir.y, this.light.dir.z);
    gl.uniform3f(L.uLightColor, ...this.light.color);
    gl.uniform3f(L.uAmbientSky, ...this.light.ambientSky);
    gl.uniform3f(L.uAmbientGround, ...this.light.ambientGround);
    const u = material.uniforms;
    gl.uniform3f(L.uBaseColor, ...u.uBaseColor);
    gl.uniform3f(L.uEmissive, ...u.uEmissive);
    gl.uniform1f(L.uRoughness, u.uRoughness);
    gl.uniform1f(L.uMetallic, u.uMetallic);
    gl.uniform1f(L.uUseInstanceColor, u.uUseInstanceColor);
    gl.depthMask(material.depthWrite);

    if (geometry.indexBuffer) {
      gl.drawElementsInstanced(gl.TRIANGLES, geometry.indexCount, geometry.indexType, 0, n);
    } else {
      gl.drawArraysInstanced(gl.TRIANGLES, 0, geometry.indexCount, n);
    }
    gl.depthMask(true);
  }
}

// ---------- ДВИЖОК ----------

export class Engine {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.scene = new Node('Scene');
    this.camera = new Camera(opts.fov ?? 55, opts.near ?? 0.1, opts.far ?? 2000);
    this.clock = { time: 0, delta: 0, _last: performance.now() };
    this._updaters = [];
    this._running = false;
    window.addEventListener('resize', () => this.resize());
    this.resize();
  }
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(Math.floor(w * dpr), Math.floor(h * dpr));
    this.camera.aspect = w / h;
    this.camera.updateProjection();
  }
  onUpdate(fn) { this._updaters.push(fn); return this; }
  start() {
    if (this._running) return;
    this._running = true;
    this.clock._last = performance.now();
    this._loop();
  }
  _loop() {
    if (!this._running) return;
    const now = performance.now();
    const dt = Math.min((now - this.clock._last) / 1000, 0.1);
    this.clock._last = now;
    this.clock.delta = dt;
    this.clock.time += dt;
    this.renderer.time = this.clock.time;
    this.scene.traverse(n => {
      for (const c of n.components) if (c.update) c.update(dt, this.clock.time);
    });
    for (const fn of this._updaters) fn(dt, this.clock.time);
    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame(() => this._loop());
  }
}
