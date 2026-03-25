import React, { useCallback } from 'react';
import { Zap, Loader2, X } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface BrainstormProps {
  prompt: string;
  setPrompt: (prompt: string) => void;
  suggestion: string;
  isLoading: boolean;
  onGenerate: () => void;
  onClear: () => void;
}

export const Brainstorm: React.FC<BrainstormProps> = React.memo(({ prompt, setPrompt, suggestion, isLoading, onGenerate, onClear }) => {
  
  const handleKeyPress = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onGenerate();
    }
  }, [onGenerate]);

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-purple-300">Brainstorm with Echo</h2>
        <p className="text-gray-400 mt-2">Get instant, low-latency ideas for plot points, character names, or dialogue.</p>
      </div>

      <div className="relative">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={handleKeyPress}
          placeholder="Enter a prompt, e.g., 'Five names for a stoic warrior from a frozen planet' or 'A plot twist for a space opera'"
          className="w-full p-6 pr-12 bg-gray-800 border border-gray-700 rounded-lg text-gray-300 focus:ring-2 focus:ring-purple-500 focus:outline-none transition-shadow leading-relaxed"
          rows={4}
          disabled={isLoading}
        />
        {prompt && (
            <button onClick={() => setPrompt('')} className="absolute top-3 right-3 p-1 text-gray-400 hover:text-white"><X className="w-5 h-5"/></button>
        )}
      </div>
      <div className="flex justify-end">
          <button
            onClick={onGenerate}
            disabled={isLoading || !prompt.trim()}
            className="self-end flex items-center justify-center gap-2 px-6 py-3 bg-purple-600 text-white font-bold rounded-lg hover:bg-purple-700 disabled:bg-purple-900 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? <Loader2 className="animate-spin w-5 h-5" /> : <Zap className="w-5 h-5" />}
            <span>{isLoading ? 'Generating...' : 'Spark Idea'}</span>
          </button>
      </div>


      <div className="flex-grow w-full bg-gray-800/50 border border-gray-700/50 rounded-lg min-h-[300px]">
        <div className="flex justify-between items-center p-3 border-b border-gray-700/50">
            <h3 className="text-lg font-semibold text-purple-300">Echo's Suggestions</h3>
            <button 
                onClick={onClear} 
                disabled={!prompt && !suggestion}
                className="flex items-center gap-2 px-3 py-1.5 text-sm bg-gray-700/80 text-white font-medium rounded-lg hover:bg-gray-700 disabled:opacity-50"
            >
                <X className="w-4 h-4" />
                Clear All
            </button>
        </div>
        <div className="p-4">
            {isLoading && !suggestion ? (
            <div className="flex items-center justify-center h-full text-gray-500">
                <Loader2 className="animate-spin w-8 h-8" />
            </div>
            ) : (
            <div className="prose prose-invert prose-p:text-gray-300">
                <ReactMarkdown>
                    {suggestion || 'Suggestions will appear here live as they are generated...'}
                </ReactMarkdown>
            </div>
            )}
        </div>
      </div>
    </div>
  );
});

export default Brainstorm;