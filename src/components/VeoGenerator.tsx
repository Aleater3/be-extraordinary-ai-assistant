import React, { useState, useCallback, useEffect } from 'react';
import { Upload, Film, Image as ImageIcon, AlertTriangle } from 'lucide-react';
import { generateVideoFromImage, pollVideoOperation, createGeminiAI } from '../services/geminiService';
import { Operation, VideosOperationResponse } from '@google/genai';
import LoadingSpinner from './LoadingSpinner';

const POLLING_INTERVAL = 10000; // 10 seconds

const VeoGenerator: React.FC = () => {
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [prompt, setPrompt] = useState('An inspiring and abstract animation of this image, representing creativity and transformation.');
    const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
    const [videoUrl, setVideoUrl] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState('');
    const [error, setError] = useState('');
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [apiKeySelected, setApiKeySelected] = useState(false);
    
    const checkApiKey = useCallback(async () => {
        try {
            if (window.aistudio && await window.aistudio.hasSelectedApiKey()) {
                setApiKeySelected(true);
            } else {
                setApiKeySelected(false);
            }
        } catch (e) {
            console.warn('aistudio API not available.');
            setApiKeySelected(false); // Fallback for environments without the API
        }
    }, []);

    useEffect(() => {
        checkApiKey();
    }, [checkApiKey]);

    const handleSelectKey = async () => {
        try {
            await window.aistudio.openSelectKey();
            // Assume success after dialog opens to avoid race conditions
            setApiKeySelected(true); 
        } catch (e) {
            setError("Could not open API key selection dialog.");
        }
    };
    
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setImageFile(file);
            const imageUrl = URL.createObjectURL(file);
            setImagePreview(imageUrl);
            setVideoUrl(null);
            setError('');
        }
    };

    const pollOperation = useCallback(async (operation: Operation<VideosOperationResponse>) => {
        let currentOperation = operation;
        while (!currentOperation.done) {
            setLoadingMessage('Processing video... please wait.');
            await new Promise(resolve => setTimeout(resolve, POLLING_INTERVAL));
            try {
                currentOperation = await pollVideoOperation(currentOperation);
            } catch(err: any) {
                 if (err.message?.includes("Requested entity was not found")) {
                    setError("API Key error. Please re-select your API key and try again.");
                    setApiKeySelected(false);
                    setIsLoading(false);
                    return null;
                }
                throw err;
            }
        }
        return currentOperation;
    }, []);

    const handleGenerate = useCallback(async () => {
        if (!imageFile || !prompt) {
            setError('Please upload an image and provide a prompt.');
            return;
        }
        setIsLoading(true);
        setError('');
        setVideoUrl(null);
        setLoadingMessage('Starting video generation...');
        try {
            const initialOperation = await generateVideoFromImage(imageFile, prompt, aspectRatio);
            
            const finalOperation = await pollOperation(initialOperation);

            if (finalOperation?.done && finalOperation.response) {
                setLoadingMessage('Fetching generated video...');
                const downloadLink = finalOperation.response.generatedVideos?.[0]?.video?.uri;
                if (downloadLink) {
                    const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
                    const blob = await response.blob();
                    const url = URL.createObjectURL(blob);
                    setVideoUrl(url);
                } else {
                    throw new Error("Video URI not found in API response.");
                }
            } else if (finalOperation) { // If it finished polling but has no response
                 throw new Error("Video generation completed but no video was returned.");
            }
        } catch (err) {
            console.error("Error generating video:", err);
            if (!error) { // Don't overwrite specific API key error
               setError(`Video generation failed. Please try again. Error: ${err instanceof Error ? err.message : String(err)}`);
            }
        } finally {
            setIsLoading(false);
            setLoadingMessage('');
        }
    }, [imageFile, prompt, aspectRatio, pollOperation, error]);
    
    if (!apiKeySelected) {
        return (
            <div className="text-center p-6 bg-amber-50 rounded-lg">
                <AlertTriangle className="mx-auto h-12 w-12 text-amber-500 mb-4" />
                <h3 className="text-lg font-semibold mb-2 font-serif text-brand-charcoal">API Key Required</h3>
                <p className="text-amber-800 mb-4">
                    Video generation with Veo requires a user-selected API key. Please enable billing on your project.
                </p>
                <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-sm text-brand-gold-dark hover:underline mb-6 block">
                    Learn more about billing
                </a>
                <button
                    onClick={handleSelectKey}
                    className="px-6 py-2 bg-brand-charcoal text-white font-semibold rounded-lg hover:bg-black"
                >
                    Select API Key
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div>
                 <label className="block text-sm font-medium text-brand-charcoal/80 mb-2">Upload Starting Image</label>
                 <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-brand-gold/30 border-dashed rounded-md">
                    <div className="space-y-1 text-center">
                        <ImageIcon className="mx-auto h-12 w-12 text-brand-charcoal/40" />
                         <div className="flex text-sm text-brand-charcoal/70">
                             <label htmlFor="image-upload" className="relative cursor-pointer bg-transparent rounded-md font-medium text-brand-gold-dark hover:text-brand-gold">
                                 <span>Upload an image</span>
                                 <input id="image-upload" name="image-upload" type="file" className="sr-only" accept="image/*" onChange={handleFileChange} />
                             </label>
                         </div>
                         <p className="text-xs text-brand-charcoal/50">PNG, JPG, GIF up to 10MB</p>
                    </div>
                </div>
            </div>

            {imagePreview && <div className="p-2 border border-brand-gold/20 rounded-lg bg-brand-beige/50"><img src={imagePreview} alt="Preview" className="w-full max-w-xs mx-auto rounded-md" /></div>}

            <div>
                <label htmlFor="prompt-veo" className="block text-sm font-medium text-brand-charcoal/80">Video Prompt</label>
                <textarea id="prompt-veo" rows={3} className="mt-1 block w-full p-2 border border-black/20 rounded-md bg-white focus:ring-brand-gold focus:border-brand-gold" value={prompt} onChange={(e) => setPrompt(e.target.value)} />
            </div>

            <div>
                <span className="block text-sm font-medium text-brand-charcoal/80">Aspect Ratio</span>
                <div className="mt-2 flex gap-4">
                    <label className="inline-flex items-center"><input type="radio" className="form-radio text-brand-gold focus:ring-brand-gold" name="aspectRatio" value="16:9" checked={aspectRatio === '16:9'} onChange={() => setAspectRatio('16:9')} /> <span className="ml-2">16:9 (Landscape)</span></label>
                    <label className="inline-flex items-center"><input type="radio" className="form-radio text-brand-gold focus:ring-brand-gold" name="aspectRatio" value="9:16" checked={aspectRatio === '9:16'} onChange={() => setAspectRatio('9:16')} /> <span className="ml-2">9:16 (Portrait)</span></label>
                </div>
            </div>
            
            <button onClick={handleGenerate} disabled={!imageFile || isLoading} className="w-full flex justify-center py-3 px-4 rounded-md text-white bg-brand-charcoal hover:bg-black disabled:bg-gray-400">
                {isLoading ? 'Generating...' : 'Generate Video'}
            </button>
            {error && <p className="text-red-500 text-sm text-center">{error}</p>}
            
            {isLoading && <LoadingSpinner text={loadingMessage} />}
            
            {videoUrl && (
                <div className="mt-6">
                    <h3 className="text-lg font-semibold text-center mb-3 font-serif">Generated Video</h3>
                    <video controls src={videoUrl} className={`w-full rounded-lg shadow-lg ${aspectRatio === '16:9' ? 'aspect-video' : 'aspect-[9/16] max-w-sm mx-auto'}`} />
                </div>
            )}
        </div>
    );
};

export default VeoGenerator;