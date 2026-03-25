import React from 'react';
import { FocusArea } from '../../../types';
import { MessageSquareQuote, Waves, Smile, Network, Eye, Globe, MessagesSquare, Clock } from 'lucide-react';

export const focusAreaOptions: { id: FocusArea, label: string, icon: React.ReactNode, title: string }[] = [
  { id: 'tone', label: 'Tone', icon: <MessageSquareQuote className="w-5 h-5" />, title: 'Adjust Tone (Atmosphere & Mood)' },
  { id: 'rhythm', label: 'Rhythm', icon: <Waves className="w-5 h-5" />, title: 'Rhythm & Cadence (Musicality)' },
  { id: 'emotion', label: 'Emotion', icon: <Smile className="w-5 h-5" />, title: 'Visceral Emotion (Show, Don\'t Tell)' },
  { id: 'plot', label: 'Plot', icon: <Network className="w-5 h-5" />, title: 'Narrative Drive & Logic' },
  { id: 'sensory', label: 'Sensory', icon: <Eye className="w-5 h-5" />, title: 'High-Fidelity Sensory Details' },
  { id: 'thematic', label: 'Mythic Weight', icon: <Globe className="w-5 h-5" />, title: 'Mythic Weight & Themes (Lore Elevation)' },
  { id: 'dialogue', label: 'Dialogue', icon: <MessagesSquare className="w-5 h-5" />, title: 'Dialogue Authenticity & Subtext' },
  { id: 'continuity', label: 'Structural Clock', icon: <Clock className="w-5 h-5" />, title: 'Structural Clock & Continuity' },
];

interface FocusAreaButtonProps {
    opt: typeof focusAreaOptions[0];
    isSelected: boolean;
    onClick: () => void;
}

const FocusAreaButton: React.FC<FocusAreaButtonProps> = React.memo(({ opt, isSelected, onClick }) => (
    <button 
        onClick={onClick} 
        title={opt.title} 
        className={`
            flex items-center justify-center gap-2.5 p-3 text-sm font-medium rounded-lg border transition-all duration-200 relative
            ${isSelected 
                ? 'bg-purple-600 text-white border-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.4)] ring-1 ring-purple-400' 
                : 'bg-gray-800/40 border-gray-700 text-gray-400 hover:bg-gray-700 hover:border-gray-500 hover:text-gray-200'
            }
        `}
    >
        <span className={isSelected ? 'text-white' : 'text-purple-400'}>
            {opt.icon}
        </span>
        <span>{opt.label}</span>
    </button>
));

interface FocusAreaSelectorProps {
    focusAreas: FocusArea[];
    setFocusAreas: (areas: FocusArea[] | ((prev: FocusArea[]) => FocusArea[])) => void;
}

export const FocusAreaSelector: React.FC<FocusAreaSelectorProps> = React.memo(({ focusAreas, setFocusAreas }) => {
    return (
        <div>
            <label className="block text-sm font-medium text-gray-300 mb-3">
                Focus Areas <span className="text-gray-500 font-normal text-xs ml-2">(Select multiple)</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {focusAreaOptions.map(opt => (
                    <FocusAreaButton 
                        key={opt.id}
                        opt={opt}
                        isSelected={focusAreas.includes(opt.id)}
                        onClick={() => setFocusAreas(p => {
                            const prev = Array.isArray(p) ? p : [];
                            return prev.includes(opt.id) ? prev.filter(i => i !== opt.id) : [...prev, opt.id];
                        })}
                    />
                ))}
            </div>
        </div>
    );
});
