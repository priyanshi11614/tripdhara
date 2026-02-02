import React, { useState } from 'react';
import { translateText } from '../services/geminiService';
import { Languages, ArrowRight, Copy, Check } from 'lucide-react';

const Translator: React.FC = () => {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [language, setLanguage] = useState('Hindi');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleTranslate = async () => {
    if (!input.trim()) return;
    setLoading(true);
    const result = await translateText(input, language);
    setOutput(result);
    setLoading(false);
  };

  const copyToClipboard = () => {
    if (!output) return;
    navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white/90 backdrop-blur-md p-6 rounded-2xl shadow-sm border border-white/50 h-full flex flex-col">
      <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
        <Languages className="text-brand-500" />
        Quick Translator
      </h2>
      
      <div className="flex-1 space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">Input Text</label>
          <textarea
            className="w-full p-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 focus:outline-none text-slate-700 resize-none h-32"
            placeholder="Type here to translate..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        </div>

        <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-100">
            <div className="flex flex-col gap-1 w-full mr-4">
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Translate To</span>
                <select 
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-200 rounded-lg text-sm font-medium focus:ring-2 focus:ring-brand-500 outline-none"
                >
                    <optgroup label="Popular">
                        <option value="Hindi">Hindi (हिंदी)</option>
                        <option value="English">English</option>
                        <option value="Spanish">Spanish (Español)</option>
                        <option value="French">French (Français)</option>
                    </optgroup>
                    
                    <optgroup label="Indian Languages">
                        <option value="Bengali">Bengali (বাংলা)</option>
                        <option value="Marathi">Marathi (मराठी)</option>
                        <option value="Tamil">Tamil (தமிழ்)</option>
                        <option value="Telugu">Telugu (తెలుగు)</option>
                        <option value="Gujarati">Gujarati (ગુજરાતી)</option>
                        <option value="Malayalam">Malayalam (മലയാളം)</option>
                        <option value="Punjabi">Punjabi (ਪੰਜਾਬੀ)</option>
                    </optgroup>

                    <optgroup label="Global Languages">
                        <option value="German">German (Deutsch)</option>
                        <option value="Italian">Italian (Italiano)</option>
                        <option value="Japanese">Japanese (日本語)</option>
                        <option value="Chinese (Simplified)">Chinese (Simplified)</option>
                        <option value="Korean">Korean (한국어)</option>
                        <option value="Portuguese">Portuguese (Português)</option>
                        <option value="Russian">Russian (Русский)</option>
                        <option value="Arabic">Arabic (العربية)</option>
                        <option value="Thai">Thai (ไทย)</option>
                        <option value="Turkish">Turkish (Türkçe)</option>
                        <option value="Dutch">Dutch (Nederlands)</option>
                    </optgroup>
                </select>
            </div>
            <button
                onClick={handleTranslate}
                disabled={loading || !input.trim()}
                className="bg-brand-600 text-white px-6 py-3 rounded-xl text-sm font-bold hover:bg-brand-700 transition-all disabled:opacity-50 flex items-center gap-2 shadow-lg shadow-brand-500/20 whitespace-nowrap"
            >
                {loading ? '...' : <>Translate <ArrowRight size={16} /></>}
            </button>
        </div>

        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="block text-xs font-semibold text-slate-500 uppercase">Output Result</label>
            {output && (
                <button onClick={copyToClipboard} className="flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700 bg-brand-50 px-2 py-1 rounded-md transition-colors">
                    {copied ? <Check size={12} /> : <Copy size={12} />}
                    {copied ? 'Copied' : 'Copy'}
                </button>
            )}
          </div>
          <div className="w-full p-4 bg-white border border-slate-200 rounded-xl h-40 overflow-y-auto text-slate-800 text-lg leading-relaxed shadow-inner">
            {output || <span className="text-slate-300 italic text-sm">Translation will appear here...</span>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Translator;