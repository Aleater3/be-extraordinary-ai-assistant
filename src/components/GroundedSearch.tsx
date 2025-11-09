import React, { useState, useCallback } from 'react';
import { Search, Link as LinkIcon } from 'lucide-react';
import { getGroundedResponse } from '../services/geminiService';
import LoadingSpinner from './LoadingSpinner';

interface Source {
    web?: {
        uri: string;
        title: string;
    }
}

const GroundedSearch: React.FC = () => {
    const [prompt, setPrompt] = useState('What are the latest marketing trends for creative entrepreneurs in 2024?');
    const [result, setResult] = useState<{text: string; sources: Source[] } | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSearch = useCallback(async () => {
        if (!prompt.trim()) {
            setError('Please enter a research question.');
            return;
        }
        setIsLoading(true);
        setError('');
        setResult(null);

        try {
            const response = await getGroundedResponse(prompt);
            setResult(response);
        } catch (err) {
            console.error('Error with grounded search:', err);
            setError('Failed to get a grounded response. Please try again.');
        } finally {
            setIsLoading(false);
        }
    }, [prompt]);

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-2">
                <input
                    type="text"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Ask a research question..."
                    className="flex-1 p-3 border border-black/20 rounded-lg bg-white focus:ring-2 focus:ring-brand-gold focus:outline-none transition"
                    disabled={isLoading}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                />
                <button
                    onClick={handleSearch}
                    disabled={isLoading || !prompt.trim()}
                    className="p-3 bg-brand-charcoal text-white font-semibold rounded-lg hover:bg-black disabled:bg-gray-400 disabled:cursor-not-allowed transition"
                >
                    <Search className="w-6 h-6" />
                </button>
            </div>
            
            {error && <p className="text-red-500 text-sm text-center">{error}</p>}

            {isLoading && <LoadingSpinner text="Researching with Google Search..."/>}

            {result && (
                <div className="mt-6 p-4 bg-brand-gold/10 rounded-lg">
                    <h3 className="text-lg font-semibold mb-2 font-serif">Research Summary</h3>
                    <div className="prose prose-sm max-w-none whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: result.text.replace(/\n/g, '<br />') }}></div>
                    
                    {result.sources && result.sources.length > 0 && (
                        <div className="mt-6">
                            <h4 className="font-semibold text-md mb-2 font-serif">Sources:</h4>
                            <ul className="space-y-2">
                                {result.sources.map((source, index) => source.web && (
                                    <li key={index} className="flex items-start gap-2 text-sm">
                                        <LinkIcon className="w-4 h-4 text-brand-charcoal/50 flex-shrink-0 mt-1"/>
                                        <a href={source.web.uri} target="_blank" rel="noopener noreferrer" className="text-brand-gold-dark hover:underline break-all">
                                            {source.web.title || source.web.uri}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default GroundedSearch;