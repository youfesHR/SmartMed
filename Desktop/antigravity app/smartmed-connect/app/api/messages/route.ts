import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { verifyToken } from '@/lib/auth/jwt';

// GET - Fetch messages between current user and another user
export async function GET(req: NextRequest) {
    try {
        const token = req.cookies.get('auth_token')?.value;
        // console.log('API Messages: Token present?', !!token);

        if (!token) {
            console.log('API Messages: No token found');
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        if (!payload) {
            return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const otherUserId = searchParams.get('userId');

        if (!otherUserId) {
            return NextResponse.json({ error: 'User ID required' }, { status: 400 });
        }

        // Fetch messages between the two users
        const messages = await db.message.findMany({
            where: {
                OR: [
                    { senderId: payload.userId, receiverId: otherUserId },
                    { senderId: otherUserId, receiverId: payload.userId },
                ],
            },
            orderBy: { createdAt: 'asc' },
            include: {
                sender: {
                    select: {
                        id: true,
                        email: true,
                        role: true,
                    },
                },
            },
        });

        // Mark messages as read
        await db.message.updateMany({
            where: {
                senderId: otherUserId,
                receiverId: payload.userId,
                isRead: false,
            },
            data: { isRead: true },
        });

        return NextResponse.json({ messages });
    } catch (error) {
        console.error('Fetch messages error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// POST - Send a new message
export async function POST(req: NextRequest) {
    try {
        const token = req.cookies.get('auth_token')?.value;
        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        if (!payload) {
            return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
        }

        const { receiverId, content } = await req.json();

        if (!receiverId || !content) {
            return NextResponse.json({ error: 'Receiver ID and content required' }, { status: 400 });
        }

        // Create the message
        const message = await db.message.create({
            data: {
                senderId: payload.userId,
                receiverId,
                content,
            },
            include: {
                sender: {
                    select: {
                        id: true,
                        email: true,
                        role: true,
                    },
                },
            },
        });

        return NextResponse.json({ message });
    } catch (error) {
        console.error('Send message error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// PUT - Edit a message
export async function PUT(req: NextRequest) {
    try {
        const token = req.cookies.get('auth_token')?.value || req.cookies.get('auth-token')?.value;
        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        if (!payload) {
            return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
        }

        const { messageId, content } = await req.json();

        if (!messageId || !content) {
            return NextResponse.json({ error: 'Message ID and content required' }, { status: 400 });
        }

        // Verify the message exists and user is the sender
        const message = await db.message.findUnique({
            where: { id: messageId },
        });

        if (!message) {
            return NextResponse.json({ error: 'Message not found' }, { status: 404 });
        }

        if (message.senderId !== payload.userId) {
            return NextResponse.json({ error: 'You can only edit your own messages' }, { status: 403 });
        }

        // Update the message
        const updatedMessage = await db.message.update({
            where: { id: messageId },
            data: {
                content,
                isEdited: true,
                editedAt: new Date(),
            },
            include: {
                sender: {
                    select: {
                        id: true,
                        email: true,
                        role: true,
                    },
                },
            },
        });

        return NextResponse.json({ message: updatedMessage });
    } catch (error) {
        console.error('Edit message error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

// DELETE - Delete a message (for everyone)
export async function DELETE(req: NextRequest) {
    try {
        const token = req.cookies.get('auth_token')?.value || req.cookies.get('auth-token')?.value;
        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        if (!payload) {
            return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const messageId = searchParams.get('id');

        if (!messageId) {
            return NextResponse.json({ error: 'Message ID required' }, { status: 400 });
        }

        // Verify the message exists and user is the sender
        const message = await db.message.findUnique({
            where: { id: messageId },
        });

        if (!message) {
            return NextResponse.json({ error: 'Message not found' }, { status: 404 });
        }

        if (message.senderId !== payload.userId) {
            return NextResponse.json({ error: 'You can only delete your own messages' }, { status: 403 });
        }

        // Delete the message completely
        await db.message.delete({
            where: { id: messageId },
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error('Delete message error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
