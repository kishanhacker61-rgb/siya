import React from 'react';
import { motion } from 'motion/react';
import { AlertCircle, Key, RefreshCw, X } from 'lucide-react';

interface Props {
  message: string;
  onClose: () => void;
}

export default function ErrorModal({ message, onClose }: Props) {
  const isApiKeyError = message.toLowerCase().includes('gemini_api_key') || message.toLowerCase().includes('api key');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-md bg-[#121214] border border-red-500/20 rounded-3xl p-8 shadow-2xl flex flex-col items-center text-center relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-500 to-pink-500" />
        
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors"
          title="Close"
        >
          <X size={16} />
        </button>

        <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-6">
          {isApiKeyError ? (
            <Key size={32} className="text-red-400" />
          ) : (
            <AlertCircle size={32} className="text-red-400" />
          )}
        </div>
        
        <h2 className="text-xl font-serif font-medium text-white mb-3">
          {isApiKeyError ? "Missing API Key" : "Connection Failed"}
        </h2>
        
        <p className="text-white/70 text-sm mb-6 leading-relaxed">
          {message}
        </p>
        
        {isApiKeyError && (
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-left w-full mb-6">
            <p className="text-sm text-white/80 font-medium mb-2">How to fix this:</p>
            <ol className="text-xs text-white/60 list-decimal pl-4 space-y-2">
              <li>Click on the <strong>Settings (⚙️)</strong> menu in the top bar of AI Studio.</li>
              <li>Go to the <strong>Secrets</strong> or <strong>Environment Variables</strong> section.</li>
              <li>Add a secret named <strong>GEMINI_API_KEY</strong> with your Gemini API Key.</li>
              <li>Refresh the app and try again!</li>
            </ol>
          </div>
        )}
        
        <div className="flex flex-col w-full gap-3">
          <button 
            onClick={() => window.location.reload()}
            className="w-full py-3 px-4 bg-gradient-to-r from-red-500 to-pink-500 text-white font-medium rounded-xl hover:opacity-95 transition-opacity flex items-center justify-center gap-2 text-sm"
          >
            <RefreshCw size={16} />
            Refresh App
          </button>
          <button 
            onClick={onClose}
            className="w-full py-3 px-4 bg-white/5 text-white/70 font-medium rounded-xl hover:bg-white/10 transition-colors text-sm"
          >
            Close
          </button>
        </div>
      </motion.div>
    </div>
  );
}
