'use client';

import LanguageSwitcher from '@/components/LanguageSwitcher';

import { useState, useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { Bell, Search, X } from 'lucide-react';
import { Link } from '@/i18n/routing';

interface HeaderProps {
    userEmail: string;
    userRole: string;
}

interface Notification {
    id: string;
    title: string;
    message: string;
    type: string;
    isRead: boolean;
    createdAt: string;
}

export default function Header({ userEmail, userRole }: HeaderProps) {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [showNotifications, setShowNotifications] = useState(false);
    const [profilePicture, setProfilePicture] = useState<string>('');
    const [isProfileComplete, setIsProfileComplete] = useState(true);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const [userName, setUserName] = useState<string>('');

    useEffect(() => {
        fetchNotifications();
        fetchUserDetails();
        checkProfileCompletion();

        // Close dropdown when clicking outside
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setShowNotifications(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const fetchNotifications = async () => {
        try {
            const res = await fetch('/api/notifications');
            if (res.ok) {
                const data = await res.json();
                setNotifications(data.notifications || []);
                setUnreadCount(data.unreadCount || 0);
            }
        } catch (error) {
            console.error('Fetch notifications error:', error);
        }
    };

    const fetchUserDetails = async () => {
        try {
            const res = await fetch('/api/user/profile');
            if (res.ok) {
                const data = await res.json();
                setProfilePicture(data.profilePicture || '');
                if (data.profile) {
                    setUserName(`${data.profile.firstName} ${data.profile.lastName}`);
                }
            }
        } catch (error) {
            console.error('Fetch user details error:', error);
        }
    };

    const checkProfileCompletion = async () => {
        try {
            const res = await fetch('/api/user/profile');
            if (res.ok) {
                const data = await res.json();
                const profile = data.profile || data;
                setIsProfileComplete(profile.isProfileComplete !== false);
            }
        } catch (error) {
            console.error('Check profile completion error:', error);
        }
    };

    const markAsRead = async () => {
        if (unreadCount === 0) return;

        try {
            await fetch('/api/notifications', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ markAll: true }),
            });
            setUnreadCount(0);
            setNotifications(notifications.map(n => ({ ...n, isRead: true })));
        } catch (error) {
            console.error('Mark as read error:', error);
        }
    };

    const toggleNotifications = () => {
        if (!showNotifications) {
            markAsRead();
        }
        setShowNotifications(!showNotifications);
    };

    return (
        <>
            {/* Profile Completion Reminder */}
            {!isProfileComplete && (userRole === 'PATIENT' || userRole === 'DOCTOR') && (
                <div className="bg-yellow-50 border-b border-yellow-200 px-6 py-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <svg className="w-5 h-5 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                            <p className="text-sm font-medium text-yellow-800">
                                Complete your profile to unlock all features
                            </p>
                        </div>
                        <Link
                            href="/dashboard/settings"
                            className="text-sm font-medium text-yellow-800 hover:text-yellow-900 underline"
                        >
                            Complete Now
                        </Link>
                    </div>
                </div>
            )}

            <header className="flex h-16 items-center justify-between border-b border-white/20 bg-white/80 backdrop-blur-md px-6 shadow-sm transition-all duration-300">
                <div className="relative w-64 group">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400 group-focus-within:text-blue-500 transition-colors">
                        <Search size={18} />
                    </span>
                    <input
                        type="text"
                        className="w-full rounded-xl border border-gray-200/50 bg-white/50 py-2 pl-10 pr-4 text-sm shadow-sm backdrop-blur-sm transition-all duration-200 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 hover:bg-white/80"
                        placeholder="Search..."
                    />
                </div>

                <div className="flex items-center gap-4">
                    <LanguageSwitcher />

                    {/* Notifications */}
                    <div className="relative" ref={dropdownRef}>
                        <button
                            onClick={toggleNotifications}
                            className="relative rounded-full p-2 text-gray-500 hover:bg-gray-100 focus:outline-none"
                        >
                            <Bell size={20} />
                            {unreadCount > 0 && (
                                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500"></span>
                            )}
                        </button>

                        {/* Dropdown */}
                        {showNotifications && (
                            <div className="absolute right-0 mt-2 w-80 rounded-xl bg-white shadow-lg ring-1 ring-black ring-opacity-5 z-50">
                                <div className="flex items-center justify-between border-b border-gray-100 p-4">
                                    <h3 className="font-semibold text-gray-900">Notifications</h3>
                                    <button onClick={() => setShowNotifications(false)} className="text-gray-400 hover:text-gray-600">
                                        <X size={16} />
                                    </button>
                                </div>
                                <div className="max-h-96 overflow-y-auto">
                                    {notifications.length === 0 ? (
                                        <div className="p-4 text-center text-sm text-gray-500">
                                            No notifications
                                        </div>
                                    ) : (
                                        <div className="divide-y divide-gray-100">
                                            {notifications.map((notification) => (
                                                <div key={notification.id} className={`p-4 hover:bg-gray-50 ${!notification.isRead ? 'bg-blue-50' : ''}`}>
                                                    <p className="text-sm font-medium text-gray-900">{notification.title}</p>
                                                    <p className="text-sm text-gray-600">{notification.message}</p>
                                                    <p className="mt-1 text-xs text-gray-400">
                                                        {new Date(notification.createdAt).toLocaleDateString()}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    <Link href="/dashboard/settings" className="flex items-center gap-3 hover:bg-gray-50 rounded-lg p-2 transition-colors cursor-pointer">
                        {profilePicture ? (
                            <img
                                src={profilePicture}
                                alt="Profile"
                                className="h-8 w-8 rounded-full object-cover border-2 border-blue-100"
                            />
                        ) : (
                            <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                                {(userName || userEmail)[0].toUpperCase()}
                            </div>
                        )}
                        <div className="hidden md:block">
                            <p className="text-sm font-medium text-gray-700">{userName || userEmail}</p>
                            <p className="text-xs text-gray-500 capitalize">{userRole.toLowerCase()}</p>
                        </div>
                    </Link>
                </div>
            </header>
        </>
    );
}
