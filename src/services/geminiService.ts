
import { GoogleGenAI, GenerateContentResponse, Content, Part, Modality, Type, Operation, VideosOperationResponse, LiveSession } from "@google/genai";
import { ChatMessage } from '../types';

export const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve((reader.result as string).split(',')[1]);
        reader.onerror = (error) => reject(error);
    });
};

export const createGeminiAI = () => {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable not set");
    }
    return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const generateChatResponse = async (history: ChatMessage[], newMessage: string, systemInstruction: string): Promise<string> => {
    const ai = createGeminiAI();
    const model = 'gemini-2.5-pro';
    
    const contents: Content[] = history.map(msg => ({
        role: msg.role,
        parts: msg.parts
    }));
    contents.push({ role: 'user', parts: [{ text: newMessage }]});

    const response: GenerateContentResponse = await ai.models.generateContent({
        model: model,
        contents: contents,
        config: {
            systemInstruction: systemInstruction,
        }
    });

    return response.text;
};

export const analyzeVideo = async (videoFile: File, prompt: string): Promise<string> => {
    const ai = createGeminiAI();
    const model = 'gemini-2.5-pro';
    const videoBase64 = await fileToBase64(videoFile);

    const videoPart: Part = {
        inlineData: {
            mimeType: videoFile.type,
            data: videoBase64,
        },
    };

    const textPart: Part = {
        text: prompt,
    };

    const response: GenerateContentResponse = await ai.models.generateContent({
        model: model,
        contents: { parts: [textPart, videoPart] }
    });
    
    return response.text;
};

export const generateSpeech = async (text: string): Promise<string> => {
    const ai = createGeminiAI();
    const model = 'gemini-2.5-flash-preview-tts';

    const response = await ai.models.generateContent({
        model,
        contents: [{ parts: [{ text: `Say with a professional and encouraging tone: ${text}` }] }],
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: 'Kore' },
                },
            },
        },
    });
    
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
        throw new Error("No audio data received from API.");
    }
    return base64Audio;
};

export const generateVideoFromImage = async (imageFile: File, prompt: string, aspectRatio: '16:9' | '9:16'): Promise<Operation<VideosOperationResponse>> => {
    const ai = createGeminiAI();
    const model = 'veo-3.1-fast-generate-preview';
    const imageBase64 = await fileToBase64(imageFile);

    let operation = await ai.models.generateVideos({
        model,
        prompt,
        image: {
            imageBytes: imageBase64,
            mimeType: imageFile.type,
        },
        config: {
            numberOfVideos: 1,
            resolution: '720p',
            aspectRatio: aspectRatio
        }
    });
    return operation;
};

export const pollVideoOperation = async (operation: Operation<VideosOperationResponse>): Promise<Operation<VideosOperationResponse>> => {
    const ai = createGeminiAI();
    return await ai.operations.getVideosOperation({ operation: operation });
};


export const getGroundedResponse = async (prompt: string): Promise<{text: string; sources: any[]}> => {
    const ai = createGeminiAI();
    const model = 'gemini-2.5-flash';

    const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
            tools: [{ googleSearch: {} }],
        },
    });

    const text = response.text;
    const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    
    return { text, sources };
};

// Utilities for Live API Audio
export const decode = (base64: string): Uint8Array => {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}

export const encode = (bytes: Uint8Array): string => {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

export const decodeAudioData = async (
    data: Uint8Array,
    ctx: AudioContext,
    sampleRate: number,
    numChannels: number,
): Promise<AudioBuffer> => {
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
}
