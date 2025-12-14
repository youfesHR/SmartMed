const DAILY_API_KEY = process.env.DAILY_API_KEY || 'e87fc5607f1cdfc345f326d040fb34ae1820d8e05879240ba0803183a09e5007';

interface DailyRoom {
    id: string;
    name: string;
    url: string;
    privacy: 'public' | 'private';
}

export async function createRoom(roomName: string): Promise<DailyRoom> {
    const response = await fetch('https://api.daily.co/v1/rooms', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${DAILY_API_KEY}`,
        },
        body: JSON.stringify({
            name: roomName,
            privacy: 'private', // Secure room
            properties: {
                exp: Math.round(Date.now() / 1000) + 3600, // Expires in 1 hour
                enable_chat: true,
                start_video_off: false,
                start_audio_off: false,
            },
        }),
    });

    const data = await response.json();

    if (!response.ok) {
        // If room already exists, fetch it
        if (data.error === 'invalid-request-error' && data.info?.includes('already exists')) {
            return getRoom(roomName);
        }
        throw new Error(`Failed to create room: ${data.info || data.error}`);
    }

    return data;
}

export async function getRoom(roomName: string): Promise<DailyRoom> {
    const response = await fetch(`https://api.daily.co/v1/rooms/${roomName}`, {
        method: 'GET',
        headers: {
            Authorization: `Bearer ${DAILY_API_KEY}`,
        },
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(`Failed to get room: ${data.info || data.error}`);
    }

    return data;
}

export async function createToken(roomName: string, userName: string, isOwner: boolean = false): Promise<string> {
    const response = await fetch('https://api.daily.co/v1/meeting-tokens', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${DAILY_API_KEY}`,
        },
        body: JSON.stringify({
            properties: {
                room_name: roomName,
                user_name: userName,
                is_owner: isOwner,
                exp: Math.round(Date.now() / 1000) + 3600, // Expires in 1 hour
            },
        }),
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(`Failed to create token: ${data.info || data.error}`);
    }

    return data.token;
}
