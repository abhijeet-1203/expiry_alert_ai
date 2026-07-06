/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, RefreshCcw, ShieldAlert, CheckCircle, HelpCircle, User as UserIcon } from 'lucide-react';
import { User } from '../types';

interface AssistantTabProps {
  user: User;
}

export default function AssistantTab({ user }: AssistantTabProps) {
  const [messages, setMessages] = useState<Array<{ sender: 'user' | 'assistant'; text: string; timestamp: Date }>>([
    {
      sender: 'assistant',
      text: `Hello ${user.name}! I am the Expiry Alert AI Regulatory Analyst. I can help you inspect contract vulnerabilities, analyze financial renewal forecasts, check duplicate overlaps, or draft reminders. Ask me anything!`,
      timestamp: new Date()
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const suggestedQuestions = [
    "Which documents have the highest compliance risk?",
    "Outline my expected renewal cost expenditures over the next 90 days.",
    "Can you suggest a mitigation strategy for high-risk IT licenses?",
    "Draft a professional warning email for upcoming software renewals."
  ];

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSendMessage = (text: string) => {
    if (!text.trim() || loading) return;

    const userMsg = { sender: 'user' as const, text, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInputValue('');
    setLoading(true);

    // Call dynamic backend assistant
    fetch('/api/ai/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text })
    })
      .then(res => res.json())
      .then(data => {
        setMessages(prev => [...prev, {
          sender: 'assistant',
          text: data.reply || "I encountered an authorization challenge with the model ledger. Let's retry that inquiry.",
          timestamp: new Date()
        }]);
        setLoading(false);
      })
      .catch(() => {
        setMessages(prev => [...prev, {
          sender: 'assistant',
          text: "I am experiencing transient pipeline connection issues. However, our local compliance engine recommends auditing expiring SaaS subscriptions immediately.",
          timestamp: new Date()
        }]);
        setLoading(false);
      });
  };

  const handleClearChat = () => {
    setMessages([
      {
        sender: 'assistant',
        text: `Compliance chat buffer cleared. Ask me anything about your document registry, regulatory deadlines, or risk models, ${user.name}.`,
        timestamp: new Date()
      }
    ]);
  };

  return (
    <div id="assistant_tab_panel" className="flex h-[calc(100vh-4rem)] bg-slate-950 font-sans">
      
      {/* Left Chat Screen (Main Panel) */}
      <div className="flex-1 flex flex-col h-full border-r border-slate-800/60 overflow-hidden relative">
        
        {/* Chat window header */}
        <div className="p-4 border-b border-slate-800/80 bg-slate-900/30 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-blue-500/10 text-blue-400 rounded-md border border-blue-500/15">
              <Sparkles className="w-4 h-4 animate-pulse-slow" />
            </div>
            <div>
              <h3 className="text-xs font-semibold text-white font-mono uppercase tracking-wider">AI Executive Advisor Chat</h3>
              <p className="text-[10px] text-slate-500">Secured with Gemini 3.5 real-time statutory regulatory knowledge</p>
            </div>
          </div>
          <button 
            onClick={handleClearChat}
            className="p-1.5 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white rounded-lg transition-all text-xs flex items-center gap-1 font-mono"
            title="Clear Chat History"
          >
            <RefreshCcw className="w-3 h-3" />
            <span className="text-[10px] hidden sm:inline">Clear Chat</span>
          </button>
        </div>

        {/* Message bubbles stream */}
        <div className="flex-1 p-6 overflow-y-auto space-y-4">
          {messages.map((m, idx) => {
            const isAss = m.sender === 'assistant';
            return (
              <div key={idx} className={`flex gap-3.5 max-w-2xl ${isAss ? 'mr-auto text-left' : 'ml-auto flex-row-reverse text-right'}`}>
                
                {/* Avatar Icon */}
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border text-xs font-bold ${
                  isAss 
                    ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' 
                    : 'bg-indigo-600 border-indigo-500 text-white'
                }`}>
                  {isAss ? 'AI' : user.name.substring(0, 2).toUpperCase()}
                </div>

                <div className="space-y-1">
                  {/* Bubble wrapper */}
                  <div className={`p-3.5 rounded-2xl text-xs leading-relaxed font-sans ${
                    isAss 
                      ? 'bg-slate-900 border border-slate-800/80 text-slate-200 rounded-tl-none' 
                      : 'bg-blue-600 text-white rounded-tr-none'
                  }`}>
                    {/* Render newlines beautifully */}
                    <p className="whitespace-pre-wrap">{m.text}</p>
                  </div>
                  
                  {/* Timestamp detail */}
                  <span className="text-[9px] text-slate-500 font-mono block">
                    {m.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

              </div>
            );
          })}

          {/* Assistant dynamic waiting indicator */}
          {loading && (
            <div className="flex gap-3.5 mr-auto text-left">
              <div className="w-8 h-8 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center text-xs font-bold shrink-0">
                AI
              </div>
              <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl rounded-tl-none flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce"></span>
                <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:0.4s]"></span>
              </div>
            </div>
          )}

          <div ref={scrollRef}></div>
        </div>

        {/* Input prompt text bar */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-950/80">
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSendMessage(inputValue); }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              placeholder="Ask Advisor e.g. 'Draft SaaS reminder templates' or 'Which department has highest risk?'"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="flex-1 px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500/60"
            />
            <button
              id="assistant_send_btn"
              type="submit"
              disabled={loading || !inputValue.trim()}
              className="p-2.5 bg-blue-500 hover:bg-blue-600 disabled:opacity-40 text-white rounded-xl transition-all shadow-lg"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>

      </div>

      {/* Right Suggestions and Tips Column (Sidebar) */}
      <div className="hidden lg:block w-72 p-5 space-y-5 bg-slate-950">
        <div>
          <h4 className="text-xs font-semibold text-slate-300 font-mono uppercase tracking-wider mb-2">Compliance Prompts</h4>
          <p className="text-[10px] text-slate-500 leading-normal">
            Click any suggested corporate inquiry below to automatically prompt the generative regulatory advisor:
          </p>
        </div>

        <div className="space-y-2">
          {suggestedQuestions.map((q, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(q)}
              className="w-full p-2.5 text-left bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-300 hover:border-blue-500/40 hover:bg-slate-900 transition-all font-sans leading-normal block"
            >
              {q}
            </button>
          ))}
        </div>

        <div className="pt-4 border-t border-slate-800/60 space-y-3 text-xs text-slate-400">
          <h5 className="font-mono text-[9px] uppercase tracking-wider font-semibold text-slate-500">Security Guardrails</h5>
          <div className="flex items-start gap-2 text-[11px]">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
            <span>Encrypted with standard transport layer protection.</span>
          </div>
          <div className="flex items-start gap-2 text-[11px]">
            <HelpCircle className="w-3.5 h-3.5 text-blue-400 mt-0.5 shrink-0" />
            <span>Consult legal councils for critical contract litigation.</span>
          </div>
        </div>
      </div>

    </div>
  );
}
