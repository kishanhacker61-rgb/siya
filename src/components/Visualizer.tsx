import React, { useEffect, useRef } from "react";
import { motion } from "motion/react";

export type VisualizerState = "idle" | "listening" | "processing" | "speaking";

export type VisualizerStyle =
  | "crystal-orb"
  | "quantum-neon"
  | "aurora-vortex"
  | "particle-matrix"
  | "sound-wave";

export interface VisualizerStyleOption {
  id: VisualizerStyle;
  name: string;
  badge: string;
  tagline: string;
  description: string;
  icon: string;
  gradient: string;
  accentColor: string;
}

export const VISUALIZER_STYLES: VisualizerStyleOption[] = [
  {
    id: "crystal-orb",
    name: "Cyan 3D Particle Wave Sphere",
    badge: "3D Particle Cloud",
    tagline: "3D undulating cyan point-cloud wave sphere",
    description: "Pure 3D undulating cyan particle cloud sphere with organic fluid wave ripples, spherical perspective depth, and zero borders.",
    icon: "🌐",
    gradient: "from-cyan-400 via-sky-400 to-blue-500",
    accentColor: "#00f0ff",
  },
  {
    id: "quantum-neon",
    name: "Quantum Neon Reactor",
    badge: "Cyber High-Voltage",
    tagline: "Electric plasma rings with laser arcs",
    description: "High-energy cybernetic plasma reactor with rotating holographic ticks, pulsing neon energy rings, and laser frequency spikes.",
    icon: "⚡",
    gradient: "from-fuchsia-500 via-violet-600 to-cyan-400",
    accentColor: "#ec4899",
  },
  {
    id: "aurora-vortex",
    name: "Aurora Nebula Vortex",
    badge: "Cosmic Spiral",
    tagline: "Swirling galaxy dust with aurora fluid",
    description: "Deep-space cosmic nebula vortex with rotating stellar arms, chromatic stardust particles, and breathing interstellar aura.",
    icon: "🌌",
    gradient: "from-emerald-400 via-teal-500 to-purple-600",
    accentColor: "#10b981",
  },
  {
    id: "particle-matrix",
    name: "Neural Particle Matrix",
    badge: "3D Hologram",
    tagline: "3D constellation neural mesh",
    description: "Interactive 3D digital neural mesh with interconnected holographic nodes, geometric constellation lines, and reactive audio peaks.",
    icon: "🕸️",
    gradient: "from-amber-400 via-orange-500 to-rose-500",
    accentColor: "#f59e0b",
  },
];

interface VisualizerProps {
  state: VisualizerState;
  style?: VisualizerStyle;
  onSelectStyle?: (style: VisualizerStyle) => void;
}

interface RimParticle {
  angle: number;
  speed: number;
  size: number;
  alpha: number;
  color: string;
  radiusOffset?: number;
}

interface MatrixNode {
  x: number;
  y: number;
  z: number;
  baseX: number;
  baseY: number;
  baseZ: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
}

export default function Visualizer({ state, style = "crystal-orb", onSelectStyle }: VisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let time = 0;

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect && rect.width > 0 && rect.height > 0) {
        const dpr = window.devicePixelRatio || 1;
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
      }
    };

    resizeCanvas();
    const resizeObserver = new ResizeObserver(() => {
      resizeCanvas();
    });
    resizeObserver.observe(canvas);
    window.addEventListener("resize", resizeCanvas);

    // 1. Crystal Orb Particles
    const rimParticles: RimParticle[] = [];
    const orbColors = ["#38bdf8", "#00c6ff", "#818cf8", "#c084fc", "#3b82f6", "#ffffff"];
    for (let i = 0; i < 32; i++) {
      rimParticles.push({
        angle: Math.random() * Math.PI * 2,
        speed: (0.008 + Math.random() * 0.014) * (Math.random() > 0.5 ? 1 : -1),
        size: 1.5 + Math.random() * 2.5,
        alpha: 0.4 + Math.random() * 0.6,
        color: orbColors[Math.floor(Math.random() * orbColors.length)],
      });
    }

    // 2. Aurora Vortex Particles (Cosmic spiral)
    const vortexParticles: RimParticle[] = [];
    const auroraColors = ["#34d399", "#2dd4bf", "#38bdf8", "#818cf8", "#c084fc", "#f472b6"];
    for (let i = 0; i < 90; i++) {
      const radiusFraction = Math.pow(Math.random(), 0.65);
      vortexParticles.push({
        angle: Math.random() * Math.PI * 2,
        speed: (0.005 + (1 - radiusFraction) * 0.02) * (Math.random() > 0.1 ? 1 : -1),
        size: 1.2 + Math.random() * 2.8,
        alpha: 0.25 + Math.random() * 0.75,
        color: auroraColors[Math.floor(Math.random() * auroraColors.length)],
        radiusOffset: radiusFraction,
      });
    }

    // 3. 3D Particle Matrix Nodes
    const matrixNodes: MatrixNode[] = [];
    const matrixColors = ["#f59e0b", "#fbbf24", "#f97316", "#ef4444", "#a855f7", "#38bdf8"];
    const nodeCount = 55;
    for (let i = 0; i < nodeCount; i++) {
      // Points inside a sphere
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      const r = Math.cbrt(Math.random()) * 140;

      const sinPhi = Math.sin(phi);
      const x = r * sinPhi * Math.cos(theta);
      const y = r * sinPhi * Math.sin(theta);
      const z = r * Math.cos(phi);

      matrixNodes.push({
        x,
        y,
        z,
        baseX: x,
        baseY: y,
        baseZ: z,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        vz: (Math.random() - 0.5) * 0.4,
        size: 2 + Math.random() * 2.5,
        color: matrixColors[Math.floor(Math.random() * matrixColors.length)],
      });
    }

    const render = () => {
      time += 0.016;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const width = canvas.width;
      const height = canvas.height;
      if (width <= 0 || height <= 0) return;
      const centerX = width / 2;
      const centerY = height / 2;
      const baseOrbRadius = Math.min(width, height) * 0.28;
      if (baseOrbRadius <= 0) return;

      // Dynamics according to voice/audio state
      const pulseRate = state === "speaking" ? 6 : state === "listening" ? 3 : 1.5;
      const pulseAmp = state === "speaking" ? 7 : state === "listening" ? 4.5 : 2;
      const orbRadius = Math.max(10, baseOrbRadius + Math.sin(time * pulseRate) * pulseAmp);

      let speedMult = 1;
      let waveFrequency = 2;
      let waveAmplitude = 18;

      if (state === "listening") {
        speedMult = 1.5;
        waveAmplitude = 25;
        waveFrequency = 3;
      } else if (state === "processing") {
        speedMult = 2.2;
        waveAmplitude = 32;
        waveFrequency = 4;
      } else if (state === "speaking") {
        speedMult = 1.85;
        waveAmplitude = 36 + Math.sin(time * 12) * 16;
        waveFrequency = 3.5;
      }

      ctx.save();
      ctx.translate(centerX, centerY);

      // =========================================================================
      // STYLE 1: CYAN 3D PARTICLE WAVE SPHERE (Pure borderless point cloud)
      // =========================================================================
      if (style === "crystal-orb" || style === "sound-wave" || !style) {
        ctx.save();
        ctx.globalCompositeOperation = "screen";

        const R0 = orbRadius * 0.94;
        const speed = state === "speaking" ? 2.2 : state === "listening" ? 1.5 : state === "processing" ? 2.6 : 0.92;
        const waveAmp = state === "speaking" ? 16 : state === "listening" ? 11 : state === "processing" ? 14 : 7.5;

        // 3D rotation parameters
        const pitch = 0.36; // tilt sphere forward so poles and 3D contours are visible
        const yaw = time * 0.22 * speed; // slow graceful 3D rotation

        // 4 Batched particle buckets for high performance (60 FPS with 5,000+ dots)
        const tier1: { x: number; y: number; r: number }[] = []; // Rim & bright crests
        const tier2: { x: number; y: number; r: number }[] = []; // Upper body waves
        const tier3: { x: number; y: number; r: number }[] = []; // Mid face contours
        const tier4: { x: number; y: number; r: number }[] = []; // Deep wave troughs

        const latRings = 62;
        for (let i = 1; i < latRings; i++) {
          const latNorm = i / latRings; // 0 to 1
          const theta = -Math.PI / 2 + latNorm * Math.PI; // latitude from south to north pole

          // Adapt point count to latitude circumference for even point spacing
          const cosLat = Math.cos(theta);
          const pointsInRing = Math.max(28, Math.round(92 * Math.pow(cosLat, 0.65)));

          // Slight phase stagger between rings creates natural woven organic lattice
          const ringStagger = (i % 2) * (Math.PI / pointsInRing);

          for (let j = 0; j < pointsInRing; j++) {
            const phi = (j / pointsInRing) * Math.PI * 2 + ringStagger;

            // 3D fluid harmonic displacement across sphere surface
            const w1 = Math.sin(phi * 6 - time * 1.3 * speed + theta * 3.2) * waveAmp;
            const w2 = Math.cos(phi * 4 + time * 0.95 * speed - theta * 4.2) * (waveAmp * 0.55);
            const w3 = Math.sin(theta * 8 + time * 1.6 * speed) * (waveAmp * 0.35);
            const w4 = Math.sin(phi * 10 - time * 2.1 * speed + theta * 2.0) * (waveAmp * 0.2);
            const r = R0 + w1 + w2 + w3 + w4;

            // Spherical to 3D Cartesian coordinates
            const x0 = r * cosLat * Math.cos(phi);
            const y0 = r * Math.sin(theta);
            const z0 = r * cosLat * Math.sin(phi);

            // 3D Euler rotations: Pitch (X) -> Yaw (Y)
            const y1 = y0 * Math.cos(pitch) - z0 * Math.sin(pitch);
            const z1 = y0 * Math.sin(pitch) + z0 * Math.cos(pitch);

            const x2 = x0 * Math.cos(yaw) + z1 * Math.sin(yaw);
            const z2 = -x0 * Math.sin(yaw) + z1 * Math.cos(yaw);
            const y2 = y1;

            // Backface depth culling: only keep points in front hemisphere & tangent rim
            if (z2 > -R0 * 0.1) {
              const normZ = Math.max(0, z2 / R0); // 1 at center, 0 at outer rim
              const rimFactor = 1 - normZ; // 0 at center, 1 at outer rim

              // Elevation factor based on local wave height
              const waveHeight = (w1 + w2) / (waveAmp * 1.55); // -1 to +1

              // Silhouette rim points appear denser and larger, center points are fine dots
              const ptRadius = 0.95 + rimFactor * 0.65 + Math.max(0, waveHeight) * 0.25;

              // Bucket into tiers for single-batch rendering
              if (rimFactor > 0.72 || waveHeight > 0.55) {
                tier1.push({ x: x2, y: y2, r: ptRadius });
              } else if (rimFactor > 0.45 || waveHeight > 0.15) {
                tier2.push({ x: x2, y: y2, r: ptRadius * 0.95 });
              } else if (waveHeight > -0.3) {
                tier3.push({ x: x2, y: y2, r: ptRadius * 0.9 });
              } else {
                tier4.push({ x: x2, y: y2, r: ptRadius * 0.85 });
              }
            }
          }
        }

        // Render Tier 4: Deep wave troughs (deep ocean cyan)
        if (tier4.length > 0) {
          ctx.fillStyle = "rgba(0, 145, 185, 0.38)";
          ctx.beginPath();
          for (let k = 0; k < tier4.length; k++) {
            const p = tier4[k];
            ctx.moveTo(p.x + p.r, p.y);
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          }
          ctx.fill();
        }

        // Render Tier 3: Mid face contours (vibrant cyan)
        if (tier3.length > 0) {
          ctx.fillStyle = "rgba(0, 195, 235, 0.58)";
          ctx.beginPath();
          for (let k = 0; k < tier3.length; k++) {
            const p = tier3[k];
            ctx.moveTo(p.x + p.r, p.y);
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          }
          ctx.fill();
        }

        // Render Tier 2: Upper body waves (bright electric cyan)
        if (tier2.length > 0) {
          ctx.fillStyle = "rgba(0, 225, 255, 0.78)";
          ctx.beginPath();
          for (let k = 0; k < tier2.length; k++) {
            const p = tier2[k];
            ctx.moveTo(p.x + p.r, p.y);
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          }
          ctx.fill();
        }

        // Render Tier 1: Outer rim & wave crests (brilliant luminous cyan with soft bloom)
        if (tier1.length > 0) {
          ctx.save();
          ctx.shadowColor = "#00f0ff";
          ctx.shadowBlur = 10;
          ctx.fillStyle = "rgba(180, 248, 255, 0.98)";
          ctx.beginPath();
          for (let k = 0; k < tier1.length; k++) {
            const p = tier1[k];
            ctx.moveTo(p.x + p.r, p.y);
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          }
          ctx.fill();
          ctx.restore();
        }

        ctx.restore();
      }

      // =========================================================================
      // STYLE 2: QUANTUM NEON (Cybernetic Plasma Reactor & Laser Rings)
      // =========================================================================
      else if (style === "quantum-neon") {
        // Deep cyber reactor base
        const reactorGlow = ctx.createRadialGradient(0, 0, orbRadius * 0.2, 0, 0, orbRadius * 1.5);
        reactorGlow.addColorStop(0, "rgba(236, 72, 153, 0.45)");
        reactorGlow.addColorStop(0.4, "rgba(139, 92, 246, 0.25)");
        reactorGlow.addColorStop(0.8, "rgba(6, 182, 212, 0.1)");
        reactorGlow.addColorStop(1, "rgba(0, 0, 0, 0)");

        ctx.fillStyle = reactorGlow;
        ctx.beginPath();
        ctx.arc(0, 0, orbRadius * 1.5, 0, Math.PI * 2);
        ctx.fill();

        // Solid dark core disc
        ctx.beginPath();
        ctx.arc(0, 0, orbRadius, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(10, 10, 20, 0.88)";
        ctx.fill();

        // Concentric Holographic Cyber Ticks & Rotating Ring Arcs
        const rings = [
          { r: orbRadius * 1.25, speed: 0.8, color: "#06b6d4", segments: 4, width: 2 },
          { r: orbRadius * 1.12, speed: -1.2, color: "#ec4899", segments: 6, width: 2.5 },
          { r: orbRadius * 0.98, speed: 1.5, color: "#a855f7", segments: 3, width: 3 },
          { r: orbRadius * 0.75, speed: -2.0, color: "#38bdf8", segments: 8, width: 1.5 },
        ];

        rings.forEach((ring) => {
          ctx.save();
          ctx.rotate(time * ring.speed * speedMult);
          const segAngle = (Math.PI * 2) / ring.segments;
          const arcLength = segAngle * 0.65;

          for (let s = 0; s < ring.segments; s++) {
            const startA = s * segAngle;
            const endA = startA + arcLength;

            ctx.beginPath();
            ctx.arc(0, 0, ring.r, startA, endA);
            ctx.strokeStyle = ring.color;
            ctx.lineWidth = ring.width;
            ctx.shadowColor = ring.color;
            ctx.shadowBlur = 12;
            ctx.stroke();

            // Accent Cyber Node Dots at arc tips
            const tipX = Math.cos(endA) * ring.r;
            const tipY = Math.sin(endA) * ring.r;
            ctx.beginPath();
            ctx.arc(tipX, tipY, ring.width * 1.5, 0, Math.PI * 2);
            ctx.fillStyle = "#ffffff";
            ctx.fill();
          }
          ctx.restore();
        });

        // Radial High-Voltage Laser Frequency Spikes
        const spikeCount = 64;
        ctx.save();
        ctx.rotate(-time * 0.5 * speedMult);
        for (let i = 0; i < spikeCount; i++) {
          const angle = (i / spikeCount) * Math.PI * 2;
          const freqPulse = Math.sin(i * 3 + time * 8 * speedMult) * Math.cos(i * 2 - time * 6);
          const spikeHeight = Math.max(4, (freqPulse + 1) * (state === "speaking" ? 24 : state === "listening" ? 16 : 8));

          const innerR = orbRadius * 0.82;
          const outerR = innerR + spikeHeight;

          const sx1 = Math.cos(angle) * innerR;
          const sy1 = Math.sin(angle) * innerR;
          const sx2 = Math.cos(angle) * outerR;
          const sy2 = Math.sin(angle) * outerR;

          ctx.beginPath();
          ctx.moveTo(sx1, sy1);
          ctx.lineTo(sx2, sy2);
          ctx.strokeStyle = i % 2 === 0 ? "rgba(236, 72, 153, 0.85)" : "rgba(6, 182, 212, 0.85)";
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.restore();

        // Pulsing Neon Core Sphere
        const coreGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, orbRadius * 0.55);
        coreGrad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
        coreGrad.addColorStop(0.3, "rgba(236, 72, 153, 0.8)");
        coreGrad.addColorStop(0.7, "rgba(139, 92, 246, 0.4)");
        coreGrad.addColorStop(1, "rgba(6, 182, 212, 0)");

        ctx.fillStyle = coreGrad;
        ctx.shadowColor = "#ec4899";
        ctx.shadowBlur = 25;
        ctx.beginPath();
        ctx.arc(0, 0, orbRadius * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      // =========================================================================
      // STYLE 3: AURORA VORTEX (Cosmic Nebula & Galactic Swirl)
      // =========================================================================
      else if (style === "aurora-vortex") {
        // Interstellar cosmic nebula backdrop
        const nebulaGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, orbRadius * 1.6);
        nebulaGrad.addColorStop(0, "rgba(16, 185, 129, 0.25)");
        nebulaGrad.addColorStop(0.35, "rgba(56, 189, 248, 0.2)");
        nebulaGrad.addColorStop(0.7, "rgba(147, 51, 234, 0.25)");
        nebulaGrad.addColorStop(1, "rgba(0, 0, 0, 0)");

        ctx.fillStyle = nebulaGrad;
        ctx.beginPath();
        ctx.arc(0, 0, orbRadius * 1.6, 0, Math.PI * 2);
        ctx.fill();

        // Swirling Nebula Galactic Spiral Arms
        const armCount = 4;
        ctx.save();
        for (let a = 0; a < armCount; a++) {
          const armAngleOffset = (a * Math.PI * 2) / armCount;
          ctx.beginPath();
          const armSteps = 60;
          for (let s = 0; s < armSteps; s++) {
            const progress = s / armSteps;
            const r = progress * orbRadius * 1.35;
            const spiralAngle = armAngleOffset + progress * Math.PI * 2.2 + time * 1.2 * speedMult;

            const px = Math.cos(spiralAngle) * r;
            const py = Math.sin(spiralAngle) * r;

            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = a % 2 === 0 ? "rgba(52, 211, 153, 0.6)" : "rgba(192, 132, 252, 0.6)";
          ctx.lineWidth = 4 + (state === "speaking" ? 3 : 1);
          ctx.shadowColor = a % 2 === 0 ? "#34d399" : "#c084fc";
          ctx.shadowBlur = 18;
          ctx.stroke();
        }
        ctx.restore();

        // Celestial Stardust Swirling Particles
        vortexParticles.forEach((p) => {
          const currentR = (p.radiusOffset || 0.5) * orbRadius * 1.35;
          p.angle += (p.speed + (1 / (currentR + 10)) * 2) * speedMult;

          const px = Math.cos(p.angle) * currentR;
          const py = Math.sin(p.angle) * currentR;

          ctx.fillStyle = p.color;
          ctx.globalAlpha = p.alpha;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;

        // Dark Central Eclipse Disc for high-contrast typography
        ctx.beginPath();
        ctx.arc(0, 0, orbRadius * 0.78, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(7, 10, 20, 0.85)";
        ctx.fill();

        // Aurora Ring Border
        ctx.beginPath();
        ctx.arc(0, 0, orbRadius * 0.78, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(52, 211, 153, 0.8)";
        ctx.lineWidth = 2.5;
        ctx.shadowColor = "#34d399";
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // =========================================================================
      // STYLE 4: NEURAL PARTICLE MATRIX (3D Geometric Constellation)
      // =========================================================================
      else if (style === "particle-matrix") {
        // Dark translucent base
        ctx.beginPath();
        ctx.arc(0, 0, orbRadius * 1.3, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(15, 12, 24, 0.85)";
        ctx.shadowColor = "rgba(245, 158, 11, 0.25)";
        ctx.shadowBlur = 20;
        ctx.fill();
        ctx.shadowBlur = 0;

        // 3D Rotation matrices
        const rotXAngle = time * 0.6 * speedMult;
        const rotYAngle = time * 0.8 * speedMult;
        const cosX = Math.cos(rotXAngle);
        const sinX = Math.sin(rotXAngle);
        const cosY = Math.cos(rotYAngle);
        const sinY = Math.sin(rotYAngle);

        const fov = 350;
        const projectedNodes: { x: number; y: number; z: number; size: number; color: string; alpha: number }[] = [];

        matrixNodes.forEach((node) => {
          // Dynamic sound perturbation
          const soundAmp = state === "speaking" ? 1.4 : state === "listening" ? 1.2 : 1.0;
          let curX = node.baseX * soundAmp;
          let curY = node.baseY * soundAmp;
          let curZ = node.baseZ * soundAmp;

          // Rotate around Y
          let x1 = curX * cosY + curZ * sinY;
          let y1 = curY;
          let z1 = -curX * sinY + curZ * cosY;

          // Rotate around X
          let x2 = x1;
          let y2 = y1 * cosX - z1 * sinX;
          let z2 = y1 * sinX + z1 * cosX;

          // Project 3D -> 2D
          const scale = fov / (fov + z2 + 100);
          const projX = x2 * scale;
          const projY = y2 * scale;
          const alpha = Math.max(0.2, Math.min(1, (z2 + 150) / 300));

          projectedNodes.push({
            x: projX,
            y: projY,
            z: z2,
            size: node.size * scale,
            color: node.color,
            alpha,
          });
        });

        // Draw Interconnecting Constellation Lines between nearby nodes
        const maxDist = 65;
        ctx.lineWidth = 1;
        for (let i = 0; i < projectedNodes.length; i++) {
          for (let j = i + 1; j < projectedNodes.length; j++) {
            const p1 = projectedNodes[i];
            const p2 = projectedNodes[j];
            const dx = p1.x - p2.x;
            const dy = p1.y - p2.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < maxDist) {
              const lineAlpha = (1 - dist / maxDist) * 0.45 * Math.min(p1.alpha, p2.alpha);
              ctx.beginPath();
              ctx.moveTo(p1.x, p1.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.strokeStyle = `rgba(245, 158, 11, ${lineAlpha})`;
              ctx.stroke();
            }
          }
        }

        // Draw Matrix Nodes
        projectedNodes.forEach((p) => {
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(1, p.size), 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = p.alpha;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 8;
          ctx.fill();
        });
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;

        // Outer Hexagonal / Geometric Orbit Border
        const hexSegments = 6;
        ctx.save();
        ctx.rotate(-time * 0.3 * speedMult);
        ctx.beginPath();
        for (let h = 0; h <= hexSegments; h++) {
          const hAngle = (h / hexSegments) * Math.PI * 2;
          const hx = Math.cos(hAngle) * orbRadius * 1.15;
          const hy = Math.sin(hAngle) * orbRadius * 1.15;
          if (h === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.strokeStyle = "rgba(245, 158, 11, 0.75)";
        ctx.lineWidth = 2;
        ctx.shadowColor = "#f59e0b";
        ctx.shadowBlur = 12;
        ctx.stroke();
        ctx.restore();
        ctx.shadowBlur = 0;
      }



      ctx.restore();

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [state, style]);

  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-hidden pointer-events-none z-10 p-4">
      <div className="relative w-full aspect-square max-w-[580px] max-h-[580px] flex items-center justify-center">
        {/* Dynamic Canvas Visualizer */}
        <canvas
          ref={canvasRef}
          className="w-full h-full aspect-square pointer-events-none"
        />

        {/* Centered Typography Overlay inside the orb */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none select-none z-20 px-6">
          <motion.h2
            animate={
              state === "speaking"
                ? { scale: [1, 1.05, 0.98, 1.02, 1] }
                : state === "processing"
                ? { opacity: [0.8, 1, 0.8] }
                : { scale: 1, opacity: 1 }
            }
            transition={{ duration: 0.8, repeat: Infinity, ease: "easeInOut" }}
            className="font-bold tracking-[0.45em] text-2xl sm:text-3xl md:text-4xl pl-[0.45em] transition-all duration-300 text-white drop-shadow-[0_0_20px_rgba(56,189,248,0.6)]"
          >
            SIYA
          </motion.h2>

          {/* State label */}
          <motion.span
            animate={{ opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            className={`text-[10px] sm:text-[11px] tracking-[0.25em] uppercase font-mono font-bold mt-1 pl-[0.25em] transition-all duration-300 ${
              style === "crystal-orb"
                ? "text-sky-300 drop-shadow-[0_0_8px_rgba(56,189,248,0.8)]"
                : style === "quantum-neon"
                ? "text-fuchsia-400 drop-shadow-[0_0_8px_rgba(236,72,153,0.8)]"
                : style === "aurora-vortex"
                ? "text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.8)]"
                : style === "particle-matrix"
                ? "text-amber-400 drop-shadow-[0_0_8px_rgba(245,158,11,0.8)]"
                : "text-cyan-400 drop-shadow-[0_0_8px_rgba(6,182,212,0.8)]"
            }`}
          >
            {state === "listening"
              ? "● Listening..."
              : state === "processing"
              ? "● Replying..."
              : state === "speaking"
              ? "● Speaking..."
              : "Ready"}
          </motion.span>
        </div>
      </div>
    </div>
  );
}
