'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function MaintenanceChecker() {
    const router = useRouter();

    useEffect(() => {
        // Check maintenance status every 5 seconds
        const checkMaintenance = async () => {
            try {
                const res = await fetch('/api/system/maintenance');
                if (res.ok) {
                    const data = await res.json();

                    if (data.maintenanceMode && data.shouldLogout) {
                        // Force logout
                        await fetch('/api/auth/logout', { method: 'POST' });
                        window.location.href = '/maintenance';
                    }
                }
            } catch (error) {
                console.error('Maintenance check failed:', error);
            }
        };

        // Initial check
        checkMaintenance();

        // Set up interval
        const interval = setInterval(checkMaintenance, 5000);

        return () => clearInterval(interval);
    }, [router]);

    return null; // This component doesn't render anything
}
