import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Bot, User } from 'lucide-react';
import { generateChatResponse } from '../services/geminiService';
import { ChatMessage } from '../types';
import { SYSTEM_INSTRUCTION } from '../constants';
import LoadingSpinner from './LoadingSpinner';

const ChatAssistant: React.FC = () => {
    const [history, setHistory] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const chatEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [history]);

    const handleSubmit = useCallback(async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading) return;

        const newUserMessage: ChatMessage = { role: 'user', parts: [{ text: input }] };
        setHistory(prev => [...prev, newUserMessage]);
        setInput('');
        setIsLoading(true);

        try {
            const responseText = await generateChatResponse([...history, newUserMessage], input, SYSTEM_INSTRUCTION);
            const newModelMessage: ChatMessage = { role: 'model', parts: [{ text: responseText }] };
            setHistory(prev => [...prev, newModelMessage]);
        } catch (error) {
            console.error("Error generating chat response:", error);
            const errorMessage: ChatMessage = { role: 'model', parts: [{ text: "I'm sorry, I encountered an error. Please try again." }] };
            setHistory(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    }, [input, isLoading, history]);

    return (
        <div className="flex flex-col h-[70vh]">
            <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-brand-beige/50 rounded-lg">
                {history.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-center text-brand-charcoal/60">
                        <Bot size={48} className="mb-4 text-brand-gold" />
                        <p className="text-lg font-medium font-serif">AI Business Partner</p>
                        <p>How can I help you build your extraordinary business today?</p>
                    </div>
                )}
                {history.map((msg, index) => (
                    <div key={index} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        {msg.role === 'model' && <Bot className="w-8 h-8 text-brand-gold flex-shrink-0 mt-1" />}
                        <div className={`max-w-xl p-4 rounded-2xl ${msg.role === 'user' ? 'bg-brand-gold text-white rounded-br-none' : 'bg-white text-brand-charcoal rounded-bl-none shadow-sm'}`}>
                            <div className="prose prose-sm max-w-none whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: msg.parts[0].text.replace(/\n/g, '<br />') }} />
                        </div>
                        {msg.role === 'user' && <User className="w-8 h-8 text-gray-400 flex-shrink-0 mt-1" />}
                    </div>
                ))}
                {isLoading && (
                    <div className="flex justify-start">
                        <div className="flex gap-3">
                            <Bot className="w-8 h-8 text-brand-gold flex-shrink-0 mt-1" />
                            <div className="max-w-xl p-4 rounded-2xl bg-white">
                                <LoadingSpinner text="Thinking..." />
                            </div>
                        </div>
                    </div>
                )}
                <div ref={chatEndRef} />
            </div>
            <form onSubmit={handleSubmit} className="mt-4 flex items-center gap-2">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask me anything about your business..."
                    className="flex-1 p-3 border border-black/20 rounded-lg bg-white focus:ring-2 focus:ring-brand-gold focus:outline-none transition"
                    disabled={isLoading}
                />
                <button
                    type="submit"
                    className="px-6 py-3 bg-brand-charcoal text-white font-semibold rounded-lg hover:bg-black disabled:bg-gray-400 disabled:cursor-not-allowed transition"
                    disabled={isLoading || !input.trim()}
                >
                    Send
                </button>
            </form>
        </div>
    );
};

export default ChatAssistant;