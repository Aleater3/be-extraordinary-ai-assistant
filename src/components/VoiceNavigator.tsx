import React, { useState, useEffect, useCallback } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { Feature } from '../types';

interface VoiceNavigatorProps {
    features: Feature[];
    onNavigate: (feature: Feature) => void;
    onBack: () => void;
}

const VoiceNavigator: React.FC<VoiceNavigatorProps> = ({ features, onNavigate, onBack }) => {
    const [isListening, setIsListening] = useState(false);
    const [isAvailable, setIsAvailable] = useState(false);
    const recognitionRef = React.useRef<SpeechRecognition | null>(null);

    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            setIsAvailable(true);
            const recognition = new SpeechRecognition();
            recognition.continuous = false;
            recognition.lang = 'en-US';
            recognition.interimResults = false;
            recognition.maxAlternatives = 1;
            recognitionRef.current = recognition;
        } else {
            console.log('Speech Recognition Not Available');
            setIsAvailable(false);
        }
    }, []);

    const processCommand = useCallback((command: string) => {
        const lowerCaseCommand = command.toLowerCase().trim();
        console.log("Voice command received:", lowerCaseCommand);

        if (lowerCaseCommand.includes('go back') || lowerCaseCommand.includes('back to tools')) {
            onBack();
            return;
        }

        if (lowerCaseCommand.startsWith('go to') || lowerCaseCommand.startsWith('open')) {
            const featureName = lowerCaseCommand.replace('go to', '').replace('open', '').trim();
            const targetFeature = features.find(f => f.title.toLowerCase().includes(featureName));
            if (targetFeature) {
                onNavigate(targetFeature);
            } else {
                console.log(`Feature not found for command: "${featureName}"`);
            }
        }
    }, [features, onNavigate, onBack]);

    const toggleListening = () => {
        if (!recognitionRef.current) return;

        if (isListening) {
            recognitionRef.current.stop();
            setIsListening(false);
        } else {
            recognitionRef.current.start();
        }
    };

    useEffect(() => {
        const recognition = recognitionRef.current;
        if (!recognition) return;

        recognition.onstart = () => {
            setIsListening(true);
        };

        recognition.onend = () => {
            setIsListening(false);
        };

        recognition.onerror = (event) => {
            console.error('Speech recognition error', event.error);
            setIsListening(false);
        };

        recognition.onresult = (event) => {
            const command = event.results[event.results.length - 1][0].transcript;
            processCommand(command);
        };
    }, [processCommand]);

    if (!isAvailable) {
        return null;
    }

    return (
        <div className="fixed bottom-6 right-6 z-50">
            <button
                onClick={toggleListening}
                className={`w-16 h-16 rounded-full text-white flex items-center justify-center shadow-lg transition-all duration-300 transform hover:scale-110 focus:outline-none focus:ring-4 focus:ring-brand-gold/50 ${isListening ? 'bg-red-600 animate-pulse' : 'bg-brand-gold-dark'}`}
                aria-label={isListening ? "Stop listening" : "Start listening for voice commands"}
            >
                {isListening ? <MicOff size={28} /> : <Mic size={28} />}
            </button>
             {isListening && <div className="absolute inset-0 -z-10 bg-brand-gold/50 rounded-full animate-ping"></div>}
        </div>
    );
};

// Add SpeechRecognition to window type
// Fix: Add SpeechRecognition types to fix TypeScript error.
declare global {
    interface SpeechRecognitionErrorEvent extends Event {
        error: string;
    }

    interface SpeechRecognitionEvent extends Event {
        results: SpeechRecognitionResultList;
    }

    interface SpeechRecognitionResultList {
        [index: number]: SpeechRecognitionResult;
        length: number;
    }

    interface SpeechRecognitionResult {
        [index: number]: SpeechRecognitionAlternative;
        length: number;
    }

    interface SpeechRecognitionAlternative {
        transcript: string;
    }

    interface SpeechRecognition extends EventTarget {
        continuous: boolean;
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        start(): void;
        stop(): void;
        onstart: () => void;
        onend: () => void;
        onerror: (event: SpeechRecognitionErrorEvent) => void;
        onresult: (event: SpeechRecognitionEvent) => void;
    }

    interface Window {
        SpeechRecognition: new () => SpeechRecognition;
        webkitSpeechRecognition: new () => SpeechRecognition;
    }
}

export default VoiceNavigator;
