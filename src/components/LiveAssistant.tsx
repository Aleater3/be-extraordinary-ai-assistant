import React, { useState, useRef, useCallback, useEffect } from 'react';
import { BrainCircuit, Mic, StopCircle, Volume2, User, Bot } from 'lucide-react';
import { GoogleGenAI, LiveServerMessage, Modality, Blob, LiveSession } from '@google/genai';
import { createGeminiAI, decode, encode, decodeAudioData } from '../services/geminiService';
import { SYSTEM_INSTRUCTION } from '../constants';

type TranscriptionEntry = {
    speaker: 'user' | 'model';
    text: string;
};

const LiveAssistant: React.FC = () => {
    const [isActive, setIsActive] = useState(false);
    const [isModelSpeaking, setIsModelSpeaking] = useState(false);
    const [transcriptionHistory, setTranscriptionHistory] = useState<TranscriptionEntry[]>([]);
    const [error, setError] = useState('');
    
    const sessionRef = useRef<LiveSession | null>(null);
    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const nextStartTimeRef = useRef(0);
    const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
    
    const currentInputTranscriptionRef = useRef('');
    const currentOutputTranscriptionRef = useRef('');

    const stopConversation = useCallback(() => {
        if (sessionRef.current) {
            sessionRef.current.close();
            sessionRef.current = null;
        }
        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach(track => track.stop());
            mediaStreamRef.current = null;
        }
        if (scriptProcessorRef.current) {
            scriptProcessorRef.current.disconnect();
            scriptProcessorRef.current = null;
        }
        sourcesRef.current.forEach(source => source.stop());
        sourcesRef.current.clear();
        nextStartTimeRef.current = 0;
        
        setIsActive(false);
        setIsModelSpeaking(false);
    }, []);

    const startConversation = useCallback(async () => {
        if (isActive) return;
        
        setError('');
        setTranscriptionHistory([]);
        currentInputTranscriptionRef.current = '';
        currentOutputTranscriptionRef.current = '';
        setIsActive(true);

        try {
            const ai = createGeminiAI();
            inputAudioContextRef.current = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
            outputAudioContextRef.current = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
            
            const sessionPromise = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                callbacks: {
                    onopen: async () => {
                        console.log('Session opened.');
                        mediaStreamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
                        const source = inputAudioContextRef.current!.createMediaStreamSource(mediaStreamRef.current);
                        scriptProcessorRef.current = inputAudioContextRef.current!.createScriptProcessor(4096, 1, 1);
                        
                        scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const l = inputData.length;
                            const int16 = new Int16Array(l);
                            for (let i = 0; i < l; i++) {
                                int16[i] = inputData[i] * 32768;
                            }
                            const pcmBlob: Blob = {
                                data: encode(new Uint8Array(int16.buffer)),
                                mimeType: 'audio/pcm;rate=16000',
                            };
                            sessionPromise.then((session) => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            });
                        };
                        source.connect(scriptProcessorRef.current);
                        scriptProcessorRef.current.connect(inputAudioContextRef.current!.destination);
                    },
                    onmessage: async (message: LiveServerMessage) => {
                        const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
                        if (base64Audio) {
                            setIsModelSpeaking(true);
                            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputAudioContextRef.current!.currentTime);
                            const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioContextRef.current!, 24000, 1);
                            const source = outputAudioContextRef.current!.createBufferSource();
                            source.buffer = audioBuffer;
                            source.connect(outputAudioContextRef.current!.destination);
                            
                            source.onended = () => {
                                sourcesRef.current.delete(source);
                                if(sourcesRef.current.size === 0) setIsModelSpeaking(false);
                            };
                            
                            source.start(nextStartTimeRef.current);
                            nextStartTimeRef.current += audioBuffer.duration;
                            sourcesRef.current.add(source);
                        }

                        if (message.serverContent?.interrupted) {
                            sourcesRef.current.forEach(source => source.stop());
                            sourcesRef.current.clear();
                            nextStartTimeRef.current = 0;
                            setIsModelSpeaking(false);
                        }

                         if (message.serverContent?.inputTranscription) {
                            currentInputTranscriptionRef.current += message.serverContent.inputTranscription.text;
                        }
                        if (message.serverContent?.outputTranscription) {
                            currentOutputTranscriptionRef.current += message.serverContent.outputTranscription.text;
                        }

                        if (message.serverContent?.turnComplete) {
                            const userInput = currentInputTranscriptionRef.current.trim();
                            const modelOutput = currentOutputTranscriptionRef.current.trim();
                            
                            setTranscriptionHistory(prev => {
                                let newHistory = [...prev];
                                if(userInput) newHistory.push({speaker: 'user', text: userInput});
                                if(modelOutput) newHistory.push({speaker: 'model', text: modelOutput});
                                return newHistory;
                            });
                            
                            currentInputTranscriptionRef.current = '';
                            currentOutputTranscriptionRef.current = '';
                        }
                    },
                    onerror: (e: ErrorEvent) => {
                        console.error('Session error:', e);
                        setError('A session error occurred. Please try again.');
                        stopConversation();
                    },
                    onclose: (e: CloseEvent) => {
                        console.log('Session closed.');
                        stopConversation();
                    },
                },
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
                    systemInstruction: SYSTEM_INSTRUCTION,
                    inputAudioTranscription: {},
                    outputAudioTranscription: {},
                },
            });
            sessionRef.current = await sessionPromise;
        } catch (err) {
            console.error('Failed to start conversation:', err);
            setError('Could not start the conversation. Please check permissions and try again.');
            stopConversation();
        }
    }, [isActive, stopConversation]);

    useEffect(() => {
        return () => stopConversation(); // Cleanup on unmount
    }, [stopConversation]);

    return (
        <div className="flex flex-col items-center space-y-6">
            <div className={`relative w-48 h-48 rounded-full flex items-center justify-center transition-all duration-300 ${isActive ? 'bg-brand-gold/10' : 'bg-black/5'}`}>
                {isModelSpeaking && <div className="absolute inset-0 rounded-full bg-green-400/50 animate-pulse"></div>}
                <BrainCircuit className={`w-24 h-24 transition-colors duration-300 ${isActive ? 'text-brand-gold' : 'text-gray-400'}`} />
            </div>

            <button
                onClick={isActive ? stopConversation : startConversation}
                className={`inline-flex items-center justify-center px-8 py-4 text-white font-semibold rounded-full shadow-lg transition-all transform hover:scale-105 w-64 ${isActive ? 'bg-red-600 hover:bg-red-700' : 'bg-brand-charcoal hover:bg-black'}`}
            >
                {isActive ? <><StopCircle className="w-6 h-6 mr-2" /> Stop Conversation</> : <><Mic className="w-6 h-6 mr-2" /> Start Conversation</>}
            </button>
            
            {error && <p className="text-red-500 text-sm text-center">{error}</p>}
            
            <div className="w-full max-w-2xl h-64 bg-brand-beige/50 border border-black/10 rounded-lg p-4 overflow-y-auto space-y-4">
                {transcriptionHistory.length === 0 && !isActive &&
                    <div className="flex flex-col items-center justify-center h-full text-brand-charcoal/50">
                        <p>Conversation transcript will appear here.</p>
                    </div>
                }
                {isActive && transcriptionHistory.length === 0 &&
                    <div className="flex flex-col items-center justify-center h-full text-green-600 animate-pulse">
                        <p>Listening...</p>
                    </div>
                }
                {transcriptionHistory.map((entry, index) => (
                    <div key={index} className={`flex items-start gap-3 ${entry.speaker === 'user' ? 'justify-end' : ''}`}>
                        {entry.speaker === 'model' && <Bot className="w-6 h-6 text-brand-gold flex-shrink-0 mt-1" />}
                        <p className={`p-3 rounded-lg max-w-md ${entry.speaker === 'user' ? 'bg-brand-gold/20' : 'bg-black/5'}`}>
                            {entry.text}
                        </p>
                        {entry.speaker === 'user' && <User className="w-6 h-6 text-brand-charcoal/70 flex-shrink-0 mt-1" />}
                    </div>
                ))}
            </div>
        </div>
    );
};

export default LiveAssistant;