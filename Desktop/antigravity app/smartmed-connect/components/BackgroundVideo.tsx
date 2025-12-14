'use client';

import { useEffect, useState } from 'react';

export default function BackgroundVideo() {
    const [offset, setOffset] = useState({ x: 0, y: 0 });

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            const x = (e.clientX / window.innerWidth - 0.5) * 20; // Move up to 20px
            const y = (e.clientY / window.innerHeight - 0.5) * 20;
            setOffset({ x, y });
        };

        window.addEventListener('mousemove', handleMouseMove);
        return () => window.removeEventListener('mousemove', handleMouseMove);
    }, []);

    return (
        <div className="fixed inset-0 -z-10 overflow-hidden bg-white">
            {/* Overlay for readability - much lighter */}
            <div className="absolute inset-0 bg-white/20 backdrop-blur-[0px] z-10" />

            <div
                className="absolute inset-[-50px] w-[calc(100%+100px)] h-[calc(100%+100px)] transition-transform duration-100 ease-out"
                style={{
                    transform: `translate(${offset.x}px, ${offset.y}px)`,
                    backgroundImage: 'url(/images/medical-bg.png)',
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                }}
            />
        </div>
    );
}
