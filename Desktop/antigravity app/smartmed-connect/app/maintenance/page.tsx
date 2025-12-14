'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, Settings } from 'lucide-react';

export default function MaintenancePage() {
    const [countdown, setCountdown] = useState(10);

    useEffect(() => {
        const interval = setInterval(() => {
            setCountdown((prev) => {
                if (prev <= 1) {
                    window.location.href = '/login';
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(interval);
    }, []);

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center">
                <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Settings className="text-orange-600" size={40} />
                </div>

                <h1 className="text-3xl font-bold text-gray-900 mb-4">
                    System Maintenance
                </h1>

                <div className="flex items-center justify-center gap-2 text-orange-600 mb-6">
                    <AlertTriangle size={20} />
                    <p className="font-medium">Platform Temporarily Unavailable</p>
                </div>

                <p className="text-gray-600 mb-8">
                    SmartMed Connect is currently undergoing scheduled maintenance.
                    Our team is working to improve your experience. Please check back shortly.
                </p>

                <div className="bg-gray-50 rounded-lg p-4">
                    <p className="text-sm text-gray-500 mb-2">Redirecting to login in</p>
                    <p className="text-4xl font-bold text-blue-600">{countdown}s</p>
                </div>
            </div>
        </div>
    );
}
