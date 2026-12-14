import React, { useEffect, useRef } from 'react';
import { useApp } from '../contexts/AppContext';
import { SeasonalTheme, useSeason } from '../contexts/SeasonContext';

const SEASON_GRADIENTS: Record<SeasonalTheme, { light: string; dark: string }> = {
  regular: {
    light: 'radial-gradient(circle at 20% 15%, rgba(212,175,55,0.12), transparent 55%)',
    dark: 'radial-gradient(circle at 20% 15%, rgba(212,175,55,0.10), transparent 55%)',
  },
  christmas: {
    light:
      'radial-gradient(circle at 50% 0%, rgba(212,175,55,0.22), transparent 60%), radial-gradient(circle at 85% 85%, rgba(92,22,46,0.16), transparent 55%)',
    dark:
      'radial-gradient(circle at 50% 0%, rgba(212,175,55,0.18), transparent 60%), radial-gradient(circle at 15% 85%, rgba(92,22,46,0.35), transparent 55%)',
  },
  holy_week: {
    light:
      'radial-gradient(circle at 50% 15%, rgba(92,22,46,0.22), transparent 65%), linear-gradient(180deg, rgba(60,15,35,0.12), rgba(30,10,20,0.2))',
    dark:
      'radial-gradient(circle at 50% 15%, rgba(120,25,60,0.32), transparent 65%), linear-gradient(180deg, rgba(20,5,14,0.5), rgba(10,3,8,0.65))',
  },
  easter: {
    light:
      'radial-gradient(circle at 50% 10%, rgba(250,224,132,0.38), transparent 62%), radial-gradient(circle at 80% 80%, rgba(212,175,55,0.18), transparent 55%)',
    dark:
      'radial-gradient(circle at 50% 10%, rgba(242,213,111,0.22), transparent 60%), radial-gradient(circle at 20% 85%, rgba(92,22,46,0.28), transparent 55%)',
  },
  custom: {
    light: 'none',
    dark: 'none',
  },
};

export const SeasonalAtmosphere: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { theme } = useApp();
  const { settings, effectsEnabled, eyeComfort } = useSeason();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const showSnow = settings.activeSeason === 'christmas' && effectsEnabled && !eyeComfort;

  useEffect(() => {
    if (!showSnow) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const flakes = Array.from({ length: 42 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 1.5 + Math.random() * 2.8,
      vy: 0.45 + Math.random() * 0.9,
      vx: (Math.random() - 0.5) * 0.35,
      alpha: 0.35 + Math.random() * 0.45,
    }));

    const tick = () => {
      if (document.hidden) {
        animId = window.requestAnimationFrame(tick);
        return;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const f of flakes) {
        f.y += f.vy;
        f.x += f.vx;
        if (f.y > canvas.height + 6) {
          f.y = -6;
          f.x = Math.random() * canvas.width;
        }
        if (f.x > canvas.width + 6) f.x = -6;
        if (f.x < -6) f.x = canvas.width + 6;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle =
          theme === 'dark' ? `rgba(255, 250, 235, ${f.alpha})` : `rgba(255, 255, 255, ${f.alpha + 0.15})`;
        ctx.fill();
      }
      animId = window.requestAnimationFrame(tick);
    };

    animId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [showSnow, theme]);

  const bgGradient =
    theme === 'dark'
      ? SEASON_GRADIENTS[settings.activeSeason].dark
      : SEASON_GRADIENTS[settings.activeSeason].light;

  return (
    <div
      className={`min-h-screen flex flex-col relative ${
        eyeComfort ? 'sepia-[0.18] contrast-[0.96]' : ''
      }`}
    >
      {/* Custom Uploaded Background Image */}
      {settings.customBgUrl && (
        <div
          aria-hidden="true"
          className="fixed inset-0 -z-20 bg-cover bg-center bg-no-repeat pointer-events-none"
          style={{ backgroundImage: `url(${settings.customBgUrl})` }}
        />
      )}

      {/* Contrast Vignette Overlay */}
      {settings.customBgUrl && (
        <div
          aria-hidden="true"
          className="fixed inset-0 -z-10 pointer-events-none transition-opacity duration-300"
          style={{
            backgroundColor: theme === 'dark' ? '#130b0e' : '#FAF6F0',
            opacity: settings.overlayOpacity,
          }}
        />
      )}

      {/* Seasonal Atmospheric Gradient */}
      {!eyeComfort && bgGradient !== 'none' && (
        <div
          aria-hidden="true"
          className="fixed inset-0 -z-10 pointer-events-none"
          style={{ backgroundImage: bgGradient }}
        />
      )}

      {/* Lightweight Christmas Snowfall Canvas */}
      {showSnow && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="fixed inset-0 z-30 pointer-events-none"
        />
      )}

      {children}
    </div>
  );
};
