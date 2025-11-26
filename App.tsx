import React, { useState, useEffect } from 'react';
import { Mic, Sparkles, RotateCw, Volume2 } from 'lucide-react';
import IntroCube from './components/IntroCube';
import SkillCard from './components/SkillCard';
import { AppState, SkillCardData } from './types';
import { generateSkillCard, generateSpeech, playAudio } from './services/geminiService';

// Define SpeechRecognition interface since it's not in standard lib.dom.d.ts yet
interface SpeechRecognition {
  continuous: boolean;
  lang: string;
  interimResults: boolean;
  onresult: (event: any) => void;
  onerror: (event: any) => void;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>('INTRO');
  const [skillCard, setSkillCard] = useState<SkillCardData | null>(null);
  const [isLegendaryReady, setIsLegendaryReady] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [recognition, setRecognition] = useState<SpeechRecognition | null>(null);
  const [particles, setParticles] = useState<Array<{id: number, style: React.CSSProperties}>>([]);
  
  // Practice Mode State
  const [isPracticePlaying, setIsPracticePlaying] = useState(false);
  const [isPracticeLoading, setIsPracticeLoading] = useState(false);

  // Mock checking daily mission
  useEffect(() => {
    // In a real app, check localStorage for last legendary date
    setIsLegendaryReady(true);
    
    // Setup Speech Recognition
    if ('webkitSpeechRecognition' in window) {
      const speechConfig = new (window as any).webkitSpeechRecognition();
      speechConfig.continuous = false;
      speechConfig.lang = 'en-US';
      speechConfig.interimResults = false;
      
      speechConfig.onresult = (event: any) => {
        const text = event.results[0][0].transcript;
        setTranscript(text);
        handleProcessing(text);
      };

      speechConfig.onerror = (event: any) => {
        console.error("Speech recognition error", event.error);
        // Fallback or retry logic
        handleProcessing("Hello, I want to learn communication."); // Fallback input
      };
      
      setRecognition(speechConfig);
    }
  }, []);

  const startListening = () => {
    if (appState !== 'HOME' && appState !== 'PRACTICE') return;
    
    if (appState === 'PRACTICE') {
      // Logic for practice verification could go here
      // For now, we just simulate a "Good job!" or listen
      // Let's just listen and maybe do nothing special for this demo, or re-trigger gacha?
      // The prompt implies "practice" -> maybe just recording yourself.
    } else {
       setAppState('LISTENING');
    }

    if (recognition) {
      try {
        recognition.start();
      } catch(e) {
        // Already started or error, force processing mock
        if (appState === 'HOME') handleProcessing("I want to improve my skills.");
      }
    } else {
        // No mic support fallback
        if (appState === 'HOME') setTimeout(() => handleProcessing("I want to become a better speaker."), 1500);
    }
  };

  const handleProcessing = async (text: string) => {
    if (appState === 'PRACTICE') return; // Don't generate new card in practice mode from speech

    setAppState('GENERATING');
    
    // Generate particles
    const newParticles = Array.from({ length: 20 }).map((_, i) => ({
      id: i,
      style: {
        left: `${50 + (Math.random() - 0.5) * 50}%`,
        top: `${50 + (Math.random() - 0.5) * 50}%`,
        animationDelay: `${Math.random() * 0.5}s`,
        backgroundColor: isLegendaryReady ? '#fbbf24' : '#22d3ee',
      }
    }));
    setParticles(newParticles);

    try {
      const card = await generateSkillCard(text, isLegendaryReady);
      setSkillCard(card);
      // Consume legendary
      if (isLegendaryReady) setIsLegendaryReady(false);
      setAppState('REWARD');
    } catch (error) {
      console.error(error);
      setAppState('HOME'); // Reset on error
    }
  };

  const resetGacha = () => {
    setAppState('HOME');
    setSkillCard(null);
    setTranscript('');
    setParticles([]);
  };

  const handlePlayPracticeAudio = async () => {
    if (isPracticePlaying || isPracticeLoading || !skillCard) return;
    
    setIsPracticeLoading(true);
    try {
      const buffer = await generateSpeech(skillCard.exampleSentence);
      if (buffer) {
        setIsPracticeLoading(false);
        setIsPracticePlaying(true);
        await playAudio(buffer);
        setIsPracticePlaying(false);
      } else {
        setIsPracticeLoading(false);
      }
    } catch (e) {
      console.error(e);
      setIsPracticeLoading(false);
      setIsPracticePlaying(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white relative overflow-hidden font-sans selection:bg-cyan-500/30">
      
      {/* Dynamic Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-900 to-black pointer-events-none -z-10"></div>
      <div className="absolute top-0 left-0 w-full h-full opacity-30 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900 via-slate-900 to-black -z-10"></div>

      {appState === 'INTRO' && (
        <IntroCube onExplodeComplete={() => setAppState('HOME')} />
      )}

      {appState !== 'INTRO' && (
        <main className="relative z-10 w-full max-w-lg mx-auto min-h-screen flex flex-col items-center justify-center p-6">
          
          {/* Header UI */}
          <div className="absolute top-6 left-0 right-0 px-6 flex justify-between items-center z-20">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center font-bold text-black font-display">U</div>
              <span className="font-display font-bold tracking-widest text-lg">U-SPEAK</span>
            </div>
            {isLegendaryReady && (
              <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/30 animate-pulse">
                <Sparkles size={14} className="text-yellow-400" />
                <span className="text-xs font-bold text-yellow-200 uppercase tracking-wide">Legendary Ready</span>
              </div>
            )}
          </div>

          {/* STATE: HOME / LISTENING */}
          {(appState === 'HOME' || appState === 'LISTENING') && (
            <div className="flex flex-col items-center gap-12 w-full animate-fade-in">
              <div className="text-center space-y-4">
                <h1 className="text-4xl md:text-5xl font-display font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-300 to-white">
                  SKILL GACHA
                </h1>
                <p className="text-white/60 text-lg max-w-xs mx-auto leading-relaxed">
                  Speak to generate a unique communication skill card.
                </p>
              </div>

              {/* The "Gacha" Button */}
              <button 
                onClick={startListening}
                disabled={appState === 'LISTENING'}
                className={`
                  relative group w-48 h-48 rounded-full flex items-center justify-center
                  transition-all duration-500
                  ${appState === 'LISTENING' ? 'scale-110 shadow-[0_0_50px_rgba(0,255,255,0.4)]' : 'hover:scale-105 hover:shadow-[0_0_30px_rgba(0,255,255,0.2)]'}
                `}
              >
                {/* Outer Rings */}
                <div className={`absolute inset-0 rounded-full border border-cyan-500/30 ${appState === 'LISTENING' ? 'animate-ping' : ''}`}></div>
                <div className="absolute inset-2 rounded-full border border-cyan-500/20"></div>
                
                {/* Core */}
                <div className={`
                  w-32 h-32 rounded-full flex items-center justify-center
                  bg-gradient-to-br from-slate-800 to-slate-900
                  border border-cyan-500/50 shadow-inner
                  ${appState === 'LISTENING' ? 'bg-cyan-900/20' : ''}
                `}>
                  {appState === 'LISTENING' ? (
                     <div className="flex gap-1 items-end h-8">
                        {[1, 2, 3, 4, 5].map(i => (
                          <div key={i} className="w-1 bg-cyan-400 animate-music-bar" style={{ animationDelay: `${i * 0.1}s` }}></div>
                        ))}
                     </div>
                  ) : (
                    <Mic size={48} className="text-cyan-400 group-hover:text-white transition-colors" />
                  )}
                </div>

                {/* Label */}
                <span className="absolute -bottom-12 font-display text-cyan-400 tracking-[0.2em] text-sm">
                  {appState === 'LISTENING' ? 'LISTENING...' : 'TAP TO SPEAK'}
                </span>
              </button>

              <div className="text-xs text-white/30 text-center max-w-xs">
                Tip: Try saying "I want to handle difficult questions" or "Teach me how to start a speech".
              </div>
            </div>
          )}

          {/* STATE: GENERATING */}
          {appState === 'GENERATING' && (
             <div className="relative flex flex-col items-center justify-center w-full h-64">
                {/* Particles */}
                {particles.map((p) => (
                  <div 
                    key={p.id}
                    className="absolute w-2 h-2 rounded-full animate-particle-out"
                    style={p.style}
                  ></div>
                ))}
                
                <div className="w-16 h-16 border-4 border-cyan-500/20 border-t-cyan-400 rounded-full animate-spin"></div>
                <p className="mt-8 font-display text-cyan-300 tracking-widest animate-pulse">SYNTHESIZING...</p>
             </div>
          )}

          {/* STATE: REWARD */}
          {appState === 'REWARD' && skillCard && (
            <div className="w-full flex flex-col items-center gap-8">
               <SkillCard data={skillCard} onPractice={() => setAppState('PRACTICE')} />
               
               <button 
                onClick={resetGacha}
                className="text-white/50 hover:text-white flex items-center gap-2 text-sm uppercase tracking-wider transition-colors"
               >
                 <RotateCw size={14} /> Spin Again
               </button>
            </div>
          )}

          {/* STATE: PRACTICE */}
          {appState === 'PRACTICE' && skillCard && (
             <div className="w-full h-full flex flex-col items-center justify-center text-center animate-fade-in">
                <div className="p-8 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md w-full relative">
                   <h3 className="text-cyan-400 font-display text-xl mb-4">PRACTICE MODE</h3>
                   <p className="text-white/80 mb-6">Read the sentence aloud:</p>
                   
                   <div className="relative mb-8 p-4 bg-black/20 rounded-lg border border-white/5">
                      <p className="text-2xl font-serif italic text-white pr-10">"{skillCard.exampleSentence}"</p>
                      
                      <button 
                        onClick={handlePlayPracticeAudio}
                        disabled={isPracticeLoading || isPracticePlaying}
                        className={`absolute right-2 top-2 p-2 rounded-full transition-colors ${isPracticePlaying ? 'text-cyan-400' : 'text-white/50 hover:text-white'}`}
                      >
                         {isPracticeLoading ? (
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                         ) : (
                            <Volume2 size={20} />
                         )}
                      </button>
                   </div>
                   
                   <div className="flex gap-4 justify-center">
                      <button 
                        onClick={() => { /* Placeholder for real practice recording logic */ }} 
                        className="p-4 rounded-full bg-cyan-500 text-black hover:bg-cyan-400 transition-colors"
                      >
                        <Mic size={24} />
                      </button>
                      <button onClick={resetGacha} className="p-4 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors">
                        <RotateCw size={24} />
                      </button>
                   </div>
                   <p className="mt-4 text-xs text-white/30">Tap Mic to Record Comparison (Simulated)</p>
                </div>
             </div>
          )}

        </main>
      )}

      {/* Global CSS for Animations */}
      <style>{`
        .animate-music-bar {
          animation: musicBar 0.5s ease-in-out infinite alternate;
          height: 10px;
        }
        @keyframes musicBar {
          0% { height: 5px; }
          100% { height: 25px; }
        }
        .animate-particle-out {
          animation: particleOut 1s ease-out forwards;
        }
        @keyframes particleOut {
          0% { transform: translate(0,0) scale(1); opacity: 1; }
          100% { transform: translate(var(--tw-translate-x), var(--tw-translate-y)) scale(0); opacity: 0; }
        }
        .animate-fade-in {
          animation: fadeIn 0.8s ease-out forwards;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default App;
