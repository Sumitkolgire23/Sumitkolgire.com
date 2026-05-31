"use client";

import { useEffect, useRef } from "react";

interface Node3D {
  x: number;
  y: number;
  z: number;
  baseX: number;
  baseY: number;
  baseZ: number;
  phaseX: number;
  phaseY: number;
  phaseZ: number;
  speed: number;
  radius: number;
}

interface Connection {
  i: number;
  j: number;
}

export default function CanvasNeuralNet() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number | null>(null);
  
  // Mouse coordinates (normalized -1 to 1)
  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    // Node Count and Generation
    const nodeCount = 25;
    const nodes: Node3D[] = [];

    // Generate nodes inside a spherical volume (matching NeuralScene)
    for (let i = 0; i < nodeCount; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      const r = Math.cbrt(Math.random()) * 2.2; // radius up to 2.2

      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.sin(phi) * Math.sin(theta);
      const z = r * Math.cos(phi);

      nodes.push({
        x, y, z,
        baseX: x,
        baseY: y,
        baseZ: z,
        phaseX: Math.random() * Math.PI * 2,
        phaseY: Math.random() * Math.PI * 2,
        phaseZ: Math.random() * Math.PI * 2,
        speed: 0.3 + Math.random() * 0.4,
        radius: 0.05 + Math.random() * 0.05,
      });
    }

    // Precompute connections based on distance threshold
    const connections: Connection[] = [];
    const threshold = 1.6;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[i].baseX - nodes[j].baseX;
        const dy = nodes[i].baseY - nodes[j].baseY;
        const dz = nodes[i].baseZ - nodes[j].baseZ;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist < threshold) {
          connections.push({ i, j });
        }
      }
    }

    // Handle canvas sizing and high DPR
    const resize = () => {
      const container = containerRef.current;
      if (!container || !canvas) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = container.clientWidth;
      const height = container.clientHeight || 320;

      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.scale(dpr, dpr);
    };

    resize();
    window.addEventListener("resize", resize);

    // Track mouse move over container
    const handleMouseMove = (e: MouseEvent) => {
      const container = containerRef.current;
      if (!container) return;
      
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      
      mouseRef.current.targetX = x;
      mouseRef.current.targetY = y;
    };

    const handleMouseLeave = () => {
      mouseRef.current.targetX = 0;
      mouseRef.current.targetY = 0;
    };

    const container = containerRef.current;
    if (container) {
      container.addEventListener("mousemove", handleMouseMove);
      container.addEventListener("mouseleave", handleMouseLeave);
    }

    // Rotation state
    let angleX = 0;
    let angleY = 0;
    const startTime = Date.now();

    // Animation Loop
    const render = () => {
      const container = containerRef.current;
      if (!container || !canvas) return;

      const width = container.clientWidth;
      const height = container.clientHeight || 320;

      ctx.clearRect(0, 0, width, height);

      const time = (Date.now() - startTime) * 0.001;

      // Lerp mouse coordinates
      const mouse = mouseRef.current;
      mouse.x += (mouse.targetX - mouse.x) * 0.04;
      mouse.y += (mouse.targetY - mouse.y) * 0.04;

      // Calculate target rotation angles (matching three.js multipliers)
      const targetAngleX = mouse.y * 0.25;
      const targetAngleY = mouse.x * 0.35;

      angleX += (targetAngleX - angleX) * 0.04;
      angleY += (targetAngleY - angleY) * 0.04;

      const cosX = Math.cos(angleX);
      const sinX = Math.sin(angleX);
      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);

      // 1. Update Drift & Project Nodes
      const projected = nodes.map((node) => {
        // Drift offsets
        const ox = Math.sin(time * node.speed + node.phaseX) * 0.06;
        const oy = Math.cos(time * node.speed + node.phaseY) * 0.06;
        const oz = Math.sin(time * node.speed + node.phaseZ) * 0.04;

        // Apply drift
        const dx = node.baseX + ox;
        const dy = node.baseY + oy;
        const dz = node.baseZ + oz;

        // Rotate Y axis (horizontal mouse movement)
        const x1 = dx * cosY - dz * sinY;
        const z1 = dx * sinY + dz * cosY;

        // Rotate X axis (vertical mouse movement)
        const y2 = dy * cosX - z1 * sinX;
        const z2 = dy * sinX + z1 * cosX;

        // Perspective Projection
        const fov = 380; // Focal length
        const distance = 4.8; // Camera distance
        const projScale = fov / (z2 + distance);
        const px = width / 2 + x1 * projScale;
        const py = height / 2 + y2 * projScale;

        // Node scale pulsing
        const pulse = 1.0 + Math.sin(time * 2.0 + node.phaseX) * 0.15;
        const radius = node.radius * projScale * pulse;

        return { x: px, y: py, z: z2, radius };
      });

      // 2. Draw Connection Lines
      connections.forEach((conn) => {
        const nodeA = projected[conn.i];
        const nodeB = projected[conn.j];

        // Draw line if on screen
        if (
          nodeA.x >= 0 && nodeA.x <= width &&
          nodeA.y >= 0 && nodeA.y <= height &&
          nodeB.x >= 0 && nodeB.x <= width &&
          nodeB.y >= 0 && nodeB.y <= height
        ) {
          // Opacity based on depth (closer = more opaque)
          const avgZ = (nodeA.z + nodeB.z) / 2;
          const depthOpacity = Math.max(0.02, Math.min(0.35, 0.22 - avgZ * 0.06));

          ctx.beginPath();
          ctx.moveTo(nodeA.x, nodeA.y);
          ctx.lineTo(nodeB.x, nodeB.y);
          ctx.strokeStyle = `rgba(196, 30, 58, ${depthOpacity.toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      });

      // 3. Draw Nodes (circles)
      // Sort by depth (painters algorithm) so back nodes draw behind front nodes
      const sortedIndices = Array.from({ length: nodeCount }, (_, i) => i)
        .sort((a, b) => projected[b].z - projected[a].z);

      sortedIndices.forEach((idx) => {
        const node = projected[idx];
        if (node.x >= 0 && node.x <= width && node.y >= 0 && node.y <= height) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, Math.max(1, node.radius), 0, Math.PI * 2);
          ctx.fillStyle = "#c41e3a";
          ctx.fill();
        }
      });

      requestRef.current = requestAnimationFrame(render);
    };

    render();

    // Cleanup
    return () => {
      window.removeEventListener("resize", resize);
      if (container) {
        container.removeEventListener("mousemove", handleMouseMove);
        container.removeEventListener("mouseleave", handleMouseLeave);
      }
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        width: "100%",
        height: "320px",
        position: "relative",
        borderRadius: "4px",
        overflow: "hidden",
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          display: "block",
          position: "absolute",
          top: 0,
          left: 0,
        }}
      />
    </div>
  );
}
