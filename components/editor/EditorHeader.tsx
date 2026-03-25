import React from 'react';
import { Wand2, ChevronDown, Maximize2, Minimize2 } from 'lucide-react';

interface EditorHeaderProps {
    selection: { text: string; start: number; end: number } | null;
    showSuggestionsPopover: boolean;
    isRefineMenuOpen: boolean;
    setIsRefineMenuOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
    refinementOptions: { key: string; label: string }[];
    handleRefineSelection: (instruction: string) => void;
    isEditorExpanded: boolean;
    setIsEditorExpanded: (expanded: boolean) => void;
}

export const EditorHeader: React.FC<EditorHeaderProps> = React.memo(({
    selection,
    showSuggestionsPopover,
    isRefineMenuOpen,
    setIsRefineMenuOpen,
    refinementOptions,
    handleRefineSelection,
    isEditorExpanded,
    setIsEditorExpanded
}) => {
    return (
        <div className="absolute top-6 right-6 z-10 flex items-center gap-2">
            {selection && !showSuggestionsPopover && (
                <div className="relative">
                    <button
                        onClick={() => setIsRefineMenuOpen(prev => !prev)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 shadow-lg"
                        title="Get AI suggestions for the selected text"
                    >
                        <Wand2 className="w-4 h-4" />
                        <span>Refine Selection</span>
                        <ChevronDown className={`w-4 h-4 transition-transform ${isRefineMenuOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isRefineMenuOpen && (
                        <div className="absolute top-full right-0 mt-2 w-48 bg-gray-700 border border-gray-600 rounded-lg shadow-xl py-1 z-20">
                            {refinementOptions.map(opt => (
                                <button
                                    key={opt.key}
                                    onClick={() => handleRefineSelection(opt.label)}
                                    className="w-full text-left px-3 py-2 text-sm text-gray-200 hover:bg-purple-600/50"
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}
            <button
                onClick={() => setIsEditorExpanded(!isEditorExpanded)}
                title={isEditorExpanded ? "Shrink Editor" : "Expand Editor"}
                className="p-1.5 bg-purple-600 text-white font-semibold rounded-lg hover:bg-purple-700 shadow-lg"
            >
                {isEditorExpanded ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
            </button>
        </div>
    );
});
