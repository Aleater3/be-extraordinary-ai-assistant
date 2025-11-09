import React from 'react';

const LoadingSpinner: React.FC<{ text?: string }> = ({ text = "Thinking..." }) => {
  return (
    <div className="flex flex-col items-center justify-center gap-4 my-4">
      <div className="w-10 h-10 border-4 border-t-brand-gold border-gray-200 dark:border-brand-charcoal/20 rounded-full animate-spin"></div>
      {text && <p className="text-brand-charcoal/60">{text}</p>}
    </div>
  );
};

export default LoadingSpinner;