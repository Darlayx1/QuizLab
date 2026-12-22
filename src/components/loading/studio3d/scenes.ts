import {
  type Camera3D,
  type SlabStyle,
  add3,
  clamp,
  drawFacetedCrystal3D,
  drawGlowNode3D,
  drawRoundedSlab3D,
  drawSplitRing3D,
  drawSplitRoundedFrame3D,
  drawStudioShadow,
  easeInOutCubic,
  easeInOutSine,
  lerp,
  mixRgba,
  projectPoint,
  rotateXYZ,
  smoothstep,
  vec3,
} from './math3d';

export type Studio3DSceneMode = 'generating' | 'evaluating' | 'ready';

export interface SceneRenderContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  timeSec: number;
  isDark: boolean;
  /** Subtle normalized pointer offset (-1..1) used for gentle micro-tilt in ready mode */
  pointerX: number;
  pointerY: number;
}

interface StudioPalette {
  cardTop: [number, number, number];
  cardBottom: [number, number, number];
  cardSideDark: [number, number, number];
  cardSideLight: [number, number, number];
  cardRim: string;
  cardInnerHighlight: string;
  cardSheen: string;
  backPlateTop: [number, number, number];
  backPlateBottom: [number, number, number];
  backPlateSideDark: [number, number, number];
  backPlateSideLight: [number, number, number];
  lineStrong: string;
  lineSoft: string;
  lineMuted: string;
  shadowRgb: [number, number, number];
  shadowOpacity: number;
  // Generating accents (cobalt-indigo / sky)
  genPrimary: [number, number, number];
  genSecondary: [number, number, number];
  genCrystalDark: [number, number, number];
  genCrystalLight: [number, number, number];
  genCrystalRim: [number, number, number];
  genRingMuted: [number, number, number];
  // Evaluating accents (emerald / teal)
  evalPrimary: [number, number, number];
  evalGlow: [number, number, number];
  evalSecondary: [number, number, number];
  evalRingMuted: [number, number, number];
}

function getPalette(isDark: boolean): StudioPalette {
  if (isDark) {
    return {
      // Anodized slate-titanium surfaces with luminous silver-blue bevels (clean, no dark-purple mud)
      cardTop: [36, 40, 50],
      cardBottom: [21, 24, 31],
      cardSideDark: [16, 19, 26],
      cardSideLight: [82, 92, 114],
      cardRim: 'rgba(203, 213, 225, 0.24)',
      cardInnerHighlight: 'rgba(255, 255, 255, 0.36)',
      cardSheen: 'rgba(255, 255, 255, 0.16)',
      backPlateTop: [27, 30, 39],
      backPlateBottom: [18, 20, 27],
      backPlateSideDark: [14, 16, 22],
      backPlateSideLight: [58, 66, 84],
      lineStrong: 'rgba(241, 245, 249, 0.78)',
      lineSoft: 'rgba(148, 163, 184, 0.44)',
      lineMuted: 'rgba(100, 116, 139, 0.30)',
      shadowRgb: [0, 0, 0],
      shadowOpacity: 0.48,
      genPrimary: [99, 132, 255],
      genSecondary: [56, 189, 248],
      genCrystalDark: [45, 62, 152],
      genCrystalLight: [112, 148, 255],
      genCrystalRim: [186, 230, 253],
      genRingMuted: [148, 163, 184],
      evalPrimary: [16, 185, 129],
      evalGlow: [45, 212, 191],
      evalSecondary: [56, 189, 248],
      evalRingMuted: [148, 163, 184],
    };
  }

  return {
    // Architectural porcelain / frosted ceramic white with sculpted platinum bevels
    cardTop: [255, 255, 255],
    cardBottom: [243, 245, 250],
    cardSideDark: [197, 204, 219],
    cardSideLight: [241, 244, 251],
    cardRim: 'rgba(148, 163, 184, 0.34)',
    cardInnerHighlight: 'rgba(255, 255, 255, 0.94)',
    cardSheen: 'rgba(255, 255, 255, 0.65)',
    backPlateTop: [241, 244, 250],
    backPlateBottom: [229, 234, 244],
    backPlateSideDark: [184, 193, 210],
    backPlateSideLight: [228, 233, 244],
    lineStrong: 'rgba(24, 24, 27, 0.76)',
    lineSoft: 'rgba(82, 82, 91, 0.34)',
    lineMuted: 'rgba(113, 113, 122, 0.22)',
    shadowRgb: [15, 23, 42],
    shadowOpacity: 0.14,
    genPrimary: [79, 70, 229],
    genSecondary: [14, 165, 233],
    genCrystalDark: [55, 48, 163],
    genCrystalLight: [129, 140, 248],
    genCrystalRim: [224, 242, 254],
    genRingMuted: [113, 113, 122],
    evalPrimary: [5, 150, 105],
    evalGlow: [16, 185, 129],
    evalSecondary: [14, 165, 233],
    evalRingMuted: [113, 113, 122],
  };
}

function makeCamera(width: number, height: number, verticalOffsetRatio = 0): Camera3D {
  const minDim = Math.min(width, height);
  return {
    cx: width * 0.5,
    cy: height * (0.5 + verticalOffsetRatio),
    fov: 380,
    distance: 420,
    unitScale: minDim / 215,
  };
}

/**
 * SCENE 1: GENERATING QUIZ — "The Knowledge Forge"
 * Raw material blocks stream into a faceted AI crystal core which synthesizes
 * and orbits crisp 3D beveled quiz cards with perspective-projected questions.
 */
export function renderGeneratingScene(rc: SceneRenderContext): void {
  const { ctx, width, height, timeSec, isDark } = rc;
  const pal = getPalette(isDark);
  const cam = makeCamera(width, height, -0.02);

  // Subtle radial studio atmosphere behind the 3D core
  const centerP = projectPoint(vec3(0, 0, 0), cam);
  const auraR = Math.min(width, height) * 0.44;
  const aura = ctx.createRadialGradient(centerP.x, centerP.y, 0, centerP.x, centerP.y, auraR);
  aura.addColorStop(0, mixRgba(pal.genPrimary, pal.genSecondary, 0.35, isDark ? 0.22 : 0.12));
  aura.addColorStop(0.55, mixRgba(pal.genSecondary, pal.genPrimary, 0.5, isDark ? 0.08 : 0.04));
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, width, height);

  // Ground studio shadow
  const breath = Math.sin(timeSec * 1.45);
  const shadowP = projectPoint(vec3(0, -82, 0), cam);
  drawStudioShadow(
    ctx,
    shadowP.x,
    shadowP.y,
    68 * shadowP.scale * (1 - breath * 0.03),
    15 * shadowP.scale,
    pal.shadowRgb,
    pal.shadowOpacity * 0.9
  );

  // Gyroscopic ring angles
  const outerRx = 0.44 + Math.sin(timeSec * 0.55) * 0.05;
  const outerRy = timeSec * 0.32;
  const outerRz = 0.22;

  const innerRx = -0.38 + Math.cos(timeSec * 0.65) * 0.06;
  const innerRy = -timeSec * 0.52;
  const innerRz = -0.3;

  // PASS 1: Back halves of gyroscopic rings
  drawSplitRing3D(ctx, cam, {
    center: vec3(0, 0, 0),
    radius: 86,
    rx: outerRx,
    ry: outerRy,
    rz: outerRz,
    pass: 'back',
    color: pal.genRingMuted,
    baseAlpha: isDark ? 0.34 : 0.28,
    lineWidth: 1.25,
    ticks: 24,
    tickLength: 4.5,
  });

  drawSplitRing3D(ctx, cam, {
    center: vec3(0, 0, 0),
    radius: 66,
    rx: innerRx,
    ry: innerRy,
    rz: innerRz,
    pass: 'back',
    color: pal.genPrimary,
    baseAlpha: isDark ? 0.58 : 0.46,
    lineWidth: 1.85,
    arcStart: timeSec * 0.9,
    arcLength: Math.PI * 1.35,
  });

  // Collect all 3D entities (core + incoming knowledge tiles + synthesized quiz cards)
  // and depth-sort them cleanly by camera Z for crisp occlusion.
  type RenderEntity = { z: number; draw: () => void };
  const entities: RenderEntity[] = [];

  // 1) Central Faceted AI Synthesis Core
  const coreY = breath * 3.5;
  const corePos = vec3(0, coreY, 0);
  entities.push({
    z: corePos.z,
    draw: () => {
      // Soft luminous core halo
      const cp = projectPoint(corePos, cam);
      const glowR = 34 * cp.scale * (1 + Math.sin(timeSec * 2.4) * 0.08);
      const g = ctx.createRadialGradient(cp.x, cp.y, 0, cp.x, cp.y, glowR);
      g.addColorStop(0, mixRgba(pal.genSecondary, pal.genPrimary, 0.4, isDark ? 0.42 : 0.25));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cp.x, cp.y, glowR, 0, Math.PI * 2);
      ctx.fill();

      drawFacetedCrystal3D(ctx, cam, {
        center: corePos,
        radiusX: 21,
        radiusY: 28,
        rx: Math.sin(timeSec * 0.7) * 0.18 + 0.12,
        ry: timeSec * 0.72,
        rz: Math.cos(timeSec * 0.6) * 0.08,
        darkRgb: pal.genCrystalDark,
        lightRgb: pal.genCrystalLight,
        rimRgb: pal.genCrystalRim,
        edgeColor: isDark ? 'rgba(224, 242, 254, 0.55)' : 'rgba(255, 255, 255, 0.75)',
      });
    },
  });

  // 2) 4 Incoming Knowledge Material Tiles streaming smoothly into the core
  const tileCount = 4;
  const tileCycle = 3.2;
  for (let i = 0; i < tileCount; i++) {
    const phase = ((timeSec / tileCycle) + i / tileCount) % 1;
    const radialT = 1 - easeInOutCubic(phase);
    const orbitRadius = lerp(24, 88, radialT);
    const angle = phase * Math.PI * 1.45 + (i * Math.PI * 2) / tileCount + timeSec * 0.25;
    const elevation = Math.sin(phase * Math.PI + i * 1.4) * 32 * radialT;

    const pos = vec3(
      Math.cos(angle) * orbitRadius,
      elevation + coreY * 0.3,
      Math.sin(angle) * orbitRadius * 0.82
    );

    const fadeIn = smoothstep(0.0, 0.16, phase);
    const fadeOut = 1 - smoothstep(0.76, 0.96, phase);
    const tileAlpha = fadeIn * fadeOut;
    const tileScale = lerp(0.65, 1.0, fadeOut);

    if (tileAlpha > 0.02) {
      entities.push({
        z: pos.z,
        draw: () => {
          const style: SlabStyle = {
            faceTop: pal.cardTop,
            faceBottom: pal.cardBottom,
            sideDark: pal.cardSideDark,
            sideLight: pal.cardSideLight,
            rimStroke: pal.cardRim,
            innerHighlight: pal.cardInnerHighlight,
            opacity: tileAlpha * 0.95,
            edgeEmphasis: clamp(1 - radialT, 0, 1) * 0.85,
            edgeEmphasisColor: pal.genSecondary,
          };
          drawRoundedSlab3D(ctx, cam, {
            center: pos,
            width: 15 * tileScale,
            height: 15 * tileScale,
            depth: 5.5 * tileScale,
            radius: 3.5 * tileScale,
            rx: timeSec * 1.1 + i * 1.3,
            ry: timeSec * 1.3 + i * 0.9,
            rz: i * 0.6,
            cornerSegments: 3,
            style,
            renderSurface: (s) => {
              s.fillLocalRect(
                -4.2 * tileScale,
                2.5 * tileScale,
                8.4 * tileScale,
                1.8 * tileScale,
                mixRgba(pal.genPrimary, pal.genSecondary, 0.35, 0.72)
              );
              s.fillLocalRect(
                -4.2 * tileScale,
                -1.0 * tileScale,
                5.6 * tileScale,
                1.5 * tileScale,
                pal.lineSoft
              );
            },
          });
        },
      });
    }
  }

  // 3) 3 Synthesized 3D Quiz Cards orbiting gracefully around the core
  const cardCount = 3;
  for (let i = 0; i < cardCount; i++) {
    const baseAngle = timeSec * 0.56 + (i * Math.PI * 2) / cardCount;
    const orbitX = 64;
    const orbitZ = 46;
    const x = Math.cos(baseAngle) * orbitX;
    const z = Math.sin(baseAngle) * orbitZ;
    const y = Math.sin(baseAngle * 2 + i) * 10 + breath * 2.5;

    // Emphasize the front-most card with subtle sheen and accent glow
    const frontFactor = smoothstep(-20, 44, z);
    const sheenPhase = ((timeSec * 0.42 + i * 0.33) % 1) * 2.2 - 0.5;

    const cardPos = vec3(x, y, z);
    const cardYaw = -x * 0.0052 + Math.sin(timeSec * 0.9 + i) * 0.08;
    const cardPitch = 0.08 + Math.cos(baseAngle) * 0.06;
    const cardRoll = -x * 0.0014;

    entities.push({
      z: cardPos.z,
      draw: () => {
        const style: SlabStyle = {
          faceTop: pal.cardTop,
          faceBottom: pal.cardBottom,
          sideDark: pal.cardSideDark,
          sideLight: pal.cardSideLight,
          rimStroke: pal.cardRim,
          innerHighlight: pal.cardInnerHighlight,
          accentGlow:
            frontFactor > 0.25
              ? mixRgba(pal.genPrimary, pal.genSecondary, 0.3, frontFactor * (isDark ? 0.16 : 0.09))
              : undefined,
          opacity: lerp(0.76, 1.0, frontFactor),
          sheenProgress: frontFactor > 0.35 ? sheenPhase : undefined,
          sheenColor: pal.cardSheen,
          edgeEmphasis: frontFactor * 0.45,
          edgeEmphasisColor: pal.genPrimary,
        };

        drawRoundedSlab3D(ctx, cam, {
          center: cardPos,
          width: 46,
          height: 58,
          depth: 6.5,
          radius: 7.5,
          rx: cardPitch,
          ry: cardYaw,
          rz: cardRoll,
          cornerSegments: 4,
          style,
          renderSurface: (s) => {
            // Perspective-mapped mini quiz card UI
            const accentFill = mixRgba(
              pal.genPrimary,
              pal.genSecondary,
              i === 1 ? 0.45 : 0.15,
              0.92
            );
            // Header tag pill
            s.fillLocalRect(-16, 21, 14, 3.2, accentFill);
            // Question headline lines
            s.fillLocalRect(-16, 13.5, 31, 2.8, pal.lineStrong);
            s.fillLocalRect(-16, 8.2, 23, 2.4, pal.lineSoft);

            // Three option rows (one selected/crafted)
            const activeRow = i % 3;
            for (let r = 0; r < 3; r++) {
              const rowY = -0.5 - r * 8.2;
              const isSelected = r === activeRow;
              s.drawLocalCircle(-13.5, rowY - 1.2, 2.1, {
                fill: isSelected ? accentFill : undefined,
                stroke: isSelected ? accentFill : pal.lineSoft,
                lineWidth: 1.15,
                segments: 14,
              });
              s.fillLocalRect(
                -8.5,
                rowY,
                isSelected ? 22 : 17 + (r % 2) * 3,
                2.2,
                isSelected ? accentFill : pal.lineMuted
              );
            }
          },
        });
      },
    });
  }

  // Sort back-to-front and render all solid 3D objects
  entities.sort((a, b) => a.z - b.z);
  for (const e of entities) {
    e.draw();
  }

  // PASS 2: Front halves of gyroscopic rings
  drawSplitRing3D(ctx, cam, {
    center: vec3(0, 0, 0),
    radius: 66,
    rx: innerRx,
    ry: innerRy,
    rz: innerRz,
    pass: 'front',
    color: pal.genPrimary,
    baseAlpha: isDark ? 0.72 : 0.58,
    lineWidth: 1.9,
    arcStart: timeSec * 0.9,
    arcLength: Math.PI * 1.35,
  });

  drawSplitRing3D(ctx, cam, {
    center: vec3(0, 0, 0),
    radius: 86,
    rx: outerRx,
    ry: outerRy,
    rz: outerRz,
    pass: 'front',
    color: pal.genRingMuted,
    baseAlpha: isDark ? 0.42 : 0.34,
    lineWidth: 1.25,
    ticks: 24,
    tickLength: 4.5,
  });

  // Kinetic light bead gliding on the inner luminous ring
  const beadAng = timeSec * 0.9 + Math.PI * 1.35;
  const beadWorld = rotateXYZ(vec3(Math.cos(beadAng) * 66, 0, Math.sin(beadAng) * 66), innerRx, innerRy, innerRz);
  drawGlowNode3D(
    ctx,
    cam,
    beadWorld,
    3.1,
    '#FFFFFF',
    mixRgba(pal.genSecondary, pal.genPrimary, 0.35, 0.78),
    0.95
  );
}

/**
 * SCENE 2: EVALUATING AI — "The Optical Rubric Calibrator"
 * Three stacked 3D ceramic answer slabs undergo continuous volumetric 3D optical laser
 * scanning, dynamically levitating, illuminating their bevels, and calibrating rubric bars.
 */
export function renderEvaluatingScene(rc: SceneRenderContext): void {
  const { ctx, width, height, timeSec, isDark } = rc;
  const pal = getPalette(isDark);
  const cam = makeCamera(width, height, 0.01);

  // Subtle emerald-teal studio atmosphere
  const centerP = projectPoint(vec3(0, 0, 0), cam);
  const auraR = Math.min(width, height) * 0.45;
  const aura = ctx.createRadialGradient(centerP.x, centerP.y, 0, centerP.x, centerP.y, auraR);
  aura.addColorStop(0, mixRgba(pal.evalPrimary, pal.evalGlow, 0.4, isDark ? 0.21 : 0.11));
  aura.addColorStop(0.55, mixRgba(pal.evalSecondary, pal.evalPrimary, 0.5, isDark ? 0.07 : 0.035));
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, width, height);

  // Smooth continuous vertical scanner oscillation across the 3 slabs
  const scanCycle = (timeSec * 0.36) % 1;
  const scanWave = easeInOutSine(scanCycle < 0.5 ? scanCycle * 2 : (1 - scanCycle) * 2);
  const scanY = lerp(-44, 44, scanWave);

  // Shared calm architectural viewing angle with gentle living sway
  const stackYaw = -0.34 + Math.sin(timeSec * 0.52) * 0.1;
  const stackPitch = 0.28 + Math.cos(timeSec * 0.44) * 0.03;

  // Ground studio shadow
  const shadowP = projectPoint(vec3(0, -78, 0), cam);
  drawStudioShadow(
    ctx,
    shadowP.x,
    shadowP.y,
    72 * shadowP.scale,
    16 * shadowP.scale,
    pal.shadowRgb,
    pal.shadowOpacity * 0.92
  );

  // Back half of precision calibration base halo ring
  drawSplitRing3D(ctx, cam, {
    center: vec3(0, -56, 0),
    radius: 82,
    rx: 0.24,
    ry: timeSec * 0.24,
    rz: 0,
    pass: 'back',
    color: pal.evalRingMuted,
    baseAlpha: isDark ? 0.34 : 0.28,
    lineWidth: 1.2,
    ticks: 32,
    tickLength: 4,
  });

  // Back half of 3D optical laser scanner frame
  drawSplitRoundedFrame3D(ctx, cam, {
    center: vec3(0, scanY, 0),
    width: 112,
    depth: 78,
    radius: 15,
    rx: stackPitch,
    ry: stackYaw,
    rz: 0,
    pass: 'back',
    color: pal.evalPrimary,
    glowColor: pal.evalGlow,
    lineWidth: 1.9,
    alpha: 0.9,
  });

  // 3 Stacked 3D Answer Slabs (ordered bottom to top so painter's order matches top-down viewing pitch)
  const slabLevels = [
    { baseY: -34, fillTarget: 0.86, lineW: 54 },
    { baseY: 0, fillTarget: 0.94, lineW: 48 },
    { baseY: 34, fillTarget: 0.78, lineW: 58 },
  ];

  // Since camera looks slightly downward (+pitch), bottom slabs sit further back in projection
  // We draw bottom -> middle -> top for clean stacking.
  slabLevels.forEach((slab, idx) => {
    const distToScan = Math.abs(scanY - slab.baseY);
    const activeGlow = Math.exp(-(distToScan * distToScan) / (2 * 17 * 17));
    const liftY = activeGlow * 4.5 + Math.sin(timeSec * 1.4 + idx * 1.1) * 1.2;
    const slabCenter = vec3(0, slab.baseY + liftY, 0);

    // Rubric bar fills dynamically as scanner passes and stays smoothly pulsing
    const barProgress = clamp(
      0.34 + slab.fillTarget * 0.56 * (0.45 + 0.55 * activeGlow + 0.12 * Math.sin(timeSec * 1.8 + idx)),
      0.22,
      0.96
    );

    const style: SlabStyle = {
      faceTop: pal.cardTop,
      faceBottom: pal.cardBottom,
      sideDark: pal.cardSideDark,
      sideLight: pal.cardSideLight,
      rimStroke: pal.cardRim,
      innerHighlight: pal.cardInnerHighlight,
      accentGlow:
        activeGlow > 0.08
          ? mixRgba(pal.evalGlow, pal.evalPrimary, 0.35, activeGlow * (isDark ? 0.24 : 0.14))
          : undefined,
      sheenProgress: activeGlow > 0.25 ? lerp(0.1, 0.9, (scanY - (slab.baseY - 22)) / 44) : undefined,
      sheenColor: mixRgba(pal.evalGlow, [255, 255, 255], 0.65, isDark ? 0.22 : 0.48),
      edgeEmphasis: activeGlow * 0.95,
      edgeEmphasisColor: pal.evalGlow,
    };

    // Draw horizontal-oriented slab (rotated ~90 deg on X so its broad face is the top surface)
    drawRoundedSlab3D(ctx, cam, {
      center: slabCenter,
      width: 90,
      height: 58,
      depth: 8.5,
      radius: 10,
      rx: -Math.PI * 0.5 + stackPitch,
      ry: stackYaw,
      rz: 0,
      cornerSegments: 4,
      style,
      renderSurface: (s) => {
        const evalColor = mixRgba(pal.evalPrimary, pal.evalGlow, activeGlow * 0.6, 0.94);

        // Answer text skeleton rows on the top of the 3D slab
        s.fillLocalRect(-34, 17, slab.lineW, 4.2, pal.lineStrong);
        s.fillLocalRect(-34, 8.5, slab.lineW * 0.72, 3.4, pal.lineSoft);

        // Rubric calibration track
        s.fillLocalRect(-34, -5, 68, 4.4, pal.lineMuted);
        // Active calibrated score fill
        s.fillLocalRect(-34, -5, 68 * barProgress, 4.4, evalColor);

        // Precision verification node at top-right corner of slab
        s.drawLocalCircle(27, 14, 5.2, {
          fill: activeGlow > 0.35 ? evalColor : undefined,
          stroke: evalColor,
          lineWidth: 1.5,
          segments: 16,
        });
        if (activeGlow > 0.25) {
          // Perspective checkmark inside the verification circle
          s.strokeLocalSegment(24.8, 13.8, 26.5, 12.1, '#FFFFFF', 1.45);
          s.strokeLocalSegment(26.5, 12.1, 29.6, 15.8, '#FFFFFF', 1.45);
        }
      },
    });
  });

  // Translucent laser scanning sheet sweeping across the active Y plane
  const planeCorners = [
    vec3(-52, scanY, -34),
    vec3(52, scanY, -34),
    vec3(52, scanY, 34),
    vec3(-52, scanY, 34),
  ].map((p) => projectPoint(rotateXYZ(vec3(p.x, 0, p.z), stackPitch, stackYaw, 0).z !== undefined
    ? add3(rotateXYZ(vec3(p.x, 0, p.z), stackPitch, stackYaw, 0), vec3(0, scanY, 0))
    : p, cam));

  ctx.save();
  ctx.beginPath();
  planeCorners.forEach((pt, idx) => {
    if (idx === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  ctx.closePath();
  ctx.fillStyle = mixRgba(pal.evalGlow, pal.evalPrimary, 0.3, isDark ? 0.11 : 0.085);
  ctx.fill();
  ctx.restore();

  // Front half of 3D optical laser scanner frame
  drawSplitRoundedFrame3D(ctx, cam, {
    center: vec3(0, scanY, 0),
    width: 112,
    depth: 78,
    radius: 15,
    rx: stackPitch,
    ry: stackYaw,
    rz: 0,
    pass: 'front',
    color: pal.evalPrimary,
    glowColor: pal.evalGlow,
    lineWidth: 2.1,
    alpha: 0.98,
  });

  // Front half of base precision calibration ring
  drawSplitRing3D(ctx, cam, {
    center: vec3(0, -56, 0),
    radius: 82,
    rx: 0.24,
    ry: timeSec * 0.24,
    rz: 0,
    pass: 'front',
    color: pal.evalRingMuted,
    baseAlpha: isDark ? 0.42 : 0.34,
    lineWidth: 1.2,
    ticks: 32,
    tickLength: 4,
  });

  // Two precision optical corner beads on the scanner collar
  const cornerLocalA = vec3(54, 0, 36);
  const cornerLocalB = vec3(-54, 0, 36);
  const beadA = add3(rotateXYZ(cornerLocalA, stackPitch, stackYaw, 0), vec3(0, scanY, 0));
  const beadB = add3(rotateXYZ(cornerLocalB, stackPitch, stackYaw, 0), vec3(0, scanY, 0));
  drawGlowNode3D(ctx, cam, beadA, 2.5, '#FFFFFF', mixRgba(pal.evalGlow, pal.evalPrimary, 0.2, 0.85), 0.95);
  drawGlowNode3D(ctx, cam, beadB, 2.5, '#FFFFFF', mixRgba(pal.evalGlow, pal.evalPrimary, 0.2, 0.85), 0.95);
}

/**
 * SCENE 3: QUIZ PREPARATION — "The Poised Quiz Monolith"
 * A serene, upright, solid 3D ceramic-glass quiz card monolith standing calmly at a
 * sculpted studio angle with subtle deck backing, slow glass sheen, and gentle poise.
 */
export function renderReadyScene(rc: SceneRenderContext): void {
  const { ctx, width, height, timeSec, isDark, pointerX, pointerY } = rc;
  const pal = getPalette(isDark);
  const cam = makeCamera(width, height, -0.01);

  // Calm breathing levitation (ultra subtle so the object feels grounded and serene)
  const calmBreath = Math.sin(timeSec * 1.15);
  const floatY = calmBreath * 2.4;

  // Serene studio softbox radial backdrop
  const centerP = projectPoint(vec3(0, floatY, 0), cam);
  const auraR = Math.min(width, height) * 0.45;
  const aura = ctx.createRadialGradient(centerP.x, centerP.y, 0, centerP.x, centerP.y, auraR);
  aura.addColorStop(0, mixRgba(pal.genPrimary, pal.genSecondary, 0.4, isDark ? 0.16 : 0.085));
  aura.addColorStop(0.6, mixRgba(pal.evalGlow, pal.genPrimary, 0.7, isDark ? 0.05 : 0.025));
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, width, height);

  // Sculpted ground shadow directly beneath the standing monolith
  const shadowP = projectPoint(vec3(0, -76, 0), cam);
  drawStudioShadow(
    ctx,
    shadowP.x,
    shadowP.y,
    58 * shadowP.scale * (1 - calmBreath * 0.025),
    12 * shadowP.scale,
    pal.shadowRgb,
    pal.shadowOpacity * 1.08
  );

  // Single whisper-soft grounding pedestal ring on floor plane (back pass)
  drawSplitRing3D(ctx, cam, {
    center: vec3(0, -72, 0),
    radius: 62,
    rx: 0.14,
    ry: 0.2,
    rz: 0,
    pass: 'back',
    color: pal.genRingMuted,
    baseAlpha: isDark ? 0.24 : 0.2,
    lineWidth: 1.05,
  });

  // Upright, composed 3/4 sculpture angle + gentle damped desktop micro-tilt
  const yaw = -0.22 + Math.sin(timeSec * 0.42) * 0.035 + pointerX * 0.095;
  const pitch = 0.065 + Math.cos(timeSec * 0.36) * 0.015 - pointerY * 0.065;
  const roll = 0.012 + pointerX * 0.015;

  // Subtle stacked backing plate behind the hero monolith (gives tangible deck depth)
  const backOffset = rotateXYZ(vec3(9, -3, -15), pitch, yaw, roll);
  drawRoundedSlab3D(ctx, cam, {
    center: add3(vec3(0, floatY, 0), backOffset),
    width: 82,
    height: 108,
    depth: 6,
    radius: 13,
    rx: pitch,
    ry: yaw + 0.04,
    rz: roll - 0.035,
    cornerSegments: 5,
    style: {
      faceTop: pal.backPlateTop,
      faceBottom: pal.backPlateBottom,
      sideDark: pal.backPlateSideDark,
      sideLight: pal.backPlateSideLight,
      rimStroke: pal.cardRim,
      innerHighlight: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.6)',
      opacity: 0.82,
    },
  });

  // Slow periodic glass sheen sweeping diagonally every 6.8 seconds
  const sheenCycle = (timeSec % 6.8) / 6.8;
  const sheenProgress = sheenCycle < 0.28 ? easeInOutCubic(sheenCycle / 0.28) * 1.45 - 0.22 : -1;

  // Primary Standing 3D Quiz Monolith
  drawRoundedSlab3D(ctx, cam, {
    center: vec3(0, floatY, 4),
    width: 86,
    height: 114,
    depth: 10.5,
    radius: 14,
    rx: pitch,
    ry: yaw,
    rz: roll,
    cornerSegments: 6,
    style: {
      faceTop: pal.cardTop,
      faceBottom: pal.cardBottom,
      sideDark: pal.cardSideDark,
      sideLight: pal.cardSideLight,
      rimStroke: pal.cardRim,
      innerHighlight: pal.cardInnerHighlight,
      accentGlow: mixRgba(pal.genPrimary, pal.genSecondary, 0.35, isDark ? 0.14 : 0.07),
      sheenProgress,
      sheenColor: pal.cardSheen,
    },
    renderSurface: (s) => {
      const accentPrimary = mixRgba(pal.genPrimary, pal.genSecondary, 0.18, 0.94);
      const readyEmerald = mixRgba(pal.evalPrimary, pal.evalGlow, 0.35, 0.95);

      // Top QuizLab precision lens emblem (echoes brand mark calmly)
      s.drawLocalCircle(-17, 34, 8.8, {
        fill: isDark ? 'rgba(250, 250, 250, 0.94)' : 'rgba(9, 9, 11, 0.94)',
        segments: 20,
      });
      s.drawLocalCircle(-17.8, 34.8, 4.1, {
        stroke: isDark ? '#09090B' : '#FFFFFF',
        lineWidth: 1.55,
        segments: 16,
      });
      s.drawLocalCircle(-17.8, 34.8, 1.45, {
        fill: accentPrimary,
        segments: 12,
      });
      s.strokeLocalSegment(-15.0, 31.8, -12.6, 29.4, accentPrimary, 1.7);

      // Subtle ready status pill top-right
      s.fillLocalRect(8, 36.2, 18, 4.4, mixRgba(pal.evalPrimary, pal.evalGlow, 0.3, isDark ? 0.28 : 0.15));
      s.drawLocalCircle(12.2, 34, 1.7, {
        fill: readyEmerald,
        segments: 12,
      });
      s.fillLocalRect(15.8, 34.9, 7.6, 1.8, readyEmerald);

      // Clean editorial title & content bars representing a complete ready quiz
      s.fillLocalRect(-26, 14, 48, 4.6, pal.lineStrong);
      s.fillLocalRect(-26, 6.2, 34, 3.6, pal.lineSoft);

      // Delicate hairline divider
      s.fillLocalRect(-26, -3.5, 52, 0.9, pal.lineMuted);

      // Three poised structured quiz option rows
      const rows = [
        { y: -12, w: 38, active: true },
        { y: -23, w: 32, active: false },
        { y: -34, w: 40, active: false },
      ];
      for (const row of rows) {
        s.drawLocalCircle(-23, row.y - 1.5, 2.7, {
          fill: row.active ? accentPrimary : undefined,
          stroke: row.active ? accentPrimary : pal.lineSoft,
          lineWidth: 1.2,
          segments: 14,
        });
        s.fillLocalRect(
          -16.5,
          row.y,
          row.w,
          3.0,
          row.active ? mixRgba(pal.genPrimary, pal.genSecondary, 0.25, isDark ? 0.72 : 0.65) : pal.lineMuted
        );
      }
    },
  });

  // Grounding pedestal ring (front pass)
  drawSplitRing3D(ctx, cam, {
    center: vec3(0, -72, 0),
    radius: 62,
    rx: 0.14,
    ry: 0.2,
    rz: 0,
    pass: 'front',
    color: pal.genRingMuted,
    baseAlpha: isDark ? 0.32 : 0.26,
    lineWidth: 1.05,
  });
}

export function renderStudio3DScene(mode: Studio3DSceneMode, rc: SceneRenderContext): void {
  if (mode === 'generating') {
    renderGeneratingScene(rc);
  } else if (mode === 'evaluating') {
    renderEvaluatingScene(rc);
  } else {
    renderReadyScene(rc);
  }
}
