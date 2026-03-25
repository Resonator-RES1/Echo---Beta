import React from 'react';
import { FeedbackDepth } from '../../../types';

export const DEPTH_CONFIG: Record<FeedbackDepth, { label: string; temperature: number }> = {
  casual: { label: 'Casual Polish', temperature: 0.3 },
  balanced: { label: 'Balanced Polish', temperature: 0.7 },
  'in-depth': { label: 'In-depth Polish', temperature: 0.9 },
};

interface PolishDepthSelectorProps {
    feedbackDepth: FeedbackDepth;
    setFeedbackDepth: (depth: FeedbackDepth) => void;
}

export const PolishDepthSelector: React.FC<PolishDepthSelectorProps> = React.memo(({ 
    feedbackDepth, setFeedbackDepth 
}) => {
    return (
        <div>
            <label htmlFor="feedback-depth" className="block text-sm font-medium text-gray-300 mb-2">Polish Depth</label>
            <div className="flex gap-2 bg-gray-700/50 p-1 rounded-lg">
                {Object.keys(DEPTH_CONFIG).map(key => (
                    <button 
                        key={key} 
                        onClick={() => setFeedbackDepth(key as FeedbackDepth)} 
                        className={`flex-1 py-1 px-2 text-sm rounded-md transition-all ${feedbackDepth === key ? 'bg-purple-600 text-white shadow-sm' : 'hover:bg-gray-600 text-gray-400 hover:text-gray-200'}`}
                    >
                        {DEPTH_CONFIG[key as FeedbackDepth].label}
                    </button>
                ))}
            </div>
        </div>
    );
});
