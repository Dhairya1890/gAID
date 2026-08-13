import React, { useState, useRef, useEffect } from 'react';
import { useAppStore } from '../store/app-store';

interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

const Chat: React.FC = () => {
  const { user } = useAppStore();
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: 'Hello! I am connected directly to your active AI provider. How can I help you today?' }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isTyping) return;

    const userMessage = input.trim();
    setInput('');
    
    const newHistory = [...messages, { role: 'user', content: userMessage } as Message];
    setMessages(newHistory);
    setIsTyping(true);

    try {
      const response = await fetch('http://localhost:3001/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newHistory })
      });

      if (!response.ok || !response.body) {
        throw new Error('Network response was not ok');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let assistantMessage = '';
      
      // Add empty assistant message that we will append to
      setMessages(prev => [...prev, { role: 'assistant', content: '' }]);

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.substring(6);
            if (dataStr === '[DONE]') break;
            
            try {
              const data = JSON.parse(dataStr);
              if (data.error) {
                console.error(data.error);
                assistantMessage += `\n\n[Error: ${data.error}]`;
              } else if (data.content) {
                assistantMessage += data.content;
              }
              
              // Update the last message
              setMessages(prev => {
                const newArr = [...prev];
                newArr[newArr.length - 1] = { role: 'assistant', content: assistantMessage };
                return newArr;
              });
            } catch (e) {
              console.warn('Failed to parse SSE chunk', e);
            }
          }
        }
      }
    } catch (error) {
      console.error('Chat error:', error);
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I encountered an error communicating with the server.' }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto w-full pt-md pb-md">
      <div className="flex justify-between items-center mb-md border-b border-outline-variant pb-sm shrink-0">
        <h2 className="font-headline-lg text-headline-lg text-on-surface mb-xs flex items-center gap-2">
          <span className="material-symbols-outlined text-[28px] text-primary">forum</span>
          Direct Chat
        </h2>
        <span className="bg-surface-container-highest text-on-surface-variant font-label-sm px-3 py-1 rounded-full border border-outline-variant">
          Bypassing Workflow Engine
        </span>
      </div>

      <div className="flex-1 overflow-y-auto pr-sm flex flex-col gap-md pb-xl">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`flex gap-3 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className="shrink-0 mt-1">
                {msg.role === 'user' ? (
                  <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-label-md">
                    {user?.name ? user.name.charAt(0) : 'U'}
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-full bg-surface-container-highest border border-outline-variant text-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-[18px]">smart_toy</span>
                  </div>
                )}
              </div>
              
              <div className={`p-md rounded-xl font-body-md shadow-sm ${
                msg.role === 'user' 
                  ? 'bg-primary text-on-primary rounded-tr-sm' 
                  : 'bg-surface-container-lowest text-on-surface border border-outline-variant rounded-tl-sm'
              }`}>
                {msg.content ? (
                  <div className="whitespace-pre-wrap">{msg.content}</div>
                ) : (
                  <div className="flex gap-1 items-center h-[24px]">
                    <span className="w-1.5 h-1.5 bg-on-surface-variant rounded-full animate-bounce"></span>
                    <span className="w-1.5 h-1.5 bg-on-surface-variant rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                    <span className="w-1.5 h-1.5 bg-on-surface-variant rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="shrink-0 mt-md">
        <form onSubmit={handleSubmit} className="relative flex items-end gap-2 bg-surface-container-lowest border border-outline-variant rounded-xl p-2 shadow-sm focus-within:border-primary transition-colors">
          <textarea
            className="w-full bg-transparent border-none focus:outline-none font-body-md text-on-surface resize-none p-sm max-h-[150px] min-h-[44px]"
            placeholder="Send a direct message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            rows={1}
            style={{ height: 'auto' }}
            onInput={(e) => {
              const target = e.target as HTMLTextAreaElement;
              target.style.height = 'auto';
              target.style.height = `${Math.min(target.scrollHeight, 150)}px`;
            }}
          />
          <button 
            type="submit"
            disabled={!input.trim() || isTyping}
            className="bg-primary text-on-primary h-[40px] w-[40px] rounded-lg flex items-center justify-center hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-50 disabled:cursor-not-allowed border-none shrink-0 mb-1 mr-1 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">send</span>
          </button>
        </form>
        <div className="text-center mt-2 font-label-sm text-on-surface-variant opacity-70">
          This chat bypasses the multi-agent workflow engine. Responses are generated directly by the configured LLM.
        </div>
      </div>
    </div>
  );
};

export default Chat;
