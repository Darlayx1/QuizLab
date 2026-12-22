/**
 * Lightweight 3D projection, lighting, and studio geometry primitives
 * for HiDPI Canvas 2D motion graphics (zero external dependencies).
 */

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface ProjectedPoint {
  x: number;
  y: number;
  z: number;
  scale: number;
}

export interface Camera3D {
  cx: number;
  cy: number;
  fov: number;
  distance: number;
  unitScale: number;
}

export function vec3(x: number, y: number, z: number): Vec3 {
  return { x, y, z };
}

export function add3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function sub3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

export function scale3(v: Vec3, s: number): Vec3 {
  return { x: v.x * s, y: v.y * s, z: v.z * s };
}

export function dot3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function cross3(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

export function normalize3(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function easeInOutCubic(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeInOutSine(t: number): number {
  const x = clamp(t, 0, 1);
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

export function easeOutQuart(t: number): number {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 4);
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Rotates a 3D point using intrinsic X -> Y -> Z Euler angles (radians).
 * Right-handed coordinates: +X right, +Y up, +Z toward viewer.
 */
export function rotateXYZ(v: Vec3, rx: number, ry: number, rz: number): Vec3 {
  // X-axis (pitch)
  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y1 = v.y * cosX - v.z * sinX;
  const z1 = v.y * sinX + v.z * cosX;
  const x1 = v.x;

  // Y-axis (yaw)
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x2 = x1 * cosY + z1 * sinY;
  const z2 = -x1 * sinY + z1 * cosY;
  const y2 = y1;

  // Z-axis (roll)
  const cosZ = Math.cos(rz);
  const sinZ = Math.sin(rz);
  return {
    x: x2 * cosZ - y2 * sinZ,
    y: x2 * sinZ + y2 * cosZ,
    z: z2,
  };
}

export function projectPoint(p: Vec3, cam: Camera3D): ProjectedPoint {
  const dz = Math.max(40, cam.distance - p.z);
  const scale = (cam.fov / dz) * cam.unitScale;
  return {
    x: cam.cx + p.x * scale,
    y: cam.cy - p.y * scale,
    z: p.z,
    scale,
  };
}

export function mixRgba(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number,
  alpha = 1
): string {
  const k = clamp(t, 0, 1);
  const r = Math.round(lerp(c1[0], c2[0], k));
  const g = Math.round(lerp(c1[1], c2[1], k));
  const b = Math.round(lerp(c1[2], c2[2], k));
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

/**
 * Generates a closed 2D rounded-rectangle perimeter in counter-clockwise order.
 */
export function createRoundedRectContour(
  width: number,
  height: number,
  radius: number,
  cornerSegments = 6
): Array<{ x: number; y: number }> {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw * 0.95, hh * 0.95);
  const pts: Array<{ x: number; y: number }> = [];

  const corners = [
    { cx: hw - r, cy: hh - r, start: 0, end: Math.PI * 0.5 },
    { cx: -hw + r, cy: hh - r, start: Math.PI * 0.5, end: Math.PI },
    { cx: -hw + r, cy: -hh + r, start: Math.PI, end: Math.PI * 1.5 },
    { cx: hw - r, cy: -hh + r, start: Math.PI * 1.5, end: Math.PI * 2 },
  ];

  for (const c of corners) {
    for (let i = 0; i <= cornerSegments; i++) {
      const ang = lerp(c.start, c.end, i / cornerSegments);
      pts.push({
        x: c.cx + Math.cos(ang) * r,
        y: c.cy + Math.sin(ang) * r,
      });
    }
  }
  return pts;
}

export interface SlabStyle {
  faceTop: [number, number, number];
  faceBottom: [number, number, number];
  sideDark: [number, number, number];
  sideLight: [number, number, number];
  rimStroke: string;
  innerHighlight: string;
  accentGlow?: string;
  opacity?: number;
  sheenProgress?: number; // -0.5 to 1.5
  sheenColor?: string;
  edgeEmphasis?: number; // 0 to 1
  edgeEmphasisColor?: [number, number, number];
}

export interface SlabSurfaceHelper {
  /** Projects a local 2D point (x, y) onto the visible front face of the slab */
  project: (lx: number, ly: number, zBias?: number) => ProjectedPoint;
  /** Draws a filled perspective-projected quad on the front face */
  fillLocalRect: (
    x: number,
    y: number,
    w: number,
    h: number,
    fillStyle: string | CanvasGradient
  ) => void;
  /** Draws a stroked perspective-projected rounded pill/line on the front face */
  strokeLocalSegment: (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    strokeStyle: string,
    lineWidth: number
  ) => void;
  /** Draws a perspective-projected circle/ellipse on the front face */
  drawLocalCircle: (
    cx: number,
    cy: number,
    radius: number,
    options: { fill?: string; stroke?: string; lineWidth?: number; segments?: number }
  ) => void;
  faceSign: number;
}

const KEY_LIGHT = normalize3(vec3(-0.48, 0.72, 0.62));
const RIM_LIGHT = normalize3(vec3(0.68, -0.25, 0.55));

/**
 * Renders a smoothly beveled, extruded 3D rounded card/slab with realistic directional
 * studio lighting, rounded side walls, specular rim highlight, diagonal sheen, and
 * optional perspective-mapped surface artwork.
 */
export function drawRoundedSlab3D(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  params: {
    center: Vec3;
    width: number;
    height: number;
    depth: number;
    radius: number;
    rx: number;
    ry: number;
    rz: number;
    style: SlabStyle;
    cornerSegments?: number;
    renderSurface?: (helper: SlabSurfaceHelper) => void;
  }
): void {
  const {
    center,
    width,
    height,
    depth,
    radius,
    rx,
    ry,
    rz,
    style,
    cornerSegments = 5,
    renderSurface,
  } = params;

  const opacity = style.opacity ?? 1;
  if (opacity <= 0.01) return;

  const contour = createRoundedRectContour(width, height, radius, cornerSegments);
  const hz = depth / 2;

  const toWorld = (lx: number, ly: number, lz: number): Vec3 =>
    add3(rotateXYZ(vec3(lx, ly, lz), rx, ry, rz), center);

  // Determine which cap (+Z or -Z) faces the viewer
  const frontNormal = normalize3(rotateXYZ(vec3(0, 0, 1), rx, ry, rz));
  const viewDir = normalize3(sub3(vec3(0, 0, cam.distance), center));
  const frontDot = dot3(frontNormal, viewDir);
  const faceSign = frontDot >= 0 ? 1 : -1;

  const frontRingW = contour.map((pt) => toWorld(pt.x, pt.y, hz));
  const backRingW = contour.map((pt) => toWorld(pt.x, pt.y, -hz));
  const frontRingP = frontRingW.map((p) => projectPoint(p, cam));
  const backRingP = backRingW.map((p) => projectPoint(p, cam));

  // Build side wall quads and sort back-to-front
  const sideQuads: Array<{
    pts: [ProjectedPoint, ProjectedPoint, ProjectedPoint, ProjectedPoint];
    avgZ: number;
    shade: number;
    rim: number;
  }> = [];

  const n = contour.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const p0 = frontRingW[i];
    const p1 = frontRingW[j];
    const p2 = backRingW[j];
    const p3 = backRingW[i];

    const edgeA = sub3(p1, p0);
    const edgeB = sub3(p3, p0);
    const normal = normalize3(cross3(edgeA, edgeB));
    const quadCenter = scale3(add3(add3(p0, p1), add3(p2, p3)), 0.25);
    const toCam = normalize3(sub3(vec3(0, 0, cam.distance), quadCenter));

    // Keep only side facets cleanly facing camera for crisp rounded silhouettes
    if (dot3(normal, toCam) <= 0.02) continue;

    const key = clamp(dot3(normal, KEY_LIGHT) * 0.5 + 0.5, 0, 1);
    const rim = Math.pow(clamp(dot3(normal, RIM_LIGHT), 0, 1), 2);
    sideQuads.push({
      pts: [frontRingP[i], frontRingP[j], backRingP[j], backRingP[i]],
      avgZ: quadCenter.z,
      shade: key,
      rim,
    });
  }

  sideQuads.sort((a, b) => a.avgZ - b.avgZ);

  ctx.save();
  ctx.globalAlpha = opacity;

  // Draw extruded side walls
  const emphasis = style.edgeEmphasis ?? 0;
  for (const q of sideQuads) {
    let fill = mixRgba(style.sideDark, style.sideLight, clamp(q.shade * 0.85 + q.rim * 0.3, 0, 1));
    if (emphasis > 0.01 && style.edgeEmphasisColor) {
      const baseRgb: [number, number, number] = [
        lerp(style.sideDark[0], style.sideLight[0], q.shade),
        lerp(style.sideDark[1], style.sideLight[1], q.shade),
        lerp(style.sideDark[2], style.sideLight[2], q.shade),
      ];
      fill = mixRgba(baseRgb, style.edgeEmphasisColor, emphasis * (0.45 + q.rim * 0.4));
    }

    ctx.beginPath();
    ctx.moveTo(q.pts[0].x, q.pts[0].y);
    ctx.lineTo(q.pts[1].x, q.pts[1].y);
    ctx.lineTo(q.pts[2].x, q.pts[2].y);
    ctx.lineTo(q.pts[3].x, q.pts[3].y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    // Hairline same-color stroke prevents subpixel seams between adjacent rounded bevel facets
    ctx.strokeStyle = fill;
    ctx.lineWidth = 0.65;
    ctx.stroke();
  }

  // Draw visible main face
  const capPoints = faceSign > 0 ? frontRingP : backRingP;
  const topLeftP = projectPoint(toWorld(-width * 0.5, height * 0.5, faceSign * hz), cam);
  const bottomRightP = projectPoint(toWorld(width * 0.5, -height * 0.5, faceSign * hz), cam);

  ctx.beginPath();
  for (let i = 0; i < capPoints.length; i++) {
    if (i === 0) ctx.moveTo(capPoints[i].x, capPoints[i].y);
    else ctx.lineTo(capPoints[i].x, capPoints[i].y);
  }
  ctx.closePath();

  const faceGrad = ctx.createLinearGradient(topLeftP.x, topLeftP.y, bottomRightP.x, bottomRightP.y);
  const lightingLift = clamp(Math.abs(frontDot) * 0.2, 0, 0.2);
  faceGrad.addColorStop(0, mixRgba(style.faceTop, [255, 255, 255], lightingLift * 0.35));
  faceGrad.addColorStop(1, mixRgba(style.faceBottom, style.faceTop, lightingLift * 0.25));
  ctx.fillStyle = faceGrad;
  ctx.fill();

  // Clip inner surface for perspective-mapped artwork & sheen
  ctx.save();
  ctx.clip();

  if (style.accentGlow) {
    const centerP = projectPoint(toWorld(0, height * 0.14, faceSign * hz), cam);
    const glowR = Math.max(width, height) * centerP.scale * 0.72;
    const glowGrad = ctx.createRadialGradient(
      centerP.x,
      centerP.y,
      0,
      centerP.x,
      centerP.y,
      glowR
    );
    glowGrad.addColorStop(0, style.accentGlow);
    glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(centerP.x - glowR, centerP.y - glowR, glowR * 2, glowR * 2);
  }

  if (renderSurface) {
    const helper: SlabSurfaceHelper = {
      faceSign,
      project: (lx, ly, zBias = 0.2) =>
        projectPoint(toWorld(lx, ly, faceSign * (hz + zBias)), cam),
      fillLocalRect: (x, y, w, h, fillStyle) => {
        const p0 = projectPoint(toWorld(x, y, faceSign * (hz + 0.2)), cam);
        const p1 = projectPoint(toWorld(x + w, y, faceSign * (hz + 0.2)), cam);
        const p2 = projectPoint(toWorld(x + w, y - h, faceSign * (hz + 0.2)), cam);
        const p3 = projectPoint(toWorld(x, y - h, faceSign * (hz + 0.2)), cam);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p3.x, p3.y);
        ctx.closePath();
        ctx.fillStyle = fillStyle;
        ctx.fill();
      },
      strokeLocalSegment: (x1, y1, x2, y2, strokeStyle, lineWidth) => {
        const p1 = projectPoint(toWorld(x1, y1, faceSign * (hz + 0.25)), cam);
        const p2 = projectPoint(toWorld(x2, y2, faceSign * (hz + 0.25)), cam);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = lineWidth * ((p1.scale + p2.scale) * 0.5);
        ctx.lineCap = 'round';
        ctx.stroke();
      },
      drawLocalCircle: (cx, cy, r, options) => {
        const segs = options.segments ?? 24;
        ctx.beginPath();
        for (let i = 0; i <= segs; i++) {
          const ang = (i / segs) * Math.PI * 2;
          const p = projectPoint(
            toWorld(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r, faceSign * (hz + 0.25)),
            cam
          );
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.closePath();
        if (options.fill) {
          ctx.fillStyle = options.fill;
          ctx.fill();
        }
        if (options.stroke) {
          const centerP = projectPoint(toWorld(cx, cy, faceSign * (hz + 0.25)), cam);
          ctx.strokeStyle = options.stroke;
          ctx.lineWidth = (options.lineWidth ?? 1.5) * centerP.scale;
          ctx.stroke();
        }
      },
    };
    renderSurface(helper);
  }

  // Optional diagonal studio glass sheen sweep
  if (typeof style.sheenProgress === 'number' && style.sheenProgress > -0.45 && style.sheenProgress < 1.45) {
    const s = style.sheenProgress;
    const band = width * 0.34;
    const offset = lerp(-width * 0.95, width * 0.95, s);
    const a = projectPoint(toWorld(offset - band, height * 0.75, faceSign * (hz + 0.3)), cam);
    const b = projectPoint(toWorld(offset + band * 0.4, height * 0.75, faceSign * (hz + 0.3)), cam);
    const c = projectPoint(toWorld(offset - band * 0.4, -height * 0.75, faceSign * (hz + 0.3)), cam);
    const d = projectPoint(toWorld(offset - band * 1.8, -height * 0.75, faceSign * (hz + 0.3)), cam);

    const sheenGrad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    const sheenCol = style.sheenColor ?? 'rgba(255, 255, 255, 0.22)';
    sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    sheenGrad.addColorStop(0.5, sheenCol);
    sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.closePath();
    ctx.fillStyle = sheenGrad;
    ctx.fill();
  }

  ctx.restore(); // end inner clip

  // Specular outer bevel rim stroke
  ctx.beginPath();
  for (let i = 0; i < capPoints.length; i++) {
    if (i === 0) ctx.moveTo(capPoints[i].x, capPoints[i].y);
    else ctx.lineTo(capPoints[i].x, capPoints[i].y);
  }
  ctx.closePath();
  ctx.strokeStyle =
    emphasis > 0.05 && style.edgeEmphasisColor
      ? mixRgba(style.sideLight, style.edgeEmphasisColor, clamp(emphasis * 0.85, 0, 1), 0.88)
      : style.rimStroke;
  ctx.lineWidth = (1.1 + emphasis * 0.7) * capPoints[0].scale;
  ctx.stroke();

  // Subtle top-left catchlight arc for machined glass edge feel
  ctx.beginPath();
  const catchEnd = Math.floor(capPoints.length * 0.48);
  for (let i = Math.floor(capPoints.length * 0.06); i <= catchEnd; i++) {
    const pt = capPoints[i % capPoints.length];
    if (i === Math.floor(capPoints.length * 0.06)) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  ctx.strokeStyle = style.innerHighlight;
  ctx.lineWidth = 1.05 * capPoints[0].scale;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.restore();
}

/**
 * Renders a crisp faceted 3D diamond/octahedron core with directional shading and edge highlights.
 */
export function drawFacetedCrystal3D(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  params: {
    center: Vec3;
    radiusX: number;
    radiusY: number;
    rx: number;
    ry: number;
    rz: number;
    darkRgb: [number, number, number];
    lightRgb: [number, number, number];
    rimRgb: [number, number, number];
    edgeColor: string;
    opacity?: number;
  }
): void {
  const { center, radiusX, radiusY, rx, ry, rz, darkRgb, lightRgb, rimRgb, edgeColor, opacity = 1 } =
    params;

  const rawVerts: Vec3[] = [
    vec3(0, radiusY, 0), // 0 top
    vec3(0, -radiusY, 0), // 1 bottom
    vec3(radiusX, 0, 0), // 2 +x
    vec3(0, 0, radiusX), // 3 +z
    vec3(-radiusX, 0, 0), // 4 -x
    vec3(0, 0, -radiusX), // 5 -z
  ];

  const worldVerts = rawVerts.map((v) => add3(rotateXYZ(v, rx, ry, rz), center));
  const projVerts = worldVerts.map((v) => projectPoint(v, cam));

  // Counter-clockwise faces
  const faceIndices: Array<[number, number, number]> = [
    [0, 3, 2],
    [0, 4, 3],
    [0, 5, 4],
    [0, 2, 5],
    [1, 2, 3],
    [1, 3, 4],
    [1, 4, 5],
    [1, 5, 2],
  ];

  const faces = faceIndices
    .map(([a, b, c]) => {
      const va = worldVerts[a];
      const vb = worldVerts[b];
      const vc = worldVerts[c];
      const normal = normalize3(cross3(sub3(vb, va), sub3(vc, va)));
      const mid = scale3(add3(add3(va, vb), vc), 1 / 3);
      const toCam = normalize3(sub3(vec3(0, 0, cam.distance), mid));
      const facing = dot3(normal, toCam);
      const key = clamp(dot3(normal, KEY_LIGHT) * 0.5 + 0.5, 0, 1);
      const rim = Math.pow(clamp(1 - Math.abs(facing), 0, 1), 2.1);
      return {
        pts: [projVerts[a], projVerts[b], projVerts[c]] as const,
        avgZ: mid.z,
        facing,
        key,
        rim,
      };
    })
    .filter((f) => f.facing > -0.05)
    .sort((a, b) => a.avgZ - b.avgZ);

  ctx.save();
  ctx.globalAlpha = opacity;

  for (const f of faces) {
    const baseRgb: [number, number, number] = [
      lerp(darkRgb[0], lightRgb[0], f.key),
      lerp(darkRgb[1], lightRgb[1], f.key),
      lerp(darkRgb[2], lightRgb[2], f.key),
    ];
    ctx.beginPath();
    ctx.moveTo(f.pts[0].x, f.pts[0].y);
    ctx.lineTo(f.pts[1].x, f.pts[1].y);
    ctx.lineTo(f.pts[2].x, f.pts[2].y);
    ctx.closePath();
    ctx.fillStyle = mixRgba(baseRgb, rimRgb, f.rim * 0.55, 0.94);
    ctx.fill();
    ctx.strokeStyle = edgeColor;
    ctx.lineWidth = 0.95 * f.pts[0].scale;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws either the back half (pass = 'back') or front half (pass = 'front') of a 3D circular ring,
 * allowing authentic depth interleaving around central 3D geometry.
 */
export function drawSplitRing3D(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  params: {
    center: Vec3;
    radius: number;
    rx: number;
    ry: number;
    rz: number;
    pass: 'back' | 'front' | 'all';
    splitZ?: number;
    color: [number, number, number];
    baseAlpha: number;
    lineWidth: number;
    segments?: number;
    dashed?: boolean;
    ticks?: number;
    tickLength?: number;
    arcStart?: number;
    arcLength?: number;
  }
): void {
  const {
    center,
    radius,
    rx,
    ry,
    rz,
    pass,
    splitZ = center.z,
    color,
    baseAlpha,
    lineWidth,
    segments = 64,
    dashed = false,
    ticks = 0,
    tickLength = 4,
    arcStart = 0,
    arcLength = Math.PI * 2,
  } = params;

  const worldPts: Vec3[] = [];
  const projPts: ProjectedPoint[] = [];

  for (let i = 0; i <= segments; i++) {
    const ang = arcStart + (i / segments) * arcLength;
    const local = vec3(Math.cos(ang) * radius, 0, Math.sin(ang) * radius);
    const w = add3(rotateXYZ(local, rx, ry, rz), center);
    worldPts.push(w);
    projPts.push(projectPoint(w, cam));
  }

  ctx.save();
  ctx.lineCap = 'round';

  for (let i = 0; i < segments; i++) {
    if (dashed && i % 3 === 2) continue;
    const avgZ = (worldPts[i].z + worldPts[i + 1].z) * 0.5;
    if (pass === 'back' && avgZ >= splitZ) continue;
    if (pass === 'front' && avgZ < splitZ) continue;

    // Depth-attenuated opacity & stroke weight for subtle aerial perspective
    const depthFactor = clamp((avgZ - (center.z - radius)) / (radius * 2 || 1), 0, 1);
    const segAlpha = baseAlpha * lerp(0.36, 1.0, depthFactor);
    const segWidth = lineWidth * lerp(0.75, 1.12, depthFactor) * projPts[i].scale;

    ctx.beginPath();
    ctx.moveTo(projPts[i].x, projPts[i].y);
    ctx.lineTo(projPts[i + 1].x, projPts[i + 1].y);
    ctx.strokeStyle = mixRgba(color, color, 0, segAlpha);
    ctx.lineWidth = segWidth;
    ctx.stroke();
  }

  if (ticks > 0) {
    for (let t = 0; t < ticks; t++) {
      const ang = arcStart + (t / ticks) * Math.PI * 2;
      const pInnerW = add3(
        rotateXYZ(
          vec3(Math.cos(ang) * (radius - tickLength), 0, Math.sin(ang) * (radius - tickLength)),
          rx,
          ry,
          rz
        ),
        center
      );
      const pOuterW = add3(
        rotateXYZ(vec3(Math.cos(ang) * radius, 0, Math.sin(ang) * radius), rx, ry, rz),
        center
      );
      const avgZ = (pInnerW.z + pOuterW.z) * 0.5;
      if (pass === 'back' && avgZ >= splitZ) continue;
      if (pass === 'front' && avgZ < splitZ) continue;

      const p1 = projectPoint(pInnerW, cam);
      const p2 = projectPoint(pOuterW, cam);
      const depthFactor = clamp((avgZ - (center.z - radius)) / (radius * 2 || 1), 0, 1);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = mixRgba(color, color, 0, baseAlpha * lerp(0.32, 0.85, depthFactor));
      ctx.lineWidth = Math.max(0.75, lineWidth * 0.72 * p1.scale);
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Draws either back or front pass of a 3D rounded rectangular frame (used for the optical laser collar).
 */
export function drawSplitRoundedFrame3D(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  params: {
    center: Vec3;
    width: number;
    depth: number;
    radius: number;
    rx: number;
    ry: number;
    rz: number;
    pass: 'back' | 'front';
    splitZ?: number;
    color: [number, number, number];
    glowColor: [number, number, number];
    lineWidth: number;
    alpha?: number;
  }
): void {
  const {
    center,
    width,
    depth,
    radius,
    rx,
    ry,
    rz,
    pass,
    splitZ = center.z,
    color,
    glowColor,
    lineWidth,
    alpha = 1,
  } = params;

  const contour2d = createRoundedRectContour(width, depth, radius, 5);
  const worldPts = contour2d.map((pt) =>
    add3(rotateXYZ(vec3(pt.x, 0, pt.y), rx, ry, rz), center)
  );
  const projPts = worldPts.map((w) => projectPoint(w, cam));
  const n = worldPts.length;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const avgZ = (worldPts[i].z + worldPts[j].z) * 0.5;
    if (pass === 'back' && avgZ >= splitZ) continue;
    if (pass === 'front' && avgZ < splitZ) continue;

    const depthFactor = clamp((avgZ - (center.z - depth)) / (depth * 2 || 1), 0, 1);

    // Outer volumetric laser halo
    ctx.beginPath();
    ctx.moveTo(projPts[i].x, projPts[i].y);
    ctx.lineTo(projPts[j].x, projPts[j].y);
    ctx.strokeStyle = mixRgba(glowColor, glowColor, 0, alpha * lerp(0.18, 0.42, depthFactor));
    ctx.lineWidth = lineWidth * 3.8 * projPts[i].scale;
    ctx.stroke();

    // Sharp core laser line
    ctx.beginPath();
    ctx.moveTo(projPts[i].x, projPts[i].y);
    ctx.lineTo(projPts[j].x, projPts[j].y);
    ctx.strokeStyle = mixRgba(color, [255, 255, 255], 0.25 * depthFactor, alpha * lerp(0.55, 1, depthFactor));
    ctx.lineWidth = lineWidth * projPts[i].scale;
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws a luminous 3D glowing dot / bead (with optional soft bloom).
 */
export function drawGlowNode3D(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  pos: Vec3,
  radius: number,
  coreColor: string,
  haloColor: string,
  alpha = 1
): void {
  if (alpha <= 0.01) return;
  const p = projectPoint(pos, cam);
  const r = Math.max(1, radius * p.scale);

  ctx.save();
  ctx.globalAlpha = alpha;

  const haloR = r * 4.2;
  const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, haloR);
  grad.addColorStop(0, haloColor);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = coreColor;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Soft studio floor contact + ambient occlusion shadow.
 */
export function drawStudioShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radiusX: number,
  radiusY: number,
  color: [number, number, number],
  opacity: number
): void {
  if (opacity <= 0.005) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, radiusY / Math.max(1, radiusX));
  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, radiusX);
  grad.addColorStop(0, mixRgba(color, color, 0, opacity));
  grad.addColorStop(0.55, mixRgba(color, color, 0, opacity * 0.42));
  grad.addColorStop(1, mixRgba(color, color, 0, 0));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, radiusX, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
