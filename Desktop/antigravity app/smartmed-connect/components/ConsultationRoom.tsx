'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import DailyIframe from '@daily-co/daily-js';

interface ConsultationRoomProps {
    roomUrl: string;
    token: string;
    onLeave?: () => void;
}

export default function ConsultationRoom({ roomUrl, token, onLeave }: ConsultationRoomProps) {
    const callWrapperRef = useRef<HTMLDivElement>(null);
    const [loading, setLoading] = useState(true);
    const callFrameRef = useRef<any>(null);
    const router = useRouter();
    const isJoinedRef = useRef(false);

    useEffect(() => {
        if (!callWrapperRef.current || !roomUrl || !token) return;

        // Prevent multiple initializations
        if (callFrameRef.current) return;

        let isMounted = true;

        const initDaily = async () => {
            try {
                // Double check to prevent race conditions
                if (callFrameRef.current) return;

                console.log('Initializing Daily.co frame...');
                const callFrame = DailyIframe.createFrame(callWrapperRef.current as HTMLDivElement, {
                    iframeStyle: {
                        width: '100%',
                        height: '100%',
                        border: '0',
                        borderRadius: '12px',
                    },
                    showLeaveButton: true,
                    showFullscreenButton: true,
                });

                callFrameRef.current = callFrame;

                callFrame.on('left-meeting', () => {
                    if (onLeave) onLeave();
                    else router.back();
                });

                callFrame.on('loaded', () => {
                    if (isMounted) setLoading(false);
                });

                callFrame.on('error', (e: any) => {
                    console.error('Daily.co internal error:', e);
                });

                console.log('Joining room:', roomUrl);

                // Only join if we haven't already
                if (!isJoinedRef.current) {
                    isJoinedRef.current = true;
                    await callFrame.join({ url: roomUrl, token: token });
                }

            } catch (error: any) {
                console.error('Error joining Daily.co call:', error);
                if (isMounted) setLoading(false);
            }
        };

        initDaily();

        return () => {
            isMounted = false;
            isJoinedRef.current = false;
            if (callFrameRef.current) {
                console.log('Destroying Daily.co frame...');
                try {
                    callFrameRef.current.destroy();
                } catch (e) {
                    console.error('Error destroying frame:', e);
                }
                callFrameRef.current = null;
            }
        };
    }, [roomUrl, token, onLeave, router]);

    return (
        <div className="relative h-[80vh] w-full overflow-hidden rounded-xl bg-gray-900 shadow-2xl">
            {loading && (
                <div className="absolute inset-0 flex items-center justify-center text-white">
                    <div className="flex flex-col items-center gap-4">
                        <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent"></div>
                        <p>Connecting to secure room...</p>
                        <div className="mt-4 text-xs text-gray-400 font-mono text-center">
                            <p className="font-bold text-yellow-500">DEBUG INFO</p>
                            <p>URL: {roomUrl ? 'Present' : 'MISSING'}</p>
                            <p>Token: {token ? 'Present' : 'MISSING'}</p>
                        </div>
                    </div>
                </div>
            )}
            <div ref={callWrapperRef} className="h-full w-full" />
        </div>
    );
}
