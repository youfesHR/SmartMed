'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type Peer from 'peerjs';

interface PeerVideoRoomProps {
    appointmentId: string;
    isDoctor: boolean;
    userName: string;
    onLeave?: () => void;
}

export default function PeerVideoRoom({ appointmentId, isDoctor, userName, onLeave }: PeerVideoRoomProps) {
    const [peer, setPeer] = useState<Peer | null>(null);
    const [myPeerId, setMyPeerId] = useState<string>('');
    const [remotePeerId, setRemotePeerId] = useState<string>('');
    const [callStatus, setCallStatus] = useState<'initializing' | 'waiting' | 'calling' | 'connected' | 'ended'>('initializing');
    const [stream, setStream] = useState<MediaStream | null>(null);
    const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
    const [debugPollData, setDebugPollData] = useState<any>(null);

    // Recording states
    const [isRecording, setIsRecording] = useState(false);
    const [showConsentDialog, setShowConsentDialog] = useState(false);
    const [recordedChunks, setRecordedChunks] = useState<Blob[]>([]);
    const [recordingDuration, setRecordingDuration] = useState(0);
    const [isUploading, setIsUploading] = useState(false);

    const localVideoRef = useRef<HTMLVideoElement>(null);
    const remoteVideoRef = useRef<HTMLVideoElement>(null);
    const router = useRouter();
    const pollInterval = useRef<NodeJS.Timeout | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const recordingStartTime = useRef<number>(0);

    useEffect(() => {
        let mounted = true;

        const initPeer = async () => {
            try {
                const PeerModule = await import('peerjs');
                const PeerConstructor = PeerModule.default || PeerModule;

                const randomSuffix = Math.random().toString(36).substring(7);
                const role = isDoctor ? 'doc' : 'pat';
                const newId = `smartmed-${role}-${appointmentId}-${randomSuffix}`;

                // @ts-ignore
                const newPeer = new PeerConstructor(newId, {
                    debug: 2,
                    config: {
                        iceServers: [
                            { urls: 'stun:stun.l.google.com:19302' },
                            { urls: 'stun:global.stun.twilio.com:3478' }
                        ]
                    }
                });

                newPeer.on('open', async (id: string) => {
                    if (mounted) {
                        console.log('My Peer ID is: ' + id);
                        setMyPeerId(id);
                        setCallStatus('waiting');

                        await fetch('/api/consultation/signal', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ appointmentId, peerId: id })
                        });

                        startPolling();
                    }
                });

                newPeer.on('call', (call: any) => {
                    console.log('Incoming call from:', call.peer);
                    navigator.mediaDevices.getUserMedia({ video: true, audio: true })
                        .then((mediaStream) => {
                            if (mounted) {
                                setStream(mediaStream);
                                if (localVideoRef.current) localVideoRef.current.srcObject = mediaStream;

                                call.answer(mediaStream);

                                call.on('stream', (remoteStream: MediaStream) => {
                                    if (mounted) {
                                        setRemoteStream(remoteStream);
                                        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStream;
                                        setCallStatus('connected');
                                        stopPolling();
                                    }
                                });
                            }
                        });
                });

                newPeer.on('error', (err: any) => {
                    console.error('PeerJS error:', err);
                });

                if (mounted) setPeer(newPeer);
            } catch (e) {
                console.error('Failed to init PeerJS:', e);
            }
        };

        initPeer();

        return () => {
            mounted = false;
            stopPolling();
            if (peer) peer.destroy();
            if (stream) stream.getTracks().forEach(track => track.stop());
            if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
        };
    }, [appointmentId, isDoctor]);

    const startPolling = () => {
        if (pollInterval.current) return;

        pollInterval.current = setInterval(async () => {
            try {
                const res = await fetch(`/api/consultation/signal?appointmentId=${appointmentId}&t=${Date.now()}`, {
                    cache: 'no-store',
                    headers: {
                        'Pragma': 'no-cache',
                        'Cache-Control': 'no-cache'
                    }
                });
                const data = await res.json();
                setDebugPollData(data);

                if (data) {
                    const targetId = isDoctor ? data.patientPeerId : data.doctorPeerId;
                    if (targetId) {
                        console.log('Found target peer:', targetId);
                        setRemotePeerId(targetId);
                    }
                }
            } catch (e) {
                console.error('Polling error:', e);
            }
        }, 3000);
    };

    const stopPolling = () => {
        if (pollInterval.current) {
            clearInterval(pollInterval.current);
            pollInterval.current = null;
        }
    };

    const startCall = () => {
        if (!peer || !remotePeerId) {
            alert("Waiting for the other person to join...");
            return;
        }

        if (peer.disconnected) {
            console.warn("Peer disconnected, reconnecting...");
            peer.reconnect();
        }

        setCallStatus('calling');

        navigator.mediaDevices.getUserMedia({ video: true, audio: true })
            .then((mediaStream) => {
                setStream(mediaStream);
                if (localVideoRef.current) localVideoRef.current.srcObject = mediaStream;

                try {
                    // @ts-ignore
                    const call = peer.call(remotePeerId, mediaStream);

                    if (!call) {
                        throw new Error("Call connection failed (returned null)");
                    }

                    call.on('stream', (remoteStream: MediaStream) => {
                        setRemoteStream(remoteStream);
                        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStream;
                        setCallStatus('connected');
                        stopPolling();
                    });

                    call.on('close', () => {
                        setCallStatus('ended');
                    });

                    call.on('error', (err: any) => {
                        console.error('Call error:', err);
                        setCallStatus('waiting');
                        alert('Call failed. Please try again.');
                    });
                } catch (e) {
                    console.error("Peer call exception:", e);
                    setCallStatus('waiting');
                    alert('Could not establish connection. Please try refreshing.');
                }
            })
            .catch(err => {
                console.error('Failed to get local stream', err);
                alert('Could not access camera/microphone');
                setCallStatus('waiting');
            });
    };

    const startRecording = () => {
        if (!isDoctor) return; // Only doctor can record
        setShowConsentDialog(true);
    };

    const handleConsentAccept = async () => {
        setShowConsentDialog(false);

        try {
            if (!stream || !remoteStream) {
                alert('Both video streams must be active to record');
                return;
            }

            // Combine local and remote streams
            const combinedStream = new MediaStream();
            stream.getAudioTracks().forEach(track => combinedStream.addTrack(track));
            stream.getVideoTracks().forEach(track => combinedStream.addTrack(track));
            remoteStream.getAudioTracks().forEach(track => combinedStream.addTrack(track));
            remoteStream.getVideoTracks().forEach(track => combinedStream.addTrack(track));

            // Create MediaRecorder with medium quality
            const options = {
                mimeType: 'video/webm;codecs=vp8,opus',
                videoBitsPerSecond: 1000000 // 1 Mbps for medium quality
            };

            const recorder = new MediaRecorder(combinedStream, options);
            const chunks: Blob[] = [];

            recorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    chunks.push(event.data);
                }
            };

            recorder.onstop = async () => {
                const blob = new Blob(chunks, { type: 'video/webm' });
                await uploadRecording(blob);
            };

            recorder.start(1000); // Collect data every second
            mediaRecorderRef.current = recorder;
            setIsRecording(true);

            // Start duration counter
            recordingStartTime.current = Date.now();
            recordingIntervalRef.current = setInterval(() => {
                const elapsed = Math.floor((Date.now() - recordingStartTime.current) / 1000);
                setRecordingDuration(elapsed);
            }, 1000);

        } catch (error) {
            console.error('Failed to start recording:', error);
            alert('Failed to start recording');
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            if (recordingIntervalRef.current) {
                clearInterval(recordingIntervalRef.current);
            }
        }
    };

    const uploadRecording = async (blob: Blob) => {
        setIsUploading(true);
        try {
            const formData = new FormData();
            formData.append('video', blob, `consultation-${appointmentId}.webm`);
            formData.append('appointmentId', appointmentId);
            formData.append('duration', recordingDuration.toString());
            formData.append('consentGiven', 'true');

            const response = await fetch('/api/consultation/upload-recording', {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                throw new Error('Upload failed');
            }

            const result = await response.json();
            console.log('Recording uploaded successfully:', result);
            alert('Recording saved to patient medical records!');

        } catch (error) {
            console.error('Upload error:', error);
            alert('Failed to upload recording');
        } finally {
            setIsUploading(false);
        }
    };

    const endCall = async () => {
        // Stop recording if active
        if (isRecording) {
            stopRecording();
        }

        if (peer) peer.destroy();
        if (stream) stream.getTracks().forEach(track => track.stop());
        if (onLeave) onLeave();
        else router.back();
    };

    const formatDuration = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="w-full rounded-xl bg-gray-900 shadow-2xl overflow-hidden flex flex-col">
            {/* Consent Dialog */}
            {showConsentDialog && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-8 max-w-md">
                        <h3 className="text-xl font-bold mb-4">Recording Consent</h3>
                        <p className="text-gray-700 mb-6">
                            This consultation will be recorded and saved to the patient's medical records.
                            Both parties must consent to this recording.
                        </p>
                        <div className="flex gap-4">
                            <button
                                onClick={() => setShowConsentDialog(false)}
                                className="flex-1 px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleConsentAccept}
                                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                            >
                                I Consent
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Video Container */}
            <div className="relative h-[70vh] bg-black">
                {/* Recording Indicator */}
                {isRecording && (
                    <div className="absolute top-4 left-4 z-30 flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-full">
                        <div className="h-3 w-3 rounded-full bg-white animate-pulse"></div>
                        <span className="font-bold">REC {formatDuration(recordingDuration)}</span>
                    </div>
                )}

                {isUploading && (
                    <div className="absolute top-4 left-4 z-30 bg-blue-600 text-white px-4 py-2 rounded-full">
                        <span className="font-bold">Uploading...</span>
                    </div>
                )}

                <video
                    ref={remoteVideoRef}
                    autoPlay
                    playsInline
                    className="h-full w-full object-cover"
                />

                {!remoteStream && (
                    <div className="absolute inset-0 flex items-center justify-center text-white bg-gray-900/90 z-10">
                        <div className="text-center max-w-md px-6">
                            <div className="mb-6 flex justify-center">
                                <div className={`h-24 w-24 rounded-full flex items-center justify-center ${callStatus === 'calling' ? 'bg-yellow-500/20 animate-pulse' : 'bg-gray-800'}`}>
                                    <span className="text-4xl">
                                        {callStatus === 'calling' ? '📡' : '👋'}
                                    </span>
                                </div>
                            </div>

                            <h3 className="text-2xl font-bold mb-2">
                                {callStatus === 'calling' ? 'Calling...' : `Waiting for ${isDoctor ? 'Patient' : 'Doctor'}`}
                            </h3>

                            <p className="text-gray-400 mb-8">
                                {callStatus === 'calling'
                                    ? "Waiting for them to answer..."
                                    : remotePeerId
                                        ? "They are online! You can call now."
                                        : "Waiting for them to join the room..."}
                            </p>

                            <div className="space-y-4">
                                <div className="flex items-center justify-center gap-4 text-sm">
                                    <div className="flex items-center gap-2">
                                        <div className={`h-2.5 w-2.5 rounded-full ${myPeerId ? 'bg-green-500' : 'bg-red-500'}`}></div>
                                        <span>You</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className={`h-2.5 w-2.5 rounded-full ${remotePeerId ? 'bg-green-500' : 'bg-gray-500'}`}></div>
                                        <span>Them</span>
                                    </div>
                                </div>

                                {callStatus === 'waiting' && (
                                    <button
                                        onClick={startCall}
                                        disabled={!remotePeerId}
                                        className={`w-full rounded-full px-8 py-4 font-bold text-white transition shadow-lg ${remotePeerId
                                            ? 'bg-blue-600 hover:bg-blue-700 hover:scale-105 shadow-blue-600/30'
                                            : 'bg-gray-700 cursor-not-allowed opacity-50'
                                            }`}
                                    >
                                        {remotePeerId ? 'Start Call' : 'Waiting for Peer...'}
                                    </button>
                                )}

                                {callStatus === 'calling' && (
                                    <button
                                        onClick={() => setCallStatus('waiting')}
                                        className="text-sm text-gray-400 hover:text-white underline"
                                    >
                                        Cancel & Retry
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* Local Video (PIP) */}
                <div className="absolute bottom-4 right-4 h-32 w-48 overflow-hidden rounded-lg border-2 border-gray-700 bg-gray-800 shadow-lg z-20">
                    <video
                        ref={localVideoRef}
                        autoPlay
                        playsInline
                        muted
                        className="h-full w-full object-cover"
                    />
                    {!stream && (
                        <div className="absolute inset-0 flex items-center justify-center text-xs text-gray-500">
                            Camera Off
                        </div>
                    )}
                </div>
            </div>

            {/* Controls Bar */}
            <div className="flex items-center justify-center gap-4 bg-gray-900 p-6 border-t-2 border-gray-700 shrink-0 flex-wrap">
                <button
                    onClick={() => {
                        if (stream) {
                            const videoTrack = stream.getVideoTracks()[0];
                            videoTrack.enabled = !videoTrack.enabled;
                        }
                    }}
                    className="rounded-full bg-gray-700 p-4 text-white hover:bg-gray-600 transition-all hover:scale-110"
                    title="Toggle Camera"
                >
                    📷
                </button>
                <button
                    onClick={() => {
                        if (stream) {
                            const audioTrack = stream.getAudioTracks()[0];
                            audioTrack.enabled = !audioTrack.enabled;
                        }
                    }}
                    className="rounded-full bg-gray-700 p-4 text-white hover:bg-gray-600 transition-all hover:scale-110"
                    title="Toggle Mic"
                >
                    🎤
                </button>

                {/* Recording Button - Doctor Only */}
                {isDoctor && callStatus === 'connected' && (
                    <button
                        onClick={isRecording ? stopRecording : startRecording}
                        className={`rounded-full px-6 py-4 font-bold text-white transition-all hover:scale-110 ${isRecording
                            ? 'bg-red-600 hover:bg-red-700 animate-pulse'
                            : 'bg-purple-600 hover:bg-purple-700'
                            }`}
                        title={isRecording ? "Stop Recording" : "Start Recording"}
                    >
                        {isRecording ? '⏹️ Stop Recording' : '⏺️ Record'}
                    </button>
                )}

                <button
                    onClick={endCall}
                    className="rounded-full bg-red-600 px-8 py-4 text-white font-bold hover:bg-red-700 transition-all hover:scale-110 shadow-lg shadow-red-600/50 text-lg"
                    title="End Call"
                >
                    📞 End Call
                </button>
            </div>
        </div>
    );
}
