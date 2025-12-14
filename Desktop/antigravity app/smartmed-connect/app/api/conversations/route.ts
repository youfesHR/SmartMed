import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { verifyToken } from '@/lib/auth/jwt';

// GET - Fetch list of conversations (users you've messaged with)
export async function GET(req: NextRequest) {
    try {
        const token = req.cookies.get('auth_token')?.value;
        if (!token) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const payload = await verifyToken(token);
        if (!payload) {
            return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
        }

        // Get all messages where user is sender or receiver
        const messages = await db.message.findMany({
            where: {
                OR: [
                    { senderId: payload.userId },
                    { receiverId: payload.userId },
                ],
            },
            include: {
                sender: {
                    select: {
                        id: true,
                        email: true,
                        role: true,
                    },
                },
                receiver: {
                    select: {
                        id: true,
                        email: true,
                        role: true,
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        });

        // Group by conversation partner
        const conversationsMap = new Map();

        for (const msg of messages) {
            const partnerId = msg.senderId === payload.userId ? msg.receiverId : msg.senderId;
            const partner = msg.senderId === payload.userId ? msg.receiver : msg.sender;

            if (!conversationsMap.has(partnerId)) {
                // Get unread count
                const unreadCount = await db.message.count({
                    where: {
                        senderId: partnerId,
                        receiverId: payload.userId,
                        isRead: false,
                    },
                });

                conversationsMap.set(partnerId, {
                    userId: partnerId,
                    userEmail: partner.email,
                    userRole: partner.role,
                    lastMessage: msg.content,
                    lastMessageTime: msg.createdAt,
                    unreadCount,
                });
            }
        }

        const conversations = Array.from(conversationsMap.values());

        return NextResponse.json({ conversations });
    } catch (error) {
        console.error('Fetch conversations error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
