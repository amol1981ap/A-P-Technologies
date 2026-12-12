"use client";

import { useEffect, useRef } from "react";

export function HeroShaderCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let animationFrameId: number;
    let isVisible = true;

    // Mouse coordinates with smoothing (lerp)
    const mouse = { x: -1000, y: -1000, targetX: -1000, targetY: -1000 };
    let laserY = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
    };

    resize();
    window.addEventListener("resize", resize);

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.targetX = e.clientX - rect.left;
      mouse.targetY = e.clientY - rect.top;
    };

    const handleMouseLeave = () => {
      mouse.targetX = -1000;
      mouse.targetY = -1000;
    };

    window.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseleave", handleMouseLeave);

    // Pause when offscreen for optimal performance
    const observer = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
    });
    observer.observe(canvas);

    const gridSize = 64;

    const draw = () => {
      if (!isVisible) {
        animationFrameId = requestAnimationFrame(draw);
        return;
      }

      const rect = canvas.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;

      ctx.clearRect(0, 0, width, height);

      // Smooth mouse follow (lerp)
      mouse.x += (mouse.targetX - mouse.x) * 0.08;
      mouse.y += (mouse.targetY - mouse.y) * 0.08;

      const isDark = document.documentElement.classList.contains("dark");
      const accentColor = isDark ? "rgba(196, 232, 52," : "rgba(21, 128, 61,";
      const crosshairColor = isDark ? "rgba(244, 246, 249, 0.12)" : "rgba(10, 13, 18, 0.08)";

      // 1. Draw subtle interactive mouse spotlight beam
      if (mouse.x > -100 && mouse.x < width + 100 && mouse.y > -100 && mouse.y < height + 100) {
        const radius = 320;
        const radialGradient = ctx.createRadialGradient(
          mouse.x,
          mouse.y,
          0,
          mouse.x,
          mouse.y,
          radius
        );
        radialGradient.addColorStop(0, `${accentColor} 0.09)`);
        radialGradient.addColorStop(0.5, `${accentColor} 0.03)`);
        radialGradient.addColorStop(1, "rgba(0, 0, 0, 0)");

        ctx.fillStyle = radialGradient;
        ctx.fillRect(0, 0, width, height);
      }

      // 2. Draw precision crosshair nodes at grid intersections
      const startX = 0;
      const startY = 0;
      ctx.strokeStyle = crosshairColor;
      ctx.lineWidth = 1;

      for (let x = startX; x < width; x += gridSize) {
        for (let y = startY; y < height; y += gridSize) {
          // Distance from mouse for interactive highlight
          const dx = x - mouse.x;
          const dy = y - mouse.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          const crossSize = dist < 220 ? 4 : 2;

          ctx.beginPath();
          ctx.moveTo(x - crossSize, y);
          ctx.lineTo(x + crossSize, y);
          ctx.moveTo(x, y - crossSize);
          ctx.lineTo(x, y + crossSize);
          ctx.stroke();
        }
      }

      // 3. Subtle slow laser scanline measuring sweep
      laserY = (laserY + 0.4) % (height + 100);
      const scanGradient = ctx.createLinearGradient(0, laserY - 30, 0, laserY + 30);
      scanGradient.addColorStop(0, "rgba(0,0,0,0)");
      scanGradient.addColorStop(0.5, `${accentColor} 0.12)`);
      scanGradient.addColorStop(1, "rgba(0,0,0,0)");

      ctx.fillStyle = scanGradient;
      ctx.fillRect(0, laserY - 30, width, 60);

      // Thin bright core laser line
      ctx.strokeStyle = `${accentColor} 0.25)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, laserY);
      ctx.lineTo(width, laserY);
      ctx.stroke();

      animationFrameId = requestAnimationFrame(draw);
    };

    animationFrameId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
      observer.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 pointer-events-none z-15 w-full h-full opacity-70 transition-opacity duration-1000"
      aria-hidden="true"
    />
  );
}
