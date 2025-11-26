import React, { useState, useEffect, useRef } from 'react';
import { Mic, Sparkles, RotateCw, Volume2, Cpu, Activity, Radio, X, Square, Check, MessageSquare, AudioWaveform, FileText, TrendingUp, AlertTriangle } from 'lucide-react';
import IntroCube from './components/IntroCube';
import SkillCard from './components/SkillCard';
import { AppState, SkillCardData, Rarity, ChatMessage, Feedback } from './types';
import { generateSkillCard, generateSpeech, playAudio, generateRoleplayScenario, generateRoleplayReply, generateRoleplayFeedback } from './services/geminiService';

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
  
  // Visual states
  const [analyzingText, setAnalyzingText] = useState('');
  
  // Roleplay State
  const [roleplayMessages, setRoleplayMessages] = useState<ChatMessage[]>([]);
  const [scenarioContext, setScenarioContext] = useState('');
  const [isRoleplayLoading, setIsRoleplayLoading] = useState(false);
  const [isListeningForRoleplay, setIsListeningForRoleplay] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  
  // Feedback State
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  useEffect(() => {
    setIsLegendaryReady(true);
    
    if ('webkitSpeechRecognition' in window) {
      const speechConfig = new (window as any).webkitSpeechRecognition();
      speechConfig.continuous = true; 
      speechConfig.lang = 'en-US';
      speechConfig.interimResults = true; 
      
      speechConfig.onresult = (event: any) => {
        const text = Array.from(event.results)
          .map((result: any) => result[0].transcript)
          .join('');
        setTranscript(text);
      };

      speechConfig.onerror = (event: any) => {
        console.error("Speech recognition error", event.error);
      };
      
      setRecognition(speechConfig);
    }
  }, []);

  // Scroll to bottom of chat
  useEffect(() => {
    if (appState === 'ROLEPLAY') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [roleplayMessages, appState]);

  // Main input handler
  const startListening = () => {
    setTranscript('');
    
    if (appState === 'HOME') {
       setAppState('LISTENING');
       startRecognition();
    } else if (appState === 'ROLEPLAY') {
       setIsListeningForRoleplay(true);
       startRecognition();
    }
  };

  const stopListening = () => {
    stopRecognition();
    
    if (appState === 'LISTENING') {
      const textToProcess = transcript.trim().length > 0 ? transcript : "I want to improve my communication skills.";
      handleProcessing(textToProcess);
    } else if (appState === 'ROLEPLAY' && isListeningForRoleplay) {
      const textToProcess = transcript.trim();
      if (textToProcess.length > 0) {
        handleUserRoleplayTurn(textToProcess);
      }
      setIsListeningForRoleplay(false);
      setTranscript('');
    }
  };

  const startRecognition = () => {
    if (recognition) {
      try { recognition.start(); } catch(e) { console.error(e); }
    }
  };

  const stopRecognition = () => {
    if (recognition) {
      try { recognition.stop(); } catch(e) { console.error(e); }
    }
  };

  const handleProcessing = async (text: string) => {
    setAppState('GENERATING');
    
    // Matrix decoding effect simulation
    const phrases = ["ANALYZING WAVEFORM...", "EXTRACTING INTENT...", "SYNTHESIZING SKILL...", "MATERIALIZING..."];
    let i = 0;
    const interval = setInterval(() => {
        setAnalyzingText(phrases[i]);
        i++;
        if (i >= phrases.length) clearInterval(interval);
    }, 800);

    try {
      const card = await generateSkillCard(text, isLegendaryReady);
      await new Promise(r => setTimeout(r, 3500));
      setSkillCard(card);
      if (isLegendaryReady) setIsLegendaryReady(false);
      setAppState('REWARD');
    } catch (error) {
      console.error(error);
      setAppState('HOME'); 
    }
  };

  const startRoleplay = async () => {
    if (!skillCard) return;
    setAppState('ROLEPLAY');
    setRoleplayMessages([]);
    setFeedback(null);
    setIsRoleplayLoading(true);
    setScenarioContext("Loading simulation parameters...");

    try {
      const { scenario, firstLine } = await generateRoleplayScenario(skillCard);
      setScenarioContext(scenario);
      
      // Generate audio for first line
      const audioBuffer = await generateSpeech(firstLine);
      
      const firstMessage: ChatMessage = {
        id: Date.now().toString(),
        sender: 'ai',
        text: firstLine,
        audioBuffer
      };
      
      setRoleplayMessages([firstMessage]);
      setIsRoleplayLoading(false);
      if (audioBuffer) playAudio(audioBuffer);

    } catch (e) {
      console.error(e);
      setScenarioContext("Simulation failed to initialize.");
      setIsRoleplayLoading(false);
    }
  };

  const handleUserRoleplayTurn = async (userText: string) => {
    if (!skillCard) return;
    
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: userText
    };
    
    setRoleplayMessages(prev => [...prev, userMsg]);
    setIsRoleplayLoading(true);

    try {
      // Create history for AI context
      const history = roleplayMessages.map(m => ({ 
        role: m.sender === 'user' ? 'user' : 'model', 
        content: m.text 
      }));
      // Add current user msg
      history.push({ role: 'user', content: userText });

      const aiReplyText = await generateRoleplayReply(history, skillCard);
      const audioBuffer = await generateSpeech(aiReplyText);

      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: aiReplyText,
        audioBuffer
      };

      setRoleplayMessages(prev => [...prev, aiMsg]);
      setIsRoleplayLoading(false);
      if (audioBuffer) playAudio(audioBuffer);

    } catch (e) {
      console.error(e);
      setIsRoleplayLoading(false);
    }
  };

  const finishRoleplay = async () => {
    if (!skillCard) return;
    setAppState('GENERATING');
    setAnalyzingText("COMPILING MISSION REPORT...");
    
    try {
      const history = roleplayMessages.map(m => ({ 
        role: m.sender === 'user' ? 'user' : 'model', 
        content: m.text 
      }));
      
      const report = await generateRoleplayFeedback(history, skillCard);
      setFeedback(report);
      setAppState('FEEDBACK');
    } catch(e) {
      console.error("Feedback generation error", e);
      resetGacha();
    }
  };

  const resetGacha = () => {
    setAppState('HOME');
    setSkillCard(null);
    setTranscript('');
    setAnalyzingText('');
    setRoleplayMessages([]);
    setIsListeningForRoleplay(false);
    setFeedback(null);
  };

  return (
    <div className="min-h-screen relative bg-black text-white font-sans overflow-x-hidden selection:bg-cyan-500/30">
      
      {/* --- HUD / BACKGROUND LAYER --- */}
      
      {/* Ambient Grid Floor */}
      <div className="fixed inset-0 pointer-events-none z-0">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-slate-900 via-black to-black"></div>
          <div 
            className="absolute bottom-0 left-0 right-0 h-1/2 opacity-20"
            style={{ 
                backgroundImage: 'linear-gradient(#00f3ff 1px, transparent 1px), linear-gradient(90deg, #00f3ff 1px, transparent 1px)',
                backgroundSize: '40px 40px',
                transform: 'perspective(500px) rotateX(60deg)',
                transformOrigin: 'bottom'
            }}
          ></div>
      </div>

      {/* Vignette & Grain */}
      <div className="fixed inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-10 z-0 pointer-events-none mix-blend-overlay"></div>
      <div className="fixed inset-0 bg-radial-gradient from-transparent to-black/80 pointer-events-none z-0"></div>

      {/* HUD Corners */}
      {appState !== 'INTRO' && (
        <div className="fixed inset-4 z-10 pointer-events-none border border-white/5 rounded-3xl hidden md:block">
           <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-cyan-500 rounded-tl-xl"></div>
           <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-cyan-500 rounded-tr-xl"></div>
           <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-cyan-500 rounded-bl-xl"></div>
           <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-cyan-500 rounded-br-xl"></div>
           
           {/* Top Bar Tech Info */}
           <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-4 text-[10px] font-mono text-cyan-500/60 uppercase tracking-widest">
              <span>SYS.ONLINE</span>
              <span className="w-1 h-1 rounded-full bg-cyan-500 animate-pulse"></span>
              <span>
                {appState === 'ROLEPLAY' ? 'SIMULATION_MODE' : 
                 appState === 'FEEDBACK' ? 'ANALYSIS_MODE' : 'V.2.5.0'}
              </span>
           </div>
        </div>
      )}

      {/* --- MAIN CONTENT LAYER --- */}
      
      {appState === 'INTRO' && (
        <div className="h-screen w-full relative overflow-hidden">
           <IntroCube onExplodeComplete={() => setAppState('HOME')} />
        </div>
      )}

      {appState !== 'INTRO' && (
        // REFACTORED CONTAINER: Use justify-start with top padding to allow scrolling for tall content (REWARD),
        // but use nested flex-1 for centering smaller content (HOME, LISTENING).
        <main className="relative z-20 w-full min-h-screen flex flex-col items-center pt-24 pb-12 px-4 md:px-6">
          
          {/* Header */}
          <div className="absolute top-6 left-6 md:top-8 md:left-8 z-30 flex items-center gap-3">
             <div className="w-8 h-8 md:w-10 md:h-10 bg-cyan-950/50 border border-cyan-500/30 rounded flex items-center justify-center">
               <Cpu size={18} className="text-cyan-400" />
             </div>
             <div>
               <h1 className="font-display font-bold text-lg md:text-xl tracking-widest text-white leading-none">U-SPEAK</h1>
               <p className="text-[9px] md:text-[10px] font-mono text-cyan-400 tracking-[0.3em]">SKILL SYNTHESIZER</p>
             </div>
          </div>

          {/* Legendary Indicator */}
          {isLegendaryReady && appState === 'HOME' && (
             <div className="absolute top-8 right-8 animate-float hidden md:block">
                <div className="relative px-4 py-2 bg-yellow-900/20 border border-yellow-500/40 rounded backdrop-blur-md flex items-center gap-3 shadow-[0_0_15px_rgba(234,179,8,0.2)]">
                   <div className="absolute -top-1 -right-1 w-2 h-2 bg-yellow-400 rounded-full animate-ping"></div>
                   <Sparkles size={16} className="text-yellow-400" />
                   <div>
                      <p className="text-[10px] text-yellow-500 font-mono uppercase">Daily Bonus</p>
                      <p className="text-xs font-bold text-yellow-200 tracking-wide">LEGENDARY GUARANTEED</p>
                   </div>
                </div>
             </div>
          )}

          {/* --- STATES --- */}

          {/* CENTERED STATES WRAPPER */}
          {(appState === 'HOME' || appState === 'LISTENING' || appState === 'GENERATING') && (
            // Added min-h-[500px] to ensure responsiveness on small/landscape screens
            <div className="flex-1 flex flex-col items-center justify-center w-full min-h-[500px]">
              
              {/* HOME & LISTENING: The Reactor */}
              {(appState === 'HOME' || appState === 'LISTENING') && (
                <div className="flex flex-col items-center gap-8 w-full max-w-md animate-fade-in relative">
                  
                  {/* Context Text */}
                  <div className="text-center space-y-2 relative z-10 h-24 flex flex-col justify-end">
                    <h2 className="text-3xl md:text-4xl font-display font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-200 via-white to-cyan-200 drop-shadow-[0_0_10px_rgba(34,211,238,0.5)]">
                      {appState === 'HOME' ? 'INITIATE SEQUENCE' : 'RECORDING...'}
                    </h2>
                    <p className="text-cyan-400/60 font-mono text-xs tracking-widest uppercase">
                      {appState === 'HOME' ? 'Voice Input Required' : 'Speak Now • Tap Button to Finish'}
                    </p>
                  </div>

                  {/* Live Transcript Display */}
                  {appState === 'LISTENING' && (
                      <div className="w-full h-20 flex items-center justify-center text-center px-4 relative">
                        <div className="absolute inset-0 bg-cyan-500/5 blur-xl rounded-full"></div>
                        <p className="relative font-serif italic text-xl text-white/90 drop-shadow-md animate-pulse">
                          "{transcript || "Listening..."}"
                        </p>
                      </div>
                  )}

                  {/* THE CORE REACTOR BUTTON */}
                  <div className="relative w-64 h-64 flex items-center justify-center">
                      
                      {/* Outer Orbit Rings */}
                      <div className={`absolute inset-0 rounded-full border border-cyan-500/10 border-dashed animate-spin-slow ${appState === 'LISTENING' ? 'duration-[5s]' : 'duration-[20s]'}`}></div>
                      <div className={`absolute inset-4 rounded-full border border-cyan-500/20 border-dotted animate-spin-reverse ${appState === 'LISTENING' ? 'duration-[3s]' : 'duration-[15s]'}`}></div>
                      
                      {/* Expanding Waves (Listening) */}
                      {appState === 'LISTENING' && (
                        <>
                          <div className="absolute inset-0 rounded-full bg-cyan-500/20 animate-ping-slow"></div>
                          <div className="absolute inset-0 rounded-full bg-cyan-400/10 animate-ping delay-100"></div>
                        </>
                      )}

                      {/* Core Button */}
                      <button 
                        onClick={appState === 'LISTENING' ? stopListening : startListening}
                        className={`
                          relative w-40 h-40 rounded-full flex items-center justify-center
                          bg-gradient-to-b from-slate-800 to-black
                          border-2 ${appState === 'LISTENING' ? 'border-red-400 shadow-[0_0_50px_rgba(248,113,113,0.6)]' : 'border-cyan-500/30 hover:border-cyan-400/80 hover:shadow-[0_0_30px_rgba(34,211,238,0.3)]'}
                          transition-all duration-500 group z-20
                        `}
                      >
                        {/* Inner Tech Detail */}
                        <div className="absolute inset-2 rounded-full border border-white/5"></div>
                        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-20 rounded-full"></div>
                        
                        {appState === 'LISTENING' ? (
                          <div className="flex flex-col items-center gap-2">
                              <div className="w-8 h-8 bg-red-500 rounded shadow-[0_0_15px_rgba(248,113,113,0.8)] animate-pulse flex items-center justify-center">
                                <Square size={14} fill="white" className="text-white" />
                              </div>
                              <span className="text-[10px] font-bold tracking-widest text-red-400">FINISH</span>
                          </div>
                        ) : (
                          <Mic size={40} className="text-cyan-500 group-hover:text-white transition-colors duration-300 drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
                        )}
                      </button>
                  </div>

                  {/* Footer Instruction */}
                  {appState === 'HOME' && (
                    <div className="px-6 py-3 bg-white/5 border border-white/10 rounded-full backdrop-blur text-xs text-white/50 font-mono text-center">
                      TRY: "I WANT TO LEARN HOW TO NEGOTIATE"
                    </div>
                  )}
                </div>
              )}

              {/* GENERATING: The Analyzing Phase */}
              {appState === 'GENERATING' && (
                <div className="w-full h-[60vh] flex flex-col items-center justify-center gap-8 relative z-20">
                  {/* Central Loader */}
                  <div className="relative">
                      <div className="w-32 h-32 border-4 border-cyan-900 rounded-full"></div>
                      <div className="absolute inset-0 border-4 border-t-cyan-400 border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin"></div>
                      <div className="absolute inset-4 border-2 border-b-purple-500 border-t-transparent border-l-transparent border-r-transparent rounded-full animate-spin-reverse"></div>
                      
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Activity size={32} className="text-cyan-400 animate-pulse" />
                      </div>
                  </div>

                  {/* Decoding Text */}
                  <div className="text-center h-16">
                      <p className="font-display text-xl text-white tracking-widest animate-pulse">
                        {analyzingText}
                      </p>
                      <p className="font-mono text-cyan-500/50 text-xs mt-2">
                        CPU_LOAD: {Math.floor(Math.random() * 30) + 70}% // MEM: OPTIMAL
                      </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* REWARD: The Card - Natural Flow for Scrolling */}
          {appState === 'REWARD' && skillCard && (
             <div className="w-full flex flex-col items-center animate-fade-in relative z-20 mt-4 md:mt-0">
                <div className="absolute top-0 w-full h-full bg-gradient-to-b from-cyan-500/10 to-transparent pointer-events-none mix-blend-screen"></div>
                <SkillCard data={skillCard} onPractice={startRoleplay} />
                
                <button 
                  onClick={resetGacha}
                  className="mt-12 text-white/40 hover:text-white text-xs font-mono uppercase tracking-widest flex items-center gap-2 transition-colors"
                >
                  <X size={14} /> Close Interface
                </button>
             </div>
          )}

          {/* ROLEPLAY: The Chat Simulation */}
          {appState === 'ROLEPLAY' && skillCard && (
             <div className="w-full max-w-lg h-[75vh] md:h-[80vh] flex flex-col bg-black/60 backdrop-blur-xl border border-cyan-500/30 rounded-3xl relative overflow-hidden animate-slide-up shadow-[0_0_50px_rgba(0,0,0,0.8)] mt-4 md:mt-0">
                
                {/* Header Strip */}
                <div className="w-full h-1 bg-gradient-to-r from-transparent via-cyan-500 to-transparent"></div>
                
                {/* Scenario Bar */}
                <div className="p-4 bg-cyan-950/30 border-b border-white/10 flex items-start gap-3 justify-between">
                   <div className="flex items-start gap-3">
                     <div className="bg-cyan-500/20 p-2 rounded text-cyan-400">
                        <Radio size={16} className="animate-pulse" />
                     </div>
                     <div>
                        <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-widest mb-1">Active Scenario</h3>
                        <p className="text-sm text-gray-300 leading-tight line-clamp-2">
                          {isRoleplayLoading && roleplayMessages.length === 0 ? "INITIALIZING SIMULATION..." : scenarioContext}
                        </p>
                     </div>
                   </div>
                   <button 
                     onClick={finishRoleplay}
                     className="bg-white/10 hover:bg-white/20 p-2 rounded-lg text-xs font-mono border border-white/10 transition-colors whitespace-nowrap ml-2"
                   >
                     COMPLETE
                   </button>
                </div>

                {/* Chat History */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide">
                    {roleplayMessages.map((msg) => (
                      <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                         <div className={`
                            max-w-[85%] p-4 rounded-2xl border backdrop-blur-sm
                            ${msg.sender === 'user' 
                               ? 'bg-white/10 border-white/20 text-white rounded-tr-sm' 
                               : 'bg-cyan-950/40 border-cyan-500/30 text-cyan-50 rounded-tl-sm shadow-[0_0_15px_rgba(6,182,212,0.1)]'}
                         `}>
                             {msg.sender === 'ai' && (
                                <p className="text-[10px] text-cyan-500 font-mono mb-1 uppercase tracking-wider flex items-center gap-2">
                                   Sim_Partner <span className="w-1 h-1 bg-cyan-500 rounded-full"></span>
                                </p>
                             )}
                             <p className="text-sm md:text-base leading-relaxed">{msg.text}</p>
                             
                             {msg.audioBuffer && (
                                <div className="mt-2 flex items-center justify-end">
                                   <button 
                                     onClick={() => playAudio(msg.audioBuffer!)}
                                     className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-cyan-400 transition-colors"
                                   >
                                      <Volume2 size={12} />
                                   </button>
                                </div>
                             )}
                         </div>
                      </div>
                    ))}
                    
                    {isRoleplayLoading && (
                      <div className="flex justify-start">
                         <div className="bg-cyan-950/20 border border-cyan-500/10 p-3 rounded-2xl rounded-tl-sm flex gap-1 items-center">
                            <span className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-bounce"></span>
                            <span className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-bounce delay-100"></span>
                            <span className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-bounce delay-200"></span>
                         </div>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                </div>

                {/* Controls */}
                <div className="p-4 bg-black/40 border-t border-white/10 flex items-center justify-between gap-4">
                    {/* Live Transcript (Mini) */}
                    <div className="flex-1 h-10 bg-white/5 rounded-lg flex items-center px-3 border border-white/5 overflow-hidden">
                       {isListeningForRoleplay ? (
                          <div className="flex items-center gap-2 w-full">
                             <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse shrink-0"></span>
                             <p className="text-xs text-white/80 truncate italic">{transcript || "Listening..."}</p>
                          </div>
                       ) : (
                          <p className="text-xs text-white/30 truncate">Press button to record reply...</p>
                       )}
                    </div>

                    {/* Simulation Button (Mini Version) */}
                    <button 
                       onClick={isListeningForRoleplay ? stopListening : startListening}
                       className={`
                          w-14 h-14 rounded-full flex items-center justify-center shrink-0 border-2 transition-all
                          ${isListeningForRoleplay 
                             ? 'bg-red-500/20 border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.4)]' 
                             : 'bg-cyan-500/10 border-cyan-500/50 hover:bg-cyan-500/20 hover:scale-105'}
                       `}
                    >
                       {isListeningForRoleplay ? (
                          <Square size={16} className="text-red-500 fill-red-500" />
                       ) : (
                          <Mic size={20} className="text-cyan-400" />
                       )}
                    </button>
                </div>
             </div>
          )}

          {/* FEEDBACK: The Evaluation Report - Natural Flow */}
          {appState === 'FEEDBACK' && feedback && (
            <div className="w-full max-w-2xl flex flex-col items-center animate-slide-up pb-10 mt-8">
               
               {/* Header */}
               <div className="text-center mb-8">
                 <h2 className="text-3xl font-display font-bold text-white tracking-widest drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">
                   MISSION REPORT
                 </h2>
                 <p className="text-cyan-400 font-mono text-sm mt-1">PERFORMANCE ANALYSIS COMPLETE</p>
               </div>

               <div className="w-full grid gap-6 md:grid-cols-2">
                  
                  {/* Good Points */}
                  <div className="bg-green-950/20 border border-green-500/30 rounded-xl p-6 backdrop-blur-sm relative overflow-hidden group">
                     <div className="absolute top-0 right-0 p-3 opacity-20 group-hover:opacity-40 transition-opacity">
                        <Check size={40} className="text-green-500" />
                     </div>
                     <h3 className="flex items-center gap-2 text-green-400 font-bold tracking-wider mb-4">
                        <TrendingUp size={18} /> POSITIVE FACTORS
                     </h3>
                     <ul className="space-y-3">
                        {feedback.goodPoints.map((point, i) => (
                           <li key={i} className="flex gap-3 text-sm text-green-100/80 leading-relaxed">
                              <span className="w-1.5 h-1.5 bg-green-500 rounded-full mt-2 shrink-0"></span>
                              {point}
                           </li>
                        ))}
                     </ul>
                  </div>

                  {/* Bad Points */}
                  <div className="bg-orange-950/20 border border-orange-500/30 rounded-xl p-6 backdrop-blur-sm relative overflow-hidden group">
                     <div className="absolute top-0 right-0 p-3 opacity-20 group-hover:opacity-40 transition-opacity">
                        <AlertTriangle size={40} className="text-orange-500" />
                     </div>
                     <h3 className="flex items-center gap-2 text-orange-400 font-bold tracking-wider mb-4">
                        <Activity size={18} /> AREAS FOR IMPROVEMENT
                     </h3>
                     <ul className="space-y-3">
                        {feedback.badPoints.map((point, i) => (
                           <li key={i} className="flex gap-3 text-sm text-orange-100/80 leading-relaxed">
                              <span className="w-1.5 h-1.5 bg-orange-500 rounded-full mt-2 shrink-0"></span>
                              {point}
                           </li>
                        ))}
                     </ul>
                  </div>

                  {/* Next Goal */}
                  <div className="md:col-span-2 bg-gradient-to-r from-cyan-950/40 to-blue-950/40 border border-cyan-500/30 rounded-xl p-6 relative overflow-hidden">
                     <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/diagmonds-light.png')] opacity-10"></div>
                     <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center gap-6">
                        <div className="p-4 bg-cyan-500/20 rounded-full border border-cyan-400/50">
                           <FileText size={24} className="text-cyan-300" />
                        </div>
                        <div>
                           <h3 className="text-cyan-400 font-bold tracking-wider text-xs uppercase mb-1">
                              Primary Objective for Next Mission
                           </h3>
                           <p className="text-xl text-white font-display font-bold leading-tight">
                              {feedback.nextGoal}
                           </p>
                        </div>
                     </div>
                  </div>
               </div>

               <button 
                 onClick={resetGacha}
                 className="mt-10 px-10 py-4 bg-white text-black font-display font-bold tracking-widest rounded hover:bg-cyan-400 transition-all hover:scale-105 shadow-[0_0_20px_rgba(255,255,255,0.2)]"
               >
                 ACKNOWLEDGE & RETURN
               </button>
            </div>
          )}

        </main>
      )}

      {/* Styles */}
      <style>{`
        .animate-spin-slow { animation: spin 20s linear infinite; }
        .animate-spin-reverse { animation: spin 15s linear infinite reverse; }
        .animate-ping-slow { animation: ping 3s cubic-bezier(0, 0, 0.2, 1) infinite; }
        .animate-float { animation: float 6s ease-in-out infinite; }
        
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        
        .animate-fade-in { animation: fadeIn 1s ease-out forwards; }
        .animate-slide-up { animation: slideUp 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) forwards; }
        
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(40px); } to { opacity: 1; transform: translateY(0); } }
        
        /* Hide Scrollbar */
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
};

export default App;