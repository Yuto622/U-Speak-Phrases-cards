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
    const colors = ['#00ffff', '#ff00ff', '#ffffff', '#0099ff'];
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    // Create particles
    for (let i = 0; i < 300; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 15 + 5;
      particles.push({
        x: centerX,
        y: centerY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1.0,
        size: Math.random() * 4 + 1
      });
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let activeParticles = false;

      particles.forEach(p => {
        if (p.life > 0) {
          activeParticles = true;
          p.x += p.vx;
          p.y += p.vy;
          p.life -= 0.02;
          p.size *= 0.95;

          ctx.globalAlpha = p.life;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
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
      {/* Background Grid */}
      <div className="absolute inset-0 z-0 opacity-20 pointer-events-none" 
           style={{ 
             backgroundImage: 'linear-gradient(rgba(0, 255, 255, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 255, 255, 0.1) 1px, transparent 1px)', 
             backgroundSize: '40px 40px' 
           }}>
      </div>

      <canvas ref={canvasRef} className="absolute inset-0 z-50 pointer-events-none" />

      {/* 3D Cube Container */}
      {!exploding && (
        <div className="relative z-10 cursor-pointer group" onClick={startExplosion}>
           <div className="cube-spinner w-32 h-32 md:w-48 md:h-48 relative transform-style-3d animate-spin-slow group-hover:animate-spin-fast transition-all duration-500">
              {/* Faces */}
              {['front', 'back', 'right', 'left', 'top', 'bottom'].map((face, index) => {
                 let transform = '';
                 const size = '8rem'; // Base size tailwind w-32
                 const translate = '4rem'; // Half size

                 // Inline styles for faces because Tailwind doesn't support dynamic complex transforms easily
                 const styles: any = {
                    position: 'absolute',
                    width: '100%',
                    height: '100%',
                    border: '2px solid rgba(0, 255, 255, 0.5)',
                    background: 'rgba(0, 255, 255, 0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.5rem',
                    fontWeight: 'bold',
                    color: 'rgba(255, 255, 255, 0.8)',
                    boxShadow: '0 0 20px rgba(0, 255, 255, 0.2)',
                    backdropFilter: 'blur(4px)',
                 };

                 if (face === 'front') styles.transform = 'translateZ(64px)'; // 4rem = 64px for w-32
                 if (face === 'back') styles.transform = 'rotateY(180deg) translateZ(64px)';
                 if (face === 'right') styles.transform = 'rotateY(90deg) translateZ(64px)';
                 if (face === 'left') styles.transform = 'rotateY(-90deg) translateZ(64px)';
                 if (face === 'top') styles.transform = 'rotateX(90deg) translateZ(64px)';
                 if (face === 'bottom') styles.transform = 'rotateX(-90deg) translateZ(64px)';

                 // Media query adjustment handling is hard with inline styles, 
                 // so we will rely on css classes for size and use a scaling wrapper if needed.
                 // Actually, let's use a cleaner CSS approach injected in JSX for this specific component
                 
                 return (
                    <div key={face} style={styles} className="cube-face">
                       <span className="font-display tracking-widest text-cyan-400">U-SPEAK</span>
                    </div>
                 )
              })}
           </div>
           
           <div className="absolute top-full left-1/2 transform -translate-x-1/2 mt-12 text-center">
              <p className="text-cyan-400 font-display tracking-[0.3em] text-sm animate-pulse">TAP CUBE TO INITIALIZE</p>
           </div>
        </div>
      )}
      
      <style>{`
        .perspective-1000 { perspective: 1000px; }
        .transform-style-3d { transform-style: preserve-3d; }
        .animate-spin-slow { animation: spin 10s infinite linear; }
        .animate-spin-fast { animation: spin 1s infinite linear; }
        
        @keyframes spin {
          from { transform: rotateX(0deg) rotateY(0deg); }
          to { transform: rotateX(360deg) rotateY(360deg); }
        }
        
        @media (min-width: 768px) {
           .cube-face {
              transform-origin: center;
           }
           /* Adjust translateZ for larger screens if we wanted perfectly responsive 3D, 
              but for this demo, scaling the parent is easier. */
        }
      `}</style>
    </div>
  );
};

export default IntroCube;
