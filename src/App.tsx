import React, { useState, useCallback } from 'react';
import { Feature, FeatureType } from './types';
import { FEATURES } from './constants';
import { BrainCircuit, Clapperboard, AudioLines, Sparkles, Video, BotMessageSquare, Search } from 'lucide-react';
import ChatAssistant from './components/ChatAssistant';
import VideoAnalyzer from './components/VideoAnalyzer';
import AudioTranscriber from './components/AudioTranscriber';
import TextToSpeech from './components/TextToSpeech';
import VeoGenerator from './components/VeoGenerator';
import LiveAssistant from './components/LiveAssistant';
import GroundedSearch from './components/GroundedSearch';
import VoiceNavigator from './components/VoiceNavigator';

const featureComponents: Record<FeatureType, React.FC> = {
  [FeatureType.CHAT]: ChatAssistant,
  [FeatureType.VIDEO_ANALYSIS]: VideoAnalyzer,
  [FeatureType.AUDIO_TRANSCRIPTION]: AudioTranscriber,
  [FeatureType.TTS]: TextToSpeech,
  [FeatureType.VEO]: VeoGenerator,
  [FeatureType.LIVE]: LiveAssistant,
  [FeatureType.SEARCH]: GroundedSearch,
};

const featureIcons: Record<FeatureType, React.ElementType> = {
    [FeatureType.CHAT]: BotMessageSquare,
    [FeatureType.VIDEO_ANALYSIS]: Clapperboard,
    [FeatureType.AUDIO_TRANSCRIPTION]: AudioLines,
    [FeatureType.TTS]: Sparkles,
    [FeatureType.VEO]: Video,
    [FeatureType.LIVE]: BrainCircuit,
    [FeatureType.SEARCH]: Search,
};

const App: React.FC = () => {
  const [activeFeature, setActiveFeature] = useState<Feature | null>(null);

  const handleFeatureSelect = useCallback((feature: Feature) => {
    setActiveFeature(feature);
  }, []);

  const handleBack = useCallback(() => {
    setActiveFeature(null);
  }, []);

  const ActiveComponent = activeFeature ? featureComponents[activeFeature.id] : null;

  return (
    <div className="min-h-screen bg-brand-beige text-brand-charcoal font-sans">
      <header className="bg-brand-beige/80 backdrop-blur-sm border-b border-brand-gold/20 sticky top-0 z-10 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
            <h1 className="text-xl md:text-2xl font-serif font-bold text-brand-charcoal">
              Be<span className="text-brand-gold">Extraordinary</span> AI Assistant
            </h1>
        </div>
        {activeFeature && (
            <button
                onClick={handleBack}
                className="px-4 py-2 text-sm font-medium text-white bg-brand-charcoal rounded-lg hover:bg-black focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-gold transition-all"
            >
                Back to Tools
            </button>
        )}
      </header>

      <main className="p-4 md:p-8">
        {!activeFeature ? (
          <div>
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-serif font-extrabold mb-2">Welcome, Coach!</h2>
              <p className="text-lg text-brand-charcoal/70 max-w-2xl mx-auto">
                Your AI-powered partner in transforming creative entrepreneurs. Select a tool or use your voice to begin.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {FEATURES.map((feature) => {
                const Icon = featureIcons[feature.id];
                return (
                  <div
                    key={feature.id}
                    onClick={() => handleFeatureSelect(feature)}
                    className="bg-white/50 p-6 rounded-xl shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer border border-black/10 hover:border-brand-gold"
                  >
                    <div className="flex items-center gap-4 mb-3">
                        <div className="bg-brand-gold/10 p-3 rounded-full">
                            <Icon className="h-6 w-6 text-brand-gold-dark" />
                        </div>
                        <h3 className="text-xl font-semibold font-serif">{feature.title}</h3>
                    </div>
                    <p className="text-brand-charcoal/70 text-sm">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div>
            <div className="mb-6">
                <h2 className="text-3xl font-bold font-serif text-brand-charcoal">{activeFeature.title}</h2>
                <p className="text-brand-charcoal/60 mt-1">{activeFeature.description}</p>
            </div>
            <div className="bg-white/60 p-4 sm:p-6 md:p-8 rounded-2xl shadow-md border border-black/10">
                {ActiveComponent && <ActiveComponent />}
            </div>
          </div>
        )}
      </main>

      <footer className="text-center p-6 text-sm text-brand-charcoal/50">
        © {new Date().getFullYear()} be-extraordinary.site | AI Assistant
      </footer>
      <VoiceNavigator 
        features={FEATURES}
        onNavigate={handleFeatureSelect}
        onBack={handleBack}
      />
    </div>
  );
};

export default App;
