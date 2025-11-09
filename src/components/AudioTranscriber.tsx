import React, { useState, useRef, useCallback } from 'react';
import { Mic, StopCircle, CornerDownLeft } from 'lucide-react';
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { createGeminiAI, fileToBase64 } from '../services/geminiService';
import LoadingSpinner from './LoadingSpinner';

const AudioTranscriber: React.FC = () => {
    const [isRecording, setIsRecording] = useState(false);
    const [transcription, setTranscription] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);

    const handleStartRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorderRef.current = new MediaRecorder(stream);
            mediaRecorderRef.current.ondataavailable = (event) => {
                audioChunksRef.current.push(event.data);
            };
            mediaRecorderRef.current.onstop = handleTranscribe;
            audioChunksRef.current = [];
            mediaRecorderRef.current.start();
            setIsRecording(true);
            setTranscription('');
            setError('');
        } catch (err) {
            console.error("Error accessing microphone:", err);
            setError("Could not access microphone. Please check your browser permissions.");
        }
    };

    const handleStopRecording = () => {
        if (mediaRecorderRef.current) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            setIsLoading(true);
        }
    };

    const handleTranscribe = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const audioFile = new File([audioBlob], "recording.webm", { type: "audio/webm" });
        if(audioFile.size === 0) {
            setError("Recording was empty. Please try again.");
            setIsLoading(false);
            return;
        };

        try {
            const ai = createGeminiAI();
            const model = 'gemini-2.5-flash';
            const audioBase64 = await fileToBase64(audioFile);

            const audioPart = {
                inlineData: {
                    mimeType: audioFile.type,
                    data: audioBase64,
                },
            };

            // Fix: For a single-turn, multi-part request, the 'contents' property should be an object, not an array.
            const response: GenerateContentResponse = await ai.models.generateContent({
                model,
                contents: { parts: [audioPart, { text: "Transcribe this audio." }] }
            });
            
            setTranscription(response.text);
        } catch (err) {
            console.error("Error transcribing audio:", err);
            setError("Failed to transcribe audio. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleCopyToClipboard = () => {
        navigator.clipboard.writeText(transcription);
    };

    return (
        <div className="text-center space-y-6">
            <h3 className="text-lg font-medium text-brand-charcoal/80">Record your voice to get a live transcription.</h3>
            
            {!isRecording ? (
                <button
                    onClick={handleStartRecording}
                    className="inline-flex items-center justify-center px-8 py-4 bg-green-600 text-white font-semibold rounded-full shadow-lg hover:bg-green-700 transition-transform transform hover:scale-105"
                >
                    <Mic className="w-6 h-6 mr-2" />
                    Start Recording
                </button>
            ) : (
                <button
                    onClick={handleStopRecording}
                    className="inline-flex items-center justify-center px-8 py-4 bg-red-600 text-white font-semibold rounded-full shadow-lg hover:bg-red-700 transition-transform transform hover:scale-105 animate-pulse"
                >
                    <StopCircle className="w-6 h-6 mr-2" />
                    Stop Recording
                </button>
            )}

            {error && <p className="text-red-500 text-sm">{error}</p>}

            {isLoading && <LoadingSpinner text="Transcribing your audio..."/>}
            
            {transcription && (
                <div className="mt-6 p-4 bg-brand-beige/60 border border-brand-gold/20 rounded-lg text-left">
                    <h4 className="font-semibold flex justify-between items-center font-serif">
                        <span>Transcription</span>
                        <button onClick={handleCopyToClipboard} className="text-sm text-brand-gold-dark hover:underline">Copy</button>
                    </h4>
                    <p className="mt-2 text-brand-charcoal/90 whitespace-pre-wrap">{transcription}</p>
                </div>
            )}

            {!transcription && !isLoading && (
                 <div className="mt-6 p-4 text-brand-charcoal/50">
                    <p>Your transcription will appear here.</p>
                </div>
            )}
        </div>
    );
};

export default AudioTranscriber;