import { useState, useRef, useEffect, useCallback } from 'react';
import { chatAPI } from '../services/api.js';
import { useSpeech } from '../hooks/useSpeech.js';

const QUICK_QUESTIONS = [
  { key: 'exit', emoji: '🚪' },
  { key: 'food', emoji: '🍿' },
  { key: 'restroom', emoji: '🚻' },
  { key: 'halftime', emoji: '⏱️' },
  { key: 'medical', emoji: '🏥' },
  { key: 'gate', emoji: '🗺️' },
];

const LANG_MAP = { en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN' };

export default function ChatAssistant({ t, language, accessibilityMode }) {
  const [messages, setMessages] = useState([
    { id: 'welcome', role: 'assistant', content: t('chat.welcome'), timestamp: Date.now() },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const { isListening, transcript, isSpeaking, supported, startListening, stopListening, speak, stopSpeaking } = useSpeech();

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Inject speech transcript into input
  useEffect(() => {
    if (transcript) setInputValue(transcript);
  }, [transcript]);

  const sendMessage = useCallback(async (text) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;
    if (trimmed.length > 500) {
      setError('Message too long (max 500 characters)');
      return;
    }

    const userMsg = { id: `u_${Date.now()}`, role: 'user', content: trimmed, timestamp: Date.now() };
    const aiId = `ai_${Date.now()}`;

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsLoading(true);
    setError(null);

    // Keep history (last 6 messages)
    const history = messages.slice(-6).map((m) => ({ role: m.role === 'user' ? 'user' : 'model', content: m.content }));

    // Add streaming placeholder
    setMessages((prev) => [...prev, { id: aiId, role: 'assistant', content: '', streaming: true, timestamp: Date.now() }]);

    try {
      const response = await chatAPI.stream(trimmed, history, language);
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.text) {
              fullText += data.text;
              setMessages((prev) =>
                prev.map((m) => m.id === aiId ? { ...m, content: fullText } : m)
              );
            }
            if (data.done) {
              setMessages((prev) =>
                prev.map((m) => m.id === aiId ? { ...m, streaming: false } : m)
              );
              // TTS in accessibility mode
              if (accessibilityMode && fullText) {
                speak(fullText, LANG_MAP[language] || 'en-IN');
              }
            }
            if (data.error) {
              throw new Error(data.error);
            }
          } catch (_) {}
        }
      }
    } catch (err) {
      console.error('[Chat] Error:', err.message);
      setError(t('chat.error'));
      setMessages((prev) => prev.filter((m) => m.id !== aiId));
    } finally {
      setIsLoading(false);
    }
  }, [messages, isLoading, language, accessibilityMode, speak, t]);

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(inputValue);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(inputValue);
    }
  };

  return (
    <div className="chat-container" aria-label="VenueIQ AI Chat">
      {/* Chat Header */}
      <div className="chat-header">
        <div
          style={{
            width: '40px', height: '40px',
            background: 'linear-gradient(135deg, #4285F4, #5E9BFF)',
            borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '20px', flexShrink: 0,
          }}
          aria-hidden="true"
        >
          🤖
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: '15px', fontFamily: 'var(--font-display)' }}>
            {t('chat.title')}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span className="status-dot" aria-hidden="true" />
            {t('chat.subtitle')}
          </div>
        </div>
        {isSpeaking && (
          <button
            className="btn btn-sm btn-ghost"
            onClick={stopSpeaking}
            aria-label="Stop speaking"
            style={{ marginLeft: 'auto' }}
          >
            🔇 Stop
          </button>
        )}
      </div>

      {/* Quick Chips */}
      <div className="quick-chips" role="group" aria-label="Quick questions">
        {QUICK_QUESTIONS.map((q) => (
          <button
            key={q.key}
            className="chip"
            onClick={() => sendMessage(t(`chat.quick.${q.key}`))}
            disabled={isLoading}
            aria-label={t(`chat.quick.${q.key}`)}
          >
            <span aria-hidden="true">{q.emoji}</span>
            {t(`chat.quick.${q.key}`)}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div
        className="chat-messages"
        role="log"
        aria-live="polite"
        aria-label="Chat messages"
        aria-relevant="additions"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`chat-bubble ${msg.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-ai'}`}
            role={msg.role === 'assistant' ? 'article' : undefined}
            aria-label={msg.role === 'user' ? 'Your message' : 'VenueIQ response'}
          >
            {msg.content || (msg.streaming && (
              <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
                <span className="streaming-cursor" />
              </span>
            ))}
            {msg.streaming && msg.content && (
              <span className="streaming-cursor" aria-hidden="true" />
            )}
          </div>
        ))}

        {/* Typing indicator */}
        {isLoading && messages[messages.length - 1]?.role === 'user' && (
          <div className="chat-bubble chat-bubble-ai" aria-label="VenueIQ is typing" aria-live="polite">
            <span aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  style={{
                    display: 'inline-block', width: '6px', height: '6px',
                    borderRadius: '50%', background: 'var(--accent-blue)',
                    margin: '0 2px',
                    animation: `blink 1.2s ${i * 0.2}s infinite`,
                  }}
                />
              ))}
            </span>
          </div>
        )}

        {/* Error */}
        {error && (
          <div
            style={{
              background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: '12px', padding: '10px 14px', fontSize: '13px',
              color: 'var(--accent-red)', display: 'flex', alignItems: 'center', gap: '6px',
            }}
            role="alert"
          >
            <span aria-hidden="true">⚠️</span>
            {error}
            <button
              className="btn btn-sm btn-ghost"
              onClick={() => setError(null)}
              aria-label="Dismiss error"
              style={{ marginLeft: 'auto', paddingInline: '8px' }}
            >
              ✕
            </button>
          </div>
        )}

        <div ref={messagesEndRef} aria-hidden="true" />
      </div>

      {/* Input Area */}
      <form className="chat-input-area" onSubmit={handleSubmit}>
        {/* Voice Input */}
        {supported.stt && (
          <button
            type="button"
            className={`btn btn-icon ${isListening ? 'btn-primary' : 'btn-ghost'}`}
            onClick={isListening ? stopListening : startListening}
            aria-label={isListening ? t('chat.listening') : 'Start voice input'}
            aria-pressed={isListening}
          >
            <span aria-hidden="true">{isListening ? '🔴' : '🎤'}</span>
          </button>
        )}

        <textarea
          ref={inputRef}
          className="chat-input"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={isListening ? t('chat.listening') : t('chat.placeholder')}
          disabled={isLoading}
          maxLength={500}
          rows={1}
          aria-label={t('chat.placeholder')}
          aria-multiline="true"
        />

        <button
          type="submit"
          className="btn btn-primary btn-icon"
          disabled={!inputValue.trim() || isLoading}
          aria-label="Send message"
          style={{ flexShrink: 0 }}
        >
          <span aria-hidden="true">
            {isLoading ? (
              <span style={{ display: 'inline-block', animation: 'spin 1s linear infinite' }}>⟳</span>
            ) : '➤'}
          </span>
        </button>
      </form>
    </div>
  );
}
