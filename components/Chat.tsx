import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChatMessage } from '../types';
import { Send, User, Bot, Loader2, Eraser } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface ChatProps {
  messages: ChatMessage[];
  isLoading: boolean;
  onSendMessage: (message: string) => void;
  onClear: () => void;
}

export const Chat: React.FC<ChatProps> = React.memo(({ messages, isLoading, onSendMessage, onClear }) => {
  const [input, setInput] = useState<string>('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages]);

  const handleSend = useCallback(() => {
    if (!input.trim() || isLoading) return;
    onSendMessage(input);
    setInput('');
  }, [input, isLoading, onSendMessage]);
  
  const handleKeyPress = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }, [handleSend]);

  return (
    <div className="flex flex-col h-[calc(100vh-200px)] max-w-3xl mx-auto bg-gray-800/50 rounded-lg border border-gray-700 shadow-xl">
      <div className="flex justify-between items-center p-3 border-b border-gray-700/50">
          <h2 className="text-lg font-semibold text-purple-300 px-1">Chat with Echo</h2>
          <button 
            onClick={onClear}
            className="flex items-center gap-2 px-3 py-1.5 text-sm bg-gray-700/80 text-white font-medium rounded-lg hover:bg-gray-700 disabled:opacity-50"
            title="Start a new chat session"
          >
              <Eraser className="w-4 h-4" />
              New Chat
          </button>
      </div>
      <div className="flex-grow p-4 overflow-y-auto">
        <div className="space-y-4">
          {messages.map((msg, index) => (
            <div key={index} className={`flex items-start gap-3 ${msg.role === 'user' ? 'justify-end' : ''}`}>
              {msg.role === 'model' && <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center flex-shrink-0"><Bot className="w-5 h-5 text-purple-400" /></div>}
              <div className={`px-4 py-2 rounded-lg max-w-lg ${msg.role === 'user' ? 'bg-purple-600 text-white' : 'bg-gray-700 text-gray-200'}`}>
                <div className="prose prose-invert prose-p:my-0">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>
              </div>
              {msg.role === 'user' && <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center flex-shrink-0"><User className="w-5 h-5 text-gray-300" /></div>}
            </div>
          ))}
          {isLoading && (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center flex-shrink-0"><Bot className="w-5 h-5 text-purple-400" /></div>
              <div className="px-4 py-2 rounded-lg bg-gray-700 text-gray-200 flex items-center">
                <Loader2 className="w-5 h-5 animate-spin" />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>
      <div className="p-4 border-t border-gray-700">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask Echo a question..."
            className="flex-grow p-4 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none transition-shadow"
            disabled={isLoading}
          />
          <button
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="p-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-purple-900 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
});

export default Chat;