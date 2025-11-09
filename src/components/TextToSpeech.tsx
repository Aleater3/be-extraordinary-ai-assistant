import React, { useState, useCallback, useRef } from 'react';
import { Volume2, Play } from 'lucide-react';
import { generateSpeech, decode, decodeAudioData } from '../services/geminiService';
import LoadingSpinner from './LoadingSpinner';

const TextToSpeech: React.FC = () => {
    const [text, setText] = useState('My mission is simple: to help the idea-rich, action-poor visionary turn their brilliance into a profitable, sustainable business.');
    const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const audioContextRef = useRef<AudioContext | null>(null);

    const handleGenerateSpeech = useCallback(async () => {
        if (!text.trim()) {
            setError('Please enter some text to generate speech.');
            return;
        }
        setIsLoading(true);
        setError('');
        setAudioBuffer(null);

        try {
            const base64Audio = await generateSpeech(text);
            if (!audioContextRef.current) {
                audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
            }
            const decodedData = decode(base64Audio);
            const buffer = await decodeAudioData(decodedData, audioContextRef.current, 24000, 1);
            setAudioBuffer(buffer);
        } catch (err) {
            console.error('Error generating speech:', err);
            setError('Failed to generate speech. Please try again.');
        } finally {
            setIsLoading(false);
        }
    }, [text]);

    const handlePlayAudio = () => {
        if (!audioBuffer || !audioContextRef.current) return;

        if (audioContextRef.current.state === 'suspended') {
            audioContextRef.current.resume();
        }

        const source = audioContextRef.current.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContextRef.current.destination);
        source.start();
    };

    return (
        <div className="space-y-6">
            <div>
                <label htmlFor="tts-text" className="block text-sm font-medium text-brand-charcoal/80">
                    Text to Convert
                </label>
                <textarea
                    id="tts-text"
                    rows={5}
                    className="mt-1 block w-full p-2 border border-black/20 rounded-md shadow-sm focus:ring-brand-gold focus:border-brand-gold bg-white"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                />
            </div>

            <button
                onClick={handleGenerateSpeech}
                disabled={isLoading || !text.trim()}
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-brand-charcoal hover:bg-black focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-gold disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
                {isLoading ? 'Generating...' : (
                    <>
                        <Volume2 className="w-5 h-5 mr-2" />
                        Generate Audio with Be's Voice
                    </>
                )}
            </button>

            {error && <p className="text-red-500 text-sm text-center">{error}</p>}

            {isLoading && <LoadingSpinner text="Generating audio..."/>}
            
            {audioBuffer && (
                <div className="mt-6 p-4 bg-green-50 rounded-lg text-center">
                    <h3 className="text-lg font-semibold mb-3 text-brand-charcoal font-serif">Generated Audio</h3>
                    <button 
                        onClick={handlePlayAudio}
                        className="inline-flex items-center justify-center px-6 py-3 bg-green-600 text-white font-semibold rounded-lg shadow-md hover:bg-green-700 transition"
                    >
                        <Play className="w-5 h-5 mr-2" />
                        Play Audio
                    </button>
                </div>
            )}
        </div>
    );
};

export default TextToSpeech;