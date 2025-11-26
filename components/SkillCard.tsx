import React, { useState, useRef, useEffect } from 'react';
import { Play, RotateCcw, CheckCircle, Share2, Download, Bot, ChevronRight } from 'lucide-react';
import { SkillCardData, Rarity } from '../types';
import { generateSpeech, playAudio } from '../services/geminiService';

interface SkillCardProps {
  data: SkillCardData;
  onPractice: () => void;
}

const rarityConfig = {
  [Rarity.COMMON]: {
    color: 'text-gray-300',
    border: 'border-gray-400',
    bg: 'from-gray-900 via-gray-800 to-black',
    glow: 'shadow-gray-500/20',
    accent: 'bg-gray-400',
  },
  [Rarity.RARE]: {
    color: 'text-cyan-300',
    border: 'border-cyan-400',
    bg: 'from-cyan-950 via-slate-900 to-black',
    glow: 'shadow-cyan-500/40',
    accent: 'bg-cyan-400',
  },
  [Rarity.EPIC]: {
    color: 'text-purple-300',
    border: 'border-purple-500',
    bg: 'from-purple-950 via-slate-900 to-black',
    glow: 'shadow-purple-500/50',
    accent: 'bg-purple-500',
  },
  [Rarity.LEGENDARY]: {
    color: 'text-yellow-200',
    border: 'border-yellow-400',
    bg: 'from-yellow-900/40 via-amber-950/40 to-black',
    glow: 'shadow-yellow-500/60',
    accent: 'bg-yellow-400',
  },
};

const SkillCard: React.FC<SkillCardProps> = ({ data, onPractice }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  
  const cardRef = useRef<HTMLDivElement>(null);
  const config = rarityConfig[data.rarity];
  const audioBufferRef = useRef<AudioBuffer | null>(null);

  const handlePlayAudio = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent tilt reset flicker if we were tracking that
    if (isPlaying) return;

    try {
      if (!audioBufferRef.current) {
        setLoadingAudio(true);
        const buffer = await generateSpeech(data.exampleSentence);
        setLoadingAudio(false);
        if (buffer) {
          audioBufferRef.current = buffer;
          await playBuffer(buffer);
        }
      } else {
        await playBuffer(audioBufferRef.current);
      }
    } catch (e) {
      console.error(e);
      setLoadingAudio(false);
      setIsPlaying(false);
    }
  };

  const playBuffer = async (buffer: AudioBuffer) => {
    setIsPlaying(true);
    await playAudio(buffer);
    setIsPlaying(false);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // Calculate tilt (max 15deg)
    const xPct = x / rect.width;
    const yPct = y / rect.height;
    
    const tiltX = (0.5 - yPct) * 20; // RotateX based on Y position
    const tiltY = (xPct - 0.5) * 20; // RotateY based on X position
    
    setTilt({ x: tiltX, y: tiltY });
  };

  const handleMouseLeave = () => {
    setTilt({ x: 0, y: 0 });
  };

  return (
    <div className="perspective-1000 w-full max-w-sm mx-auto">
      <div 
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={`
          relative w-full rounded-2xl transition-transform duration-100 ease-out
          animate-card-appear
        `}
        style={{
          transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Holographic Sheen Overlay */}
        <div 
          className="absolute inset-0 rounded-2xl z-20 pointer-events-none opacity-40 mix-blend-overlay"
          style={{
            background: `linear-gradient(115deg, transparent 0%, rgba(255,255,255,0.4) ${50 + tilt.y * 2}%, transparent 100%)`
          }}
        ></div>

        {/* Card Content */}
        <div className={`
          relative z-10 p-1 rounded-2xl h-full
          bg-gradient-to-br ${config.bg}
          border-2 ${config.border}
          shadow-[0_0_30px_-5px_rgba(0,0,0,0.5)]
          ${config.glow}
        `}>
          {/* Inner Frame */}
          <div className="bg-black/40 backdrop-blur-md rounded-xl p-5 h-full flex flex-col gap-4 border border-white/5 relative overflow-hidden">
             
             {/* Tech Background Grid */}
             <div className="absolute inset-0 opacity-10" 
                  style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '10px 10px' }}>
             </div>

             {/* Rarity & Header */}
             <div className="flex justify-between items-center relative z-10">
               <div className="flex flex-col">
                 <span className={`text-[10px] font-mono uppercase tracking-[0.2em] ${config.color} opacity-70`}>
                   Class: {data.category}
                 </span>
                 <div className="flex items-center gap-2">
                   <div className={`w-2 h-2 rounded-full ${config.accent} animate-pulse`}></div>
                   <span className={`font-display font-bold text-lg tracking-wider ${config.color}`}>
                     {data.rarity}
                   </span>
                 </div>
               </div>
               <div className={`
                 px-3 py-1 rounded border ${config.border} bg-white/5 
                 text-xs font-mono text-white/80
               `}>
                 ID: {data.id.slice(-4)}
               </div>
             </div>

             {/* Main Title */}
             <div className="mt-2 text-center relative z-10">
               <h2 className="text-2xl md:text-3xl font-display font-bold text-white mb-2 leading-none drop-shadow-lg">
                 {data.title}
               </h2>
               <div className={`h-0.5 w-16 mx-auto ${config.accent} shadow-[0_0_10px_currentColor]`}></div>
             </div>

             {/* Description */}
             <p className="text-sm text-gray-300 text-center font-light leading-relaxed relative z-10">
               {data.description}
             </p>

             {/* Example Box */}
             <div className="mt-2 relative group cursor-pointer" onClick={handlePlayAudio}>
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 pointer-events-none"></div>
                <div className={`
                  bg-black/60 border border-white/10 rounded-lg p-4 
                  hover:border-${config.accent.split('-')[1]}/50 transition-colors
                `}>
                  <p className="text-lg text-white font-serif italic text-center pr-6">
                    "{data.exampleSentence}"
                  </p>
                  <div className={`
                    absolute top-3 right-3 p-1.5 rounded-full 
                    ${isPlaying ? 'text-green-400 bg-green-900/30' : 'text-white/50 bg-white/5'}
                  `}>
                     {loadingAudio ? (
                       <div className="w-3 h-3 border border-white/50 border-t-transparent rounded-full animate-spin"></div>
                     ) : (
                       <Play size={12} fill="currentColor" />
                     )}
                  </div>
                </div>
             </div>

             {/* START ROLEPLAY BUTTON - INSIDE CARD */}
             <button 
                onClick={(e) => {
                  e.stopPropagation();
                  onPractice();
                }}
                className={`
                  relative w-full py-4 mt-2 group/btn overflow-hidden rounded-lg
                  bg-white text-black font-display font-bold tracking-widest uppercase text-sm
                  transition-all duration-300 transform hover:scale-[1.02] hover:shadow-[0_0_20px_rgba(255,255,255,0.4)]
                  flex items-center justify-center gap-2 z-20
                `}
             >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/80 to-transparent -translate-x-full group-hover/btn:animate-shine" />
                <Bot size={16} />
                <span>START SIMULATION</span>
                <ChevronRight size={14} className="group-hover/btn:translate-x-1 transition-transform" />
             </button>

             {/* Footer Tip */}
             <div className="mt-auto pt-4 border-t border-white/10 flex gap-3 items-start relative z-10">
                <CheckCircle size={16} className={`${config.color} mt-0.5 shrink-0`} />
                <p className="text-xs text-gray-400 font-mono leading-tight text-left">
                  <span className={`${config.color} font-bold`}>TIP:</span> {data.practicalTip}
                </p>
             </div>
          </div>
        </div>
      </div>

      <style>{`
        .perspective-1000 { perspective: 1000px; }
        .animate-card-appear { animation: cardAppear 0.8s cubic-bezier(0.2, 0.8, 0.2, 1) forwards; }
        
        @keyframes cardAppear {
          from { opacity: 0; transform: translateY(100px) rotateX(20deg); }
          to { opacity: 1; transform: translateY(0) rotateX(0); }
        }
        
        @keyframes shine {
          from { transform: translateX(-100%); }
          to { transform: translateX(100%); }
        }
        .group-hover\\/btn\\:animate-shine {
            animation: shine 0.7s ease-in-out;
        }
      `}</style>
    </div>
  );
};

export default SkillCard;