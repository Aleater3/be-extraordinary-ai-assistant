import React, { useState, useCallback } from 'react';
import { Upload, FileVideo, Lightbulb } from 'lucide-react';
import { analyzeVideo, fileToBase64 } from '../services/geminiService';
import LoadingSpinner from './LoadingSpinner';

const VideoAnalyzer: React.FC = () => {
    const [videoFile, setVideoFile] = useState<File | null>(null);
    const [prompt, setPrompt] = useState('Summarize this video and identify key takeaways for a creative entrepreneur.');
    const [analysis, setAnalysis] =useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [videoPreview, setVideoPreview] = useState<string | null>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 50 * 1024 * 1024) { // 50MB limit
                 setError('File is too large. Please upload a video under 50MB.');
                 return;
            }
            setVideoFile(file);
            const videoUrl = URL.createObjectURL(file);
            setVideoPreview(videoUrl);
            setAnalysis('');
            setError('');
        }
    };

    const handleAnalyze = useCallback(async () => {
        if (!videoFile || !prompt) {
            setError('Please upload a video and provide a prompt.');
            return;
        }
        setIsLoading(true);
        setError('');
        setAnalysis('');
        try {
            const result = await analyzeVideo(videoFile, prompt);
            setAnalysis(result);
        } catch (err) {
            console.error("Error analyzing video:", err);
            setError('Failed to analyze the video. Please try again.');
        } finally {
            setIsLoading(false);
        }
    }, [videoFile, prompt]);

    return (
        <div className="space-y-6">
            <div>
                <label htmlFor="video-upload" className="block text-sm font-medium text-brand-charcoal/80 mb-2">
                    Upload Video
                </label>
                <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-brand-gold/30 border-dashed rounded-md">
                    <div className="space-y-1 text-center">
                        <FileVideo className="mx-auto h-12 w-12 text-brand-charcoal/40" />
                        <div className="flex text-sm text-brand-charcoal/70">
                            <label htmlFor="video-upload" className="relative cursor-pointer bg-transparent rounded-md font-medium text-brand-gold-dark hover:text-brand-gold focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-brand-gold">
                                <span>Upload a file</span>
                                <input id="video-upload" name="video-upload" type="file" className="sr-only" accept="video/*" onChange={handleFileChange} />
                            </label>
                            <p className="pl-1">or drag and drop</p>
                        </div>
                        <p className="text-xs text-brand-charcoal/50">MP4, MOV, WEBM up to 50MB</p>
                    </div>
                </div>
            </div>

            {videoPreview && videoFile && (
                <div className="p-4 border border-brand-gold/20 rounded-lg bg-brand-beige/50">
                    <h3 className="font-semibold mb-2">Video Preview:</h3>
                    <p className="text-sm text-brand-charcoal/70 mb-2">{videoFile.name}</p>
                    <video controls src={videoPreview} className="w-full max-w-md mx-auto rounded-lg" />
                </div>
            )}

            <div>
                <label htmlFor="prompt" className="block text-sm font-medium text-brand-charcoal/80">
                    Analysis Prompt
                </label>
                <textarea
                    id="prompt"
                    rows={3}
                    className="mt-1 block w-full p-2 border border-black/20 rounded-md shadow-sm focus:ring-brand-gold focus:border-brand-gold bg-white"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                />
            </div>
            
            <button
                onClick={handleAnalyze}
                disabled={!videoFile || isLoading}
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-brand-charcoal hover:bg-black focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-gold disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
                {isLoading ? 'Analyzing...' : 'Analyze Video'}
            </button>

            {error && <p className="text-red-500 text-sm">{error}</p>}
            
            {isLoading && <LoadingSpinner text="Analyzing video, this may take a moment..."/>}

            {analysis && (
                <div className="mt-6 p-4 bg-brand-gold/10 rounded-lg">
                    <h3 className="text-lg font-semibold flex items-center gap-2 font-serif"><Lightbulb /> Analysis Results</h3>
                    <div className="mt-2 prose prose-sm max-w-none whitespace-pre-wrap">{analysis}</div>
                </div>
            )}
        </div>
    );
};

export default VideoAnalyzer;