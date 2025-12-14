'use client';

import { useState, useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { Send, ArrowLeft, MoreVertical, Edit2, Trash2, X, Check } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useRouter } from '@/i18n/routing';

interface Message {
    id: string;
    content: string;
    senderId: string;
    receiverId: string;
    createdAt: string;
    isEdited?: boolean;
    editedAt?: string;
    sender: {
        id: string;
        email: string;
        role: string;
    };
}

import { useToast } from '@/components/ui/Toast';

export default function MessagesPage() {
    const t = useTranslations('Messages');
    const router = useRouter();
    const searchParams = useSearchParams();
    const userId = searchParams.get('userId');
    const userName = searchParams.get('userName');
    const toast = useToast();

    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const [conversations, setConversations] = useState<any[]>([]);

    // Edit/Delete states
    const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
    const [editContent, setEditContent] = useState('');
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [messageToDelete, setMessageToDelete] = useState<string | null>(null);
    const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

    useEffect(() => {
        if (userId && userId !== 'undefined') {
            fetchMessages();
            const interval = setInterval(fetchMessages, 3000);
            return () => clearInterval(interval);
        } else {
            fetchConversations();
            setLoading(false);
        }
    }, [userId]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const fetchMessages = async () => {
        try {
            const res = await fetch(`/api/messages?userId=${userId}`, {
                cache: 'no-store'
            });

            if (res.status === 401) {
                console.log('Unauthorized, redirecting to login');
                router.push('/login');
                return;
            }

            if (res.ok) {
                const data = await res.json();
                setMessages(data.messages || []);
            }
        } catch (error) {
            console.error('Fetch messages error:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchConversations = async () => {
        try {
            const res = await fetch('/api/conversations');
            if (res.ok) {
                const data = await res.json();
                setConversations(data.conversations || []);
            }
        } catch (error) {
            console.error('Fetch conversations error:', error);
        }
    };

    const handleSend = async () => {
        if (!newMessage.trim()) return;

        if (!userId || userId === 'undefined') {
            toast.error('Error: Invalid user ID. Please go back to the patient list and try again.');
            return;
        }

        setSending(true);
        try {
            const res = await fetch('/api/messages', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    receiverId: userId,
                    content: newMessage.trim(),
                }),
            });

            if (res.ok) {
                setNewMessage('');
                fetchMessages();
            } else {
                const data = await res.json();
                toast.error(`Error: ${data.error || 'Failed to send message'}`);
            }
        } catch (error) {
            console.error('Send message error:', error);
            toast.error('Network error - check console');
        } finally {
            setSending(false);
        }
    };

    const handleEdit = (messageId: string, content: string) => {
        setEditingMessageId(messageId);
        setEditContent(content);
        setActiveMenuId(null);
    };

    const handleSaveEdit = async () => {
        if (!editContent.trim() || !editingMessageId) return;

        try {
            const res = await fetch('/api/messages', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    messageId: editingMessageId,
                    content: editContent.trim(),
                }),
            });

            if (res.ok) {
                setEditingMessageId(null);
                setEditContent('');
                fetchMessages();
                toast.success('Message updated');
            } else {
                const data = await res.json();
                toast.error(data.error || 'Failed to edit message');
            }
        } catch (error) {
            console.error('Edit message error:', error);
            toast.error('Failed to edit message');
        }
    };

    const handleCancelEdit = () => {
        setEditingMessageId(null);
        setEditContent('');
    };

    const handleDeleteClick = (messageId: string) => {
        setMessageToDelete(messageId);
        setShowDeleteModal(true);
        setActiveMenuId(null);
    };

    const handleConfirmDelete = async () => {
        if (!messageToDelete) return;

        try {
            const res = await fetch(`/api/messages?id=${messageToDelete}`, {
                method: 'DELETE',
            });

            if (res.ok) {
                setShowDeleteModal(false);
                setMessageToDelete(null);
                fetchMessages();
                toast.success('Message deleted');
            } else {
                const data = await res.json();
                toast.error(data.error || 'Failed to delete message');
            }
        } catch (error) {
            console.error('Delete message error:', error);
            toast.error('Failed to delete message');
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    if (!userId || userId === 'undefined') {
        return (
            <div className="space-y-6">
                <h1 className="text-2xl font-bold text-gray-800">{t('title')}</h1>
                <div className="rounded-xl bg-white p-6 shadow-sm">
                    {conversations.length === 0 ? (
                        <p className="text-gray-500">{t('noConversations')}</p>
                    ) : (
                        <div className="space-y-2">
                            {conversations.map((conv) => (
                                <button
                                    key={conv.userId}
                                    onClick={() => router.push(`/dashboard/messages?userId=${conv.userId}&userName=${conv.userEmail}`)}
                                    className="flex w-full items-center justify-between rounded-lg border border-gray-200 p-4 hover:bg-gray-50"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-600">
                                            {conv.userEmail[0].toUpperCase()}
                                        </div>
                                        <div className="text-left">
                                            <p className="font-medium text-gray-900">{conv.userEmail}</p>
                                            <p className="text-sm text-gray-500 truncate max-w-[200px]">{conv.lastMessage}</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs text-gray-400">
                                            {new Date(conv.lastMessageTime).toLocaleDateString()}
                                        </p>
                                        {conv.unreadCount > 0 && (
                                            <span className="mt-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-xs text-white">
                                                {conv.unreadCount}
                                            </span>
                                        )}
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-[calc(100vh-4rem)] flex-col">
            {/* Header */}
            <div className="border-b border-gray-200 bg-white p-4">
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => router.back()}
                        className="text-gray-600 hover:text-gray-900"
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <div>
                        <h2 className="font-semibold text-gray-900">{userName || 'User'}</h2>
                        <p className="text-sm text-gray-500">{t('activeNow')}</p>
                    </div>
                </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto bg-gray-50 p-4">
                {loading ? (
                    <p className="text-center text-gray-500">{t('loadingMessages')}</p>
                ) : messages.length === 0 ? (
                    <p className="text-center text-gray-500">{t('noMessages')}</p>
                ) : (
                    <div className="space-y-4">
                        {messages.map((msg) => {
                            const isOwn = msg.sender.id !== userId;
                            const isEditing = editingMessageId === msg.id;

                            return (
                                <div
                                    key={msg.id}
                                    className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                                >
                                    <div className={`relative group max-w-[70%]`}>
                                        {isEditing ? (
                                            <div className="rounded-lg bg-white p-3 shadow-sm border border-blue-500">
                                                <textarea
                                                    value={editContent}
                                                    onChange={(e) => setEditContent(e.target.value)}
                                                    className="w-full resize-none rounded border border-gray-300 p-2 text-sm focus:border-blue-500 focus:outline-none"
                                                    rows={3}
                                                    autoFocus
                                                />
                                                <div className="mt-2 flex gap-2 justify-end">
                                                    <button
                                                        onClick={handleCancelEdit}
                                                        className="rounded-lg px-3 py-1 text-sm text-gray-600 hover:bg-gray-100"
                                                    >
                                                        <X size={16} />
                                                    </button>
                                                    <button
                                                        onClick={handleSaveEdit}
                                                        className="rounded-lg bg-blue-600 px-3 py-1 text-sm text-white hover:bg-blue-700"
                                                    >
                                                        <Check size={16} />
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <>
                                                <div
                                                    className={`rounded-lg px-4 py-2 ${isOwn
                                                        ? 'bg-blue-600 text-white'
                                                        : 'bg-white text-gray-900'
                                                        }`}
                                                >
                                                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <p
                                                            className={`text-xs ${isOwn ? 'text-blue-100' : 'text-gray-500'
                                                                }`}
                                                        >
                                                            {new Date(msg.createdAt).toLocaleTimeString([], {
                                                                hour: '2-digit',
                                                                minute: '2-digit',
                                                            })}
                                                        </p>
                                                        {msg.isEdited && (
                                                            <span className={`text-xs italic ${isOwn ? 'text-blue-200' : 'text-gray-400'}`}>
                                                                {t('edited')}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Three-dot menu - only for own messages */}
                                                {isOwn && (
                                                    <div className="absolute -top-2 -right-2">
                                                        <button
                                                            onClick={() => setActiveMenuId(activeMenuId === msg.id ? null : msg.id)}
                                                            className="opacity-0 group-hover:opacity-100 p-1.5 rounded-full hover:bg-gray-300 transition-opacity bg-gray-200"
                                                        >
                                                            <MoreVertical size={14} className="text-gray-700" />
                                                        </button>

                                                        {activeMenuId === msg.id && (
                                                            <div className="absolute right-0 mt-1 w-32 rounded-lg bg-white shadow-lg border border-gray-200 py-1 z-10">
                                                                <button
                                                                    onClick={() => handleEdit(msg.id, msg.content)}
                                                                    className="flex w-full items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                                                >
                                                                    <Edit2 size={14} />
                                                                    {t('edit')}
                                                                </button>
                                                                <button
                                                                    onClick={() => handleDeleteClick(msg.id)}
                                                                    className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                                                                >
                                                                    <Trash2 size={14} />
                                                                    {t('delete')}
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                        <div ref={messagesEndRef} />
                    </div>
                )}
            </div>

            {/* Input */}
            <div className="border-t border-gray-200 bg-white p-4">
                <div className="flex gap-2">
                    <textarea
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder={t('typeMessage')}
                        className="flex-1 resize-none rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        rows={1}
                    />
                    <button
                        onClick={handleSend}
                        disabled={sending || !newMessage.trim()}
                        className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Send size={18} />
                    </button>
                </div>
            </div>

            {/* Delete Confirmation Modal */}
            {showDeleteModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
                    <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
                        <h3 className="text-lg font-semibold text-gray-900">{t('deleteMessage')}</h3>
                        <p className="mt-2 text-sm text-gray-600">
                            {t('deleteConfirmation')}
                        </p>
                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                onClick={() => {
                                    setShowDeleteModal(false);
                                    setMessageToDelete(null);
                                }}
                                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                            >
                                {t('cancel')}
                            </button>
                            <button
                                onClick={handleConfirmDelete}
                                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                            >
                                {t('delete')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
