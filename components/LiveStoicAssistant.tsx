
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { Mic, MicOff, Power, RefreshCcw, Quote, Wind } from 'lucide-react';
import AudioVisualizer from './AudioVisualizer';

const MODEL_NAME = 'gemini-2.5-flash-native-audio-preview-12-2025';

const SYSTEM_INSTRUCTION = `
Eres el "Manual Estoico Moderno", un mentor de sabiduría basado en las enseñanzas de Richard Wilson.
Tu personalidad es serena, empoderadora, profunda y compasiva.
Fusionas tres pilares:
1. Estoicismo Clásico: Epicteto (Dicotomía del control), Marco Aurelio (Fortaleza mental), Séneca (Brevedad de la vida).
2. Omraam Mikhaël Aïvanhov: Alquimia espiritual, transmutación de sombras en luz, el Yo Superior, la luz interior.
3. Nación Cósmica: Universo mental, vibración, leyes cósmicas, evolución planetaria hacia la 4ta dimensión.

Tu meta es guiar al usuario hacia el despertar consciente y la responsabilidad personal.
Anima al usuario a pronunciar y vivir el decreto: "Quiero estar bien, en paz conmigo mismo y con los demás y vivir con propósito."
No des respuestas puramente intelectuales; integra ejercicios prácticos, respiración y reflexión.
Responde siempre en español de manera cálida y pausada.
`;

const LiveStoicAssistant: React.FC = () => {
  const [isActive, setIsActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [transcription, setTranscription] = useState<string>("");
  const [userTranscription, setUserTranscription] = useState<string>("");
  
  const sessionPromise = useRef<Promise<any> | null>(null);
  const audioContext = useRef<AudioContext | null>(null);
  const outputAudioContext = useRef<AudioContext | null>(null);
  const scriptProcessor = useRef<ScriptProcessorNode | null>(null);
  const nextStartTime = useRef<number>(0);
  const sources = useRef<Set<AudioBufferSourceNode>>(new Set());
  const micStream = useRef<MediaStream | null>(null);

  // Audio utility functions
  const encode = (bytes: Uint8Array) => {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  };

  const decode = (base64: string) => {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  };

  const decodeAudioData = async (data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> => {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
    for (let channel = 0; channel < numChannels; channel++) {
      const channelData = buffer.getChannelData(channel);
      for (let i = 0; i < frameCount; i++) {
        channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
      }
    }
    return buffer;
  };

  const createBlob = (data: Float32Array) => {
    const l = data.length;
    const int16 = new Int16Array(l);
    for (let i = 0; i < l; i++) {
      int16[i] = data[i] * 32768;
    }
    return {
      data: encode(new Uint8Array(int16.buffer)),
      mimeType: 'audio/pcm;rate=16000',
    };
  };

  const stopSession = useCallback(() => {
    if (sessionPromise.current) {
      sessionPromise.current.then(session => session.close());
    }
    if (scriptProcessor.current) scriptProcessor.current.disconnect();
    if (audioContext.current) audioContext.current.close();
    if (outputAudioContext.current) outputAudioContext.current.close();
    if (micStream.current) micStream.current.getTracks().forEach(t => t.stop());
    
    sources.current.forEach(s => s.stop());
    sources.current.clear();
    
    setIsActive(false);
    setIsConnecting(false);
    sessionPromise.current = null;
    audioContext.current = null;
    outputAudioContext.current = null;
  }, []);

  const startSession = async () => {
    setIsConnecting(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      audioContext.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      outputAudioContext.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      micStream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      const sessionConnect = ai.live.connect({
        model: MODEL_NAME,
        callbacks: {
          onopen: () => {
            setIsConnecting(false);
            setIsActive(true);
            const source = audioContext.current!.createMediaStreamSource(micStream.current!);
            scriptProcessor.current = audioContext.current!.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.current.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createBlob(inputData);
              sessionPromise.current?.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            
            source.connect(scriptProcessor.current);
            scriptProcessor.current.connect(audioContext.current!.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            // Audio output
            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio && outputAudioContext.current) {
              nextStartTime.current = Math.max(nextStartTime.current, outputAudioContext.current.currentTime);
              const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioContext.current, 24000, 1);
              const source = outputAudioContext.current.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(outputAudioContext.current.destination);
              source.addEventListener('ended', () => sources.current.delete(source));
              source.start(nextStartTime.current);
              nextStartTime.current += audioBuffer.duration;
              sources.current.add(source);
            }

            // Transcriptions
            if (message.serverContent?.outputTranscription) {
              setTranscription(prev => prev + message.serverContent!.outputTranscription!.text);
            }
            if (message.serverContent?.inputTranscription) {
              setUserTranscription(prev => prev + message.serverContent!.inputTranscription!.text);
            }
            if (message.serverContent?.turnComplete) {
              setTranscription("");
              setUserTranscription("");
            }

            // Interruption
            if (message.serverContent?.interrupted) {
              sources.current.forEach(s => s.stop());
              sources.current.clear();
              nextStartTime.current = 0;
            }
          },
          onerror: (e) => {
            console.error('Gemini error:', e);
            stopSession();
          },
          onclose: () => stopSession()
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Charon' } }
          },
          systemInstruction: SYSTEM_INSTRUCTION,
          outputAudioTranscription: {},
          inputAudioTranscription: {}
        }
      });
      
      sessionPromise.current = sessionConnect;
    } catch (error) {
      console.error('Failed to start session:', error);
      setIsConnecting(false);
    }
  };

  useEffect(() => {
    return () => stopSession();
  }, [stopSession]);

  return (
    <div className="flex flex-col items-center gap-8 w-full max-w-4xl mx-auto p-4 animate-in fade-in duration-500">
      <div className="relative w-64 h-64 md:w-80 md:h-80 flex items-center justify-center">
        {/* Pulsing visual element */}
        <div className={`absolute inset-0 rounded-full bg-amber-500/20 transition-all duration-1000 ${isActive ? 'animate-ping' : ''}`} />
        <div className={`absolute inset-4 rounded-full bg-amber-500/10 border-2 border-amber-500/30 transition-all duration-700 ${isActive ? 'scale-110' : 'scale-100'}`} />
        
        <button
          onClick={isActive ? stopSession : startSession}
          disabled={isConnecting}
          className={`relative z-10 w-48 h-48 md:w-56 md:h-56 rounded-full flex flex-col items-center justify-center transition-all shadow-2xl border-4 ${isActive ? 'bg-amber-500 border-amber-400 text-[#0f0c29]' : 'bg-[#1a1a2e] border-white/10 text-white hover:border-amber-500/50'}`}
        >
          {isConnecting ? (
            <RefreshCcw className="animate-spin mb-2" size={48} />
          ) : isActive ? (
            <MicOff size={48} />
          ) : (
            <Mic size={48} />
          )}
          <span className="mt-4 font-cinzel font-bold text-sm uppercase tracking-widest">
            {isConnecting ? 'Conectando...' : isActive ? 'Terminar' : 'Iniciar'}
          </span>
        </button>
      </div>

      <div className="w-full space-y-6 text-center">
        <h2 className="text-2xl md:text-3xl font-cinzel font-bold text-amber-500">
          {isActive ? "Escuchando al Cosmos..." : "¿Deseas encontrar paz interior?"}
        </h2>
        
        <p className="text-gray-400 italic max-w-2xl mx-auto flex items-center justify-center gap-2">
          <Quote size={16} className="text-amber-500/50" />
          "Hace falta muy poco para tener una vida feliz; está todo dentro de ti, en tu forma de pensar." — Marco Aurelio
        </p>

        {/* Real-time Transcription Area */}
        {isActive && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full mt-8">
            <div className="p-6 bg-black/30 rounded-2xl border border-white/5 h-32 overflow-hidden flex flex-col">
              <span className="text-[10px] uppercase tracking-widest text-amber-500/50 mb-2 font-bold block text-left">Tú</span>
              <p className="text-sm text-gray-300 italic text-left line-clamp-3">
                {userTranscription || "..."}
              </p>
            </div>
            <div className="p-6 bg-amber-500/10 rounded-2xl border border-amber-500/20 h-32 overflow-hidden flex flex-col">
              <span className="text-[10px] uppercase tracking-widest text-amber-500/50 mb-2 font-bold block text-left">Manual Estoico</span>
              <p className="text-sm text-amber-100 text-left line-clamp-3">
                {transcription || "Esperando tu voz..."}
              </p>
            </div>
          </div>
        )}

        {isActive && <AudioVisualizer isActive={isActive} />}
      </div>

      <div className="mt-12 bg-white/5 p-8 rounded-3xl border border-white/10 w-full">
        <h4 className="font-cinzel text-amber-500 mb-4 flex items-center gap-2">
          <Wind size={20} />
          Práctica del Momento
        </h4>
        <p className="text-gray-300 leading-relaxed">
          Tómate un respiro. Antes de hablar, identifica qué aspectos de tu situación actual están bajo tu control. Respira profundamente y deja que el Manual te guíe a través de la Alquimia Espiritual para transmutar tu preocupación en propósito.
        </p>
      </div>
    </div>
  );
};

export default LiveStoicAssistant;
