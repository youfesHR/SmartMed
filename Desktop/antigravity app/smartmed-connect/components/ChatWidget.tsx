'use client';

import { useState, useRef, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { MessageCircle, X, Send, Bot } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import VoiceInput from '@/components/chat/VoiceInput';

interface Message {
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
}

export default function ChatWidget() {
    const t = useTranslations('Chatbot');
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([
        {
            role: 'assistant',
            content: t('welcomeMessage'),
            timestamp: new Date(),
        },
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [isProfileComplete, setIsProfileComplete] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    useEffect(() => {
        const checkProfile = async () => {
            try {
                const res = await fetch('/api/user/profile');
                if (res.ok) {
                    const data = await res.json();
                    if (data.profile?.isProfileComplete) {
                        setIsProfileComplete(true);
                    }
                }
            } catch (e) {
                console.error("Failed to check profile status", e);
            }
        };
        checkProfile();
    }, [isOpen]);


    const handleSend = async () => {
        // Stop recording if active
        if (isRecording) {
            setIsRecording(false);
            // Give a small delay in case a final transcript is coming in? 
            // For now, assume input has the text.
        }

        if (!input.trim() || loading) return;

        const userMessage: Message = {
            role: 'user',
            content: input,
            timestamp: new Date(),
        };

        setMessages((prev) => [...prev, userMessage]);
        setInput('');
        setLoading(true);

        try {
            // Prepare conversation history (exclude the initial greeting and current message)
            const conversationHistory = messages.slice(1).map(msg => ({
                role: msg.role,
                content: msg.content,
            }));

            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: input,
                    conversationHistory
                }),
            });

            const data = await res.json();

            if (res.ok) {
                const assistantMessage: Message = {
                    role: 'assistant',
                    content: data.response,
                    timestamp: new Date(),
                };
                setMessages((prev) => [...prev, assistantMessage]);
            } else {
                // Use backend specific details if available (e.g., config errors)
                const errorContent = data.details
                    ? `Error: ${data.details}`
                    : (data.error || t('errorMessage'));

                const errorMessage: Message = {
                    role: 'assistant',
                    content: errorContent,
                    timestamp: new Date(),
                };
                setMessages((prev) => [...prev, errorMessage]);
            }
        } catch (error) {
            console.error('Chat error:', error);
            const errorMessage: Message = {
                role: 'assistant',
                content: t('networkError'),
                timestamp: new Date(),
            };
            setMessages((prev) => [...prev, errorMessage]);
        } finally {
            setLoading(false);
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    return (
        <>
            {/* Chat Button */}
            <motion.button
                onClick={() => setIsOpen(!isOpen)}
                className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg hover:shadow-xl transition-shadow"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
            >
                {isOpen ? <X size={24} /> : <MessageCircle size={24} />}
            </motion.button>

            {/* Chat Window */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 20, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                        className="fixed bottom-24 right-6 z-50 flex h-[500px] w-[380px] flex-col rounded-2xl bg-white shadow-2xl"
                    >
                        {/* Header */}
                        <div className="flex items-center gap-3 rounded-t-2xl bg-gradient-to-r from-blue-600 to-purple-600 p-4 text-white">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20">
                                <Bot size={20} />
                            </div>
                            <div>
                                <h3 className="font-semibold">{t('title')}</h3>
                                <p className="text-xs text-white/80">{t('online')}</p>
                            </div>
                        </div>

                        {/* Messages */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            {messages.map((msg, idx) => (
                                <div
                                    key={idx}
                                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                                >
                                    <div
                                        className={`max-w-[80%] rounded-2xl px-4 py-2 ${msg.role === 'user'
                                            ? 'bg-blue-600 text-white'
                                            : 'bg-gray-100 text-gray-900'
                                            }`}
                                    >
                                        <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                                        <p className={`mt-1 text-xs ${msg.role === 'user' ? 'text-blue-100' : 'text-gray-500'}`}>
                                            {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </p>
                                    </div>
                                </div>
                            ))}
                            {loading && (
                                <div className="flex justify-start">
                                    <div className="max-w-[80%] rounded-2xl bg-gray-100 px-4 py-2">
                                        <p className="text-sm text-gray-600">{t('thinking')}</p>
                                    </div>
                                </div>
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Disclaimer */}
                        {!isProfileComplete && (
                            <div className="border-t border-gray-200 bg-yellow-50 px-4 py-2">
                                <p className="text-xs text-yellow-800">{t('disclaimer')}</p>
                            </div>
                        )}

                        {/* Input */}
                        <div className="flex items-center gap-2 border-t border-gray-200 p-4">
                            {!isRecording && (
                                <input
                                    type="text"
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    onKeyPress={handleKeyPress}
                                    placeholder={t('placeholder')}
                                    className="flex-1 rounded-full border border-gray-300 bg-gray-50 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                    disabled={loading}
                                />
                            )}

                            {isRecording && (
                                <div className="flex-1 flex items-center justify-center p-2 rounded-full bg-blue-50 border border-blue-100">
                                    <p className="text-xs text-blue-600 font-medium truncate px-2">{input || "Listening..."}</p>
                                </div>
                            )}

                            <VoiceInput
                                onTranscript={(text) => setInput(prev => prev + ' ' + text)}
                                externalIsListening={isRecording}
                                onStateChange={setIsRecording}
                            />

                            <button
                                onClick={handleSend}
                                disabled={loading || (!input.trim() && !isRecording)}
                                className={`flex h-10 w-10 items-center justify-center rounded-full text-white transition-all duration-300 ${isRecording
                                    ? 'bg-green-500 hover:bg-green-600 shadow-xl scale-110'
                                    : 'bg-blue-600 hover:bg-blue-700'
                                    }`}
                            >
                                <Send size={18} />
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
