'use client';

import { useState, useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { Mic, MicOff } from 'lucide-react';

interface VoiceInputProps {
    onTranscript: (text: string) => void;
    onStateChange?: (isListening: boolean) => void;
    language?: string;
    externalIsListening?: boolean;
    onStop?: () => void;
}

export default function VoiceInput({
    onTranscript,
    onStateChange,
    language = 'en-US',
    externalIsListening,
    onStop
}: VoiceInputProps) {
    const t = useTranslations('Chatbot');
    const [internalIsListening, setInternalIsListening] = useState(false);
    const isListening = externalIsListening ?? internalIsListening;

    const [isSupported, setIsSupported] = useState(true);
    const recognitionRef = useRef<any>(null);
    const onTranscriptRef = useRef(onTranscript);
    const isUserStoppedRef = useRef(false);

    // Audio Visualization Refs
    const audioContextRef = useRef<AudioContext | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const animationFrameRef = useRef<number | null>(null);

    // Keep the ref updated with the latest callback
    useEffect(() => {
        onTranscriptRef.current = onTranscript;
    }, [onTranscript]);

    // Synchronize internal state changes with parent
    const updateListeningState = (newState: boolean) => {
        setInternalIsListening(newState);
        onStateChange?.(newState);
    };

    // Start/Stop Visualizer
    useEffect(() => {
        if (isListening && typeof window !== 'undefined') {
            const startVisualizer = async () => {
                try {
                    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                    audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
                    analyserRef.current = audioContextRef.current.createAnalyser();
                    sourceRef.current = audioContextRef.current.createMediaStreamSource(stream);
                    sourceRef.current.connect(analyserRef.current);

                    analyserRef.current.fftSize = 64;
                    const bufferLength = analyserRef.current.frequencyBinCount;
                    const dataArray = new Uint8Array(bufferLength);

                    const draw = () => {
                        if (!canvasRef.current || !analyserRef.current) return;
                        const canvas = canvasRef.current;
                        const ctx = canvas.getContext('2d');
                        if (!ctx) return;

                        const width = canvas.width;
                        const height = canvas.height;

                        animationFrameRef.current = requestAnimationFrame(draw);

                        analyserRef.current.getByteFrequencyData(dataArray);

                        ctx.clearRect(0, 0, width, height);

                        const barWidth = (width / bufferLength) * 2.5;
                        let barHeight;
                        let x = 0;

                        for (let i = 0; i < bufferLength; i++) {
                            barHeight = dataArray[i] / 2;

                            const gradient = ctx.createLinearGradient(0, 0, 0, height);
                            gradient.addColorStop(0, '#3b82f6'); // Blue-500
                            gradient.addColorStop(1, '#60a5fa'); // Blue-400

                            ctx.fillStyle = gradient;
                            ctx.fillRect(x, height - barHeight, barWidth, barHeight);

                            x += barWidth + 1;
                        }
                    };

                    draw();
                } catch (err) {
                    console.error('Error initializing visualizer:', err);
                }
            };

            startVisualizer();
        }

        return () => {
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
                animationFrameRef.current = null;
            }
            if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
                audioContextRef.current.close().catch(console.error);
                audioContextRef.current = null;
            }
        };
    }, [isListening]);

    // Setup Speech Recognition
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const SpeechRecognition =
                (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

            if (!SpeechRecognition) {
                setIsSupported(false);
                return;
            }

            const recognition = new SpeechRecognition();
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.lang = language;

            recognition.onresult = (event: any) => {
                let final = '';
                for (let i = event.resultIndex; i < event.results.length; i++) {
                    const transcript = event.results[i][0].transcript;
                    if (event.results[i].isFinal) {
                        final += transcript + ' ';
                    }
                }

                if (final) {
                    onTranscriptRef.current(final.trim());
                }
            };

            recognition.onerror = (event: any) => {
                if (event.error === 'aborted' || event.error === 'no-speech') return;
                console.error('Speech recognition error:', event.error);
                if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
                    updateListeningState(false);
                    isUserStoppedRef.current = true;
                }
            };

            recognition.onend = () => {
                if (!isUserStoppedRef.current) {
                    try {
                        recognition.start();
                    } catch (e) {
                        // ignore
                    }
                } else {
                    updateListeningState(false);
                }
            };

            recognitionRef.current = recognition;
        }

        return () => {
            if (recognitionRef.current) {
                isUserStoppedRef.current = true;
                recognitionRef.current.abort();
            }
        };
    }, [language]);

    // React to state changes to start/stop recognition
    useEffect(() => {
        if (!recognitionRef.current) return;

        if (isListening) {
            try {
                // Check if already started to avoid errors
                recognitionRef.current.start();
            } catch (e) {
                // Already started or busy
            }
            isUserStoppedRef.current = false;
        } else {
            recognitionRef.current.stop();
            isUserStoppedRef.current = true;
        }
    }, [isListening]);

    const toggleListening = () => {
        const newState = !isListening;

        if (externalIsListening !== undefined) {
            // Controlled mode: notify parent
            onStateChange?.(newState);
        } else {
            // Uncontrolled mode: update internal
            setInternalIsListening(newState);
            onStateChange?.(newState);
        }
    };

    if (!isSupported) return null;

    if (isListening) {
        return (
            <div className="flex items-center gap-3 bg-blue-50 px-4 py-2 rounded-full border border-blue-200 min-w-[200px]">
                <div className="flex flex-col">
                    <span className="text-xs font-semibold text-blue-600 animate-pulse">Saving...</span>
                </div>
                <canvas
                    ref={canvasRef}
                    width={100}
                    height={30}
                    className="opacity-80"
                />
            </div>
        );
    }

    return (
        <button
            type="button"
            onClick={toggleListening}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-blue-100 hover:text-blue-600 transition-all"
            title={t('startListening')}
        >
            <Mic size={20} />
        </button>
    );
}
