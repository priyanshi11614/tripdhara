import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, MessageRole, Trip, GroundingChunk } from '../types';
import { sendMessageToGemini } from '../services/geminiService';
import { Send, Bot, User, Map, ExternalLink, Loader2 } from 'lucide-react';

interface ChatInterfaceProps {
  trips: Trip[];
  initialMessage?: string;
  onClearInitialMessage?: () => void;
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ trips, initialMessage, onClearInitialMessage }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: MessageRole.MODEL,
      text: "Hello! I'm Voyage, your personal travel assistant for India and the world. I can help you summarize trips, plan new adventures (Desi or Global), or find great spots nearby. How can I help?",
      timestamp: new Date(),
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const hasProcessedInitialRef = useRef(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Handle initial message from props (e.g. "Find nearby markets" from dashboard)
  useEffect(() => {
    if (initialMessage && !hasProcessedInitialRef.current) {
        hasProcessedInitialRef.current = true;
        handleSendMessage(initialMessage);
        if (onClearInitialMessage) {
            onClearInitialMessage();
        }
    }
  }, [initialMessage]);

  const handleSendMessage = async (textOverride?: string) => {
    const textToSend = textOverride || inputValue;
    if (!textToSend.trim()) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: MessageRole.USER,
      text: textToSend,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputValue('');
    setIsTyping(true);

    try {
      const response = await sendMessageToGemini(messages, userMsg.text, trips);
      
      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: MessageRole.MODEL,
        text: response.text,
        timestamp: new Date(),
        groundingChunks: response.groundingChunks
      };

      setMessages(prev => [...prev, botMsg]);
    } catch (err) {
      console.error(err);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Helper to render grounding links
  const renderGrounding = (chunks?: GroundingChunk[]) => {
    if (!chunks || chunks.length === 0) return null;

    return (
      <div className="mt-3 flex flex-wrap gap-2">
        {chunks.map((chunk, idx) => {
          if (chunk.web) {
            return (
              <a 
                key={idx} 
                href={chunk.web.uri} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded border border-blue-100 hover:bg-blue-100 transition-colors"
              >
                <ExternalLink size={10} />
                {chunk.web.title}
              </a>
            );
          }
          if (chunk.maps) {
            return (
              <a 
                key={idx} 
                href={chunk.maps.uri} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs bg-green-50 text-green-700 px-2 py-1 rounded border border-green-100 hover:bg-green-100 transition-colors"
              >
                <Map size={10} />
                {chunk.maps.title}
              </a>
            );
          }
          return null;
        })}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-white/90 backdrop-blur-md rounded-2xl overflow-hidden border border-white/50 shadow-sm">
      {/* Header */}
      <div className="bg-white/50 border-b border-slate-100 flex items-center justify-between p-4">
        <h2 className="font-semibold text-slate-800 flex items-center gap-2">
          <Bot className="text-brand-500" />
          Voyage Assistant
        </h2>
        <span className="text-xs text-slate-400 bg-white/80 px-2 py-1 rounded-full">Gemini 2.5 Flash</span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div 
            key={msg.id} 
            className={`flex ${msg.role === MessageRole.USER ? 'justify-end' : 'justify-start'}`}
          >
            <div 
              className={`max-w-[85%] rounded-2xl p-4 text-sm leading-relaxed shadow-sm ${
                msg.role === MessageRole.USER 
                  ? 'bg-brand-600 text-white rounded-br-none' 
                  : 'bg-white text-slate-700 border border-slate-100 rounded-bl-none'
              }`}
            >
              <div className="whitespace-pre-wrap">{msg.text}</div>
              {renderGrounding(msg.groundingChunks)}
            </div>
          </div>
        ))}
        {isTyping && (
           <div className="flex justify-start">
             <div className="bg-white border border-slate-100 rounded-2xl rounded-bl-none p-4 shadow-sm flex items-center gap-2">
               <Loader2 className="animate-spin text-brand-500" size={16} />
               <span className="text-xs text-slate-400">Thinking...</span>
             </div>
           </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 bg-white/50 border-t border-slate-100">
        <div className="relative flex items-center">
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about trips, plan a route, or translate..."
            className="w-full pl-4 pr-12 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent resize-none text-sm shadow-sm"
            rows={1}
            style={{ minHeight: '46px', maxHeight: '120px' }}
          />
          <button 
            onClick={() => handleSendMessage()}
            disabled={!inputValue.trim() || isTyping}
            className="absolute right-2 p-2 bg-brand-500 text-white rounded-lg hover:bg-brand-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send size={16} />
          </button>
        </div>
        <div className="mt-2 flex gap-2 overflow-x-auto scrollbar-hide">
             <button 
                onClick={() => setInputValue("Summarize my last trips")}
                className="whitespace-nowrap px-3 py-1 bg-white text-brand-600 text-xs rounded-full border border-brand-100 hover:bg-brand-50 transition-colors shadow-sm"
             >
                ✨ Summarize history
             </button>
             <button 
                onClick={() => setInputValue("Plan a 3-day weekend trip to Goa with beaches")}
                className="whitespace-nowrap px-3 py-1 bg-white text-brand-600 text-xs rounded-full border border-brand-100 hover:bg-brand-50 transition-colors shadow-sm"
             >
                🌴 Plan Goa Trip
             </button>
             <button 
                onClick={() => setInputValue("What is the best time to visit Ladakh?")}
                className="whitespace-nowrap px-3 py-1 bg-white text-brand-600 text-xs rounded-full border border-brand-100 hover:bg-brand-50 transition-colors shadow-sm"
             >
                🏔️ Ladakh Guide
             </button>
             <button 
                onClick={() => setInputValue("Find top rated Italian restaurants nearby")}
                className="whitespace-nowrap px-3 py-1 bg-white text-brand-600 text-xs rounded-full border border-brand-100 hover:bg-brand-50 transition-colors shadow-sm"
             >
                🍕 Restaurants
             </button>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;