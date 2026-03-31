'use client';

import ReactMarkdown from 'react-markdown';

interface ChatMessageProps {
  role: 'user' | 'assistant';
  content: string;
  isStreaming?: boolean;
}

export function ChatMessage({ role, content, isStreaming }: ChatMessageProps) {
  return (
    <div className={`animate-fade-in-up ${role === 'user' ? 'flex justify-end' : ''}`}>
      <div
        className={`max-w-[85%] sm:max-w-[75%] ${
          role === 'user'
            ? 'bg-primary text-white rounded-2xl rounded-br-md px-4 py-3'
            : 'bg-transparent'
        }`}
      >
        {role === 'assistant' ? (
          <div className="flex gap-3">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold mt-1">
              FS
            </div>
            <div className="flex-1 min-w-0">
              <div className="prose prose-sm dark:prose-invert max-w-none prose-p:my-2 prose-ul:my-2 prose-li:my-0.5">
                <ReactMarkdown>{content}</ReactMarkdown>
              </div>
              {isStreaming && (
                <span className="inline-flex gap-1 ml-1">
                  <span className="typing-dot w-1.5 h-1.5 bg-primary rounded-full" />
                  <span className="typing-dot w-1.5 h-1.5 bg-primary rounded-full" />
                  <span className="typing-dot w-1.5 h-1.5 bg-primary rounded-full" />
                </span>
              )}
            </div>
          </div>
        ) : (
          <p className="text-sm leading-relaxed">{content}</p>
        )}
      </div>
    </div>
  );
}
