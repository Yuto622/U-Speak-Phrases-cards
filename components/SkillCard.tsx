import React, { useState } from 'react';
import { Play, RotateCcw, CheckCircle } from 'lucide-react';
import { SkillCardData, Rarity } from '../types';
import { generateSpeech, playAudio } from '../services/geminiService';

interface SkillCardProps {
  data: SkillCardData;
  onPractice: () => void;
}

const rarityColors = {
  [Rarity.COMMON]: 'border-gray-400 shadow-gray-400/20 bg-gray-500/10 text-gray-200',
  [Rarity.RARE]: 'border-blue-400 shadow-blue-400/30 bg-blue-500/10 text-blue-200',
  [Rarity.EPIC]: 'border-purple-500 shadow-purple-500/40 bg-purple-600/10 text-purple-200',
  [Rarity.LEGENDARY]: 'border-yellow-400 shadow-yellow-400/50 bg-yellow-500/10 text-yellow-200',
};

const SkillCard: React.FC<SkillCardProps> = ({ data, onPractice }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [loadingAudio, setLoadingAudio] = useState(false);

  const colorClass = rarityColors[data.rarity];

  const handlePlayAudio = async () => {
    if (isPlaying) return;

    try {
      if (!audioBuffer) {
        setLoadingAudio(true);
        const buffer = await generateSpeech(data.exampleSentence);
        setLoadingAudio(false);
        if (buffer) {
          setAudioBuffer(buffer);
          await playBuffer(buffer);
        }
      } else {
        await playBuffer(audioBuffer);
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

  return (
    <div className={`
      relative w-full max-w-md mx-auto p-1 rounded-2xl 
      bg-gradient-to-br from-white/10 to-white/5 
      backdrop-blur-xl border border-white/10
      transition-all duration-700 animate-slide-up
    `}>
      {/* Rarity Glow Border */}
      <div className={`absolute inset-0 rounded-2xl border-2 opacity-50 ${colorClass.split(' ')[0]} blur-sm pointer-events-none`}></div>
      
      <div className={`
        relative z-10 p-6 rounded-xl h-full flex flex-col gap-4
        ${colorClass.split(' ')[2]} 
        border ${colorClass.split(' ')[0]}
      `}>
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <span className={`text-xs font-display uppercase tracking-wider px-2 py-1 rounded border ${colorClass.split(' ')[0]} ${colorClass.split(' ')[3]}`}>
              {data.rarity}
            </span>
            <span className="ml-2 text-xs text-white/50 font-mono uppercase tracking-widest">{data.category}</span>
          </div>
          <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
             {/* Icon placeholder based on category could go here */}
             <div className="w-4 h-4 bg-current rounded-full opacity-50"></div>
          </div>
        </div>

        {/* Title & Desc */}
        <div className="mt-2">
          <h2 className="text-3xl font-display font-bold text-white mb-2 leading-tight">{data.title}</h2>
          <p className="text-sm text-white/80 leading-relaxed font-light">{data.description}</p>
        </div>

        {/* Divider */}
        <div className="h-px w-full bg-gradient-to-r from-transparent via-white/20 to-transparent my-2"></div>

        {/* Interactive Example */}
        <div className="bg-black/30 rounded-lg p-4 border border-white/5 relative group">
          <p className="text-lg font-medium text-white italic pr-8">"{data.exampleSentence}"</p>
          <button 
            onClick={handlePlayAudio}
            disabled={loadingAudio || isPlaying}
            className={`
              absolute right-2 top-2 p-2 rounded-full 
              bg-white/10 hover:bg-white/20 transition-colors
              ${isPlaying ? 'text-green-400' : 'text-white'}
            `}
          >
            {loadingAudio ? (
              <div className="w-4 h-4 border-2 border-white/50 border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <Play size={16} fill={isPlaying ? "currentColor" : "none"} />
            )}
          </button>
        </div>

        {/* Tip */}
        <div className="flex items-start gap-2 mt-2 bg-blue-900/20 p-3 rounded border border-blue-500/20">
          <CheckCircle size={16} className="text-blue-400 mt-1 shrink-0" />
          <p className="text-xs text-blue-100">{data.practicalTip}</p>
        </div>

        {/* Action */}
        <button 
          onClick={onPractice}
          className="mt-4 w-full py-3 rounded-lg bg-white text-black font-bold font-display hover:bg-cyan-400 transition-colors flex items-center justify-center gap-2"
        >
          <RotateCcw size={18} />
          PRACTICE NOW
        </button>
      </div>

      <style>{`
        .animate-slide-up {
          animation: slideUp 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
          opacity: 0;
          transform: translateY(50px);
        }
        @keyframes slideUp {
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default SkillCard;
