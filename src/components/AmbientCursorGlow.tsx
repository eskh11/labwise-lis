'use client';

import React, { useEffect, useRef } from 'react';

/**
 * AmbientCursorGlow
 * Renders an Apple-style interactive spotlight that smoothly follows the cursor,
 * illuminating the frosted glass cards and borders beneath it, directly ported
 * from the Apple design prototype (apple_style_prototype.html).
 */
export default function AmbientCursorGlow() {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let animationFrameId: number;
    let targetX = -500;
    let targetY = -500;
    let currentX = -500;
    let currentY = -500;

    const handleMouseMove = (e: MouseEvent) => {
      targetX = e.clientX - 210;
      targetY = e.clientY - 210;
      if (glowRef.current) {
        glowRef.current.style.opacity = '1';
      }
    };

    const handleMouseLeave = () => {
      if (glowRef.current) {
        glowRef.current.style.opacity = '0';
      }
    };

    // Smooth spring interpolation for fluid Apple-like movement
    const animate = () => {
      currentX += (targetX - currentX) * 0.15;
      currentY += (targetY - currentY) * 0.15;

      if (glowRef.current) {
        glowRef.current.style.transform = `translate3d(${currentX.toFixed(1)}px, ${currentY.toFixed(1)}px, 0)`;
      }

      animationFrameId = requestAnimationFrame(animate);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    animationFrameId = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div
      ref={glowRef}
      className="fixed top-0 left-0 pointer-events-none z-0 w-[420px] h-[420px] rounded-full opacity-60 transition-opacity duration-500 ease-out"
      style={{
        background:
          'radial-gradient(circle, rgba(10, 132, 255, 0.16) 0%, rgba(191, 90, 242, 0.08) 40%, transparent 70%)',
        filter: 'blur(60px)',
        transform: 'translate3d(-500px, -500px, 0)',
        willChange: 'transform',
      }}
      aria-hidden="true"
    />
  );
}
