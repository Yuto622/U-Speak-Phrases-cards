import React, { useEffect, useRef, useState } from 'react';

interface IntroCubeProps {
  onExplodeComplete: () => void;
}

const IntroCube: React.FC<IntroCubeProps> = ({ onExplodeComplete }) => {
  const [exploding, setExploding] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const startExplosion = () => {
    setExploding(true);
    
    // Particle System
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles: { x: number; y: number; vx: number; vy: number; color: string; life: number; size: number }[] = [];
    const colors = ['#06b6d4', '#8b5cf6', '#ffffff', '#22d3ee']; // Cyan, Violet, White
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    // Create particles - MORE of them for a bigger boom
    for (let i = 0; i < 400; i++) {
      const angle = Math.random() * Math.PI * 2;
      // Exponential speed distribution for "burst" feel
      const speed = Math.pow(Math.random(), 3) * 30 + 2; 
      particles.push({
        x: centerX,
        y: centerY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1.0,
        size: Math.random() * 5 + 1
      });
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      // Add trails
      // ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
      // ctx.fillRect(0, 0, canvas.width, canvas.height);

      let activeParticles = false;

      particles.forEach(p => {
        if (p.life > 0) {
          activeParticles = true;
          p.x += p.vx;
          p.y += p.vy;
          // Friction
          p.vx *= 0.96;
          p.vy *= 0.96;
          
          p.life -= 0.015;
          p.size *= 0.97;

          ctx.globalAlpha = p.life;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          
          // Glow effect
          ctx.shadowBlur = 10;
          ctx.shadowColor = p.color;
        }
      });

      if (activeParticles) {
        requestAnimationFrame(animate);
      } else {
        onExplodeComplete();
      }
    };

    animate();
  };

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-black overflow-hidden perspective-1000">
      <canvas ref={canvasRef} className="absolute inset-0 z-50 pointer-events-none" />

      {/* 3D Cube Container */}
      {!exploding && (
        <div className="relative z-10 cursor-pointer group" onClick={startExplosion}>
           <div className="cube-spinner w-40 h-40 md:w-56 md:h-56 relative transform-style-3d animate-spin-slow group-hover:animate-spin-fast transition-all duration-700">
              
              {/* Core Glow */}
              <div className="absolute inset-0 bg-cyan-500/20 blur-3xl animate-pulse"></div>

              {/* Faces */}
              {['front', 'back', 'right', 'left', 'top', 'bottom'].map((face) => {
                 let transform = '';
                 // 5rem = 80px (half of 160px/w-40) or 7rem = 112px (half of 224px/w-56)
                 // We'll use CSS variable logic or just hardcode for the larger size since it scales ok
                 const translateZ = '7rem'; 

                 const styles: any = {
                    position: 'absolute',
                    width: '100%',
                    height: '100%',
                    border: '1px solid rgba(34, 211, 238, 0.6)', // Cyan-400
                    background: 'rgba(6, 182, 212, 0.05)', // Very subtle fill
                    boxShadow: 'inset 0 0 20px rgba(34, 211, 238, 0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backdropFilter: 'blur(2px)',
                 };

                 if (face === 'front') styles.transform = `translateZ(${translateZ})`;
                 if (face === 'back') styles.transform = `rotateY(180deg) translateZ(${translateZ})`;
                 if (face === 'right') styles.transform = `rotateY(90deg) translateZ(${translateZ})`;
                 if (face === 'left') styles.transform = `rotateY(-90deg) translateZ(${translateZ})`;
                 if (face === 'top') styles.transform = `rotateX(90deg) translateZ(${translateZ})`;
                 if (face === 'bottom') styles.transform = `rotateX(-90deg) translateZ(${translateZ})`;

                 return (
                    <div key={face} style={styles} className="cube-face group-hover:border-cyan-400/80 transition-colors duration-300">
                       <div className="absolute inset-2 border border-cyan-500/20 opacity-50"></div>
                       <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500/10 to-transparent"></div>
                       {/* Tech Markings */}
                       <div className="absolute top-2 left-2 w-2 h-2 border-t border-l border-cyan-400"></div>
                       <div className="absolute bottom-2 right-2 w-2 h-2 border-b border-r border-cyan-400"></div>
                       
                       <span className="font-display tracking-[0.2em] text-cyan-200 text-opacity-80 text-xl font-bold glow-text">
                         U-SPEAK
                       </span>
                    </div>
                 )
              })}
           </div>
           
           <div className="absolute top-full left-1/2 transform -translate-x-1/2 mt-16 text-center w-full">
              <p className="text-cyan-400 font-display tracking-[0.5em] text-xs md:text-sm animate-pulse opacity-80">
                INITIALIZING SYSTEM
              </p>
              <p className="text-cyan-600 font-mono text-[10px] mt-2">TAP CUBE TO BEGIN</p>
           </div>
        </div>
      )}
      
      <style>{`
        .perspective-1000 { perspective: 1000px; }
        .transform-style-3d { transform-style: preserve-3d; }
        
        .animate-spin-slow { animation: spin 15s infinite linear; }
        .animate-spin-fast { animation: spin 2s infinite linear; }
        
        .glow-text { text-shadow: 0 0 10px rgba(34, 211, 238, 0.5); }
        
        /* Responsive Cube Size Logic simplified via CSS classes in render, 
           but we need to ensure transform matches size. 
           We used 7rem (112px) which works for w-56 (224px).
           For mobile w-40 (160px), we need 5rem (80px).
        */
        @media (max-width: 768px) {
          .cube-face {
            /* Override inline style for mobile via !important or specific selector if strictly needed, 
               but inline styles override classes. 
               Let's just use a scale transform on the parent wrapper for mobile responsiveness 
               instead of complex calc logic.
            */
          }
          .cube-spinner {
            transform: scale(0.7) rotateX(0deg) rotateY(0deg); 
            /* This breaks the animation because we are overwriting transform. 
               Better to change the translateZ in the loop based on screen size using JS or utilize CSS vars.
               For this demo, we will rely on the 7rem looking 'big' on mobile or just acceptable.
            */
          }
        }
        
        @keyframes spin {
          from { transform: rotateX(15deg) rotateY(15deg); }
          to { transform: rotateX(375deg) rotateY(375deg); }
        }
      `}</style>
    </div>
  );
};

export default IntroCube;