import React from 'react';
import { Mic, Square, AlertTriangle, Eraser, Send } from 'lucide-react';

interface DictateProps {
    isRecording: boolean;
    transcription: string;
    error: string | null;
    onStart: () => void;
    onStop: () => void;
    onClear: () => void;
    onSendToEditor: () => void;
}

export const Dictate: React.FC<DictateProps> = React.memo(({ isRecording, transcription, error, onStart, onStop, onClear, onSendToEditor }) => {
    return (
        <div className="max-w-4xl mx-auto flex flex-col gap-6">
            <div className="text-center">
                <h2 className="text-3xl font-bold text-purple-300">Dictate to Echo</h2>
                <p className="text-gray-400 mt-2">Use your voice to capture ideas and draft scenes. Echo will transcribe in real-time.</p>
            </div>
            
            <div className="flex items-center justify-center gap-4">
                {!isRecording ? (
                    <button
                        onClick={onStart}
                        className="flex items-center gap-3 px-8 py-4 bg-green-600 text-white font-bold rounded-full text-lg hover:bg-green-700 transition-colors shadow-lg"
                    >
                        <Mic className="w-6 h-6" />
                        Start Dictation
                    </button>
                ) : (
                    <button
                        onClick={onStop}
                        className="flex items-center gap-3 px-8 py-4 bg-red-600 text-white font-bold rounded-full text-lg hover:bg-red-700 transition-colors shadow-lg"
                    >
                        <Square className="w-6 h-6" />
                        Stop Dictation
                    </button>
                )}
            </div>

            {error && (
                <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg flex items-center gap-3">
                    <AlertTriangle className="w-5 h-5 flex-shrink-0"/>
                    <span className="font-medium">{error}</span>
                </div>
            )}
            
            <div className="flex-grow w-full bg-gray-800/50 border border-gray-700/50 rounded-lg min-h-[300px]">
                <div className="flex justify-between items-center p-3 border-b border-gray-700/50 flex-wrap gap-2">
                    <h3 className="text-lg font-semibold text-purple-300 flex items-center gap-2">
                        Live Transcription
                        {isRecording && <span className="relative flex h-3 w-3"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span><span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span></span>}
                    </h3>
                    <div className="flex items-center gap-2">
                        <button 
                            onClick={onClear} 
                            disabled={!transcription || isRecording}
                            className="flex items-center gap-2 px-3 py-1.5 text-sm bg-gray-700/80 text-white font-medium rounded-lg hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <Eraser className="w-4 h-4" /> Clear
                        </button>
                        <button 
                            onClick={onSendToEditor} 
                            disabled={!transcription.trim() || isRecording}
                            className="flex items-center gap-2 px-3 py-1.5 text-sm bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <Send className="w-4 h-4" /> Send to Editor
                        </button>
                    </div>
                </div>

                <p className="p-4 text-gray-300 whitespace-pre-wrap leading-relaxed">
                    {transcription || <span className="text-gray-500">Your transcribed text will appear here...</span>}
                </p>
            </div>
        </div>
    );
});

export default Dictate;