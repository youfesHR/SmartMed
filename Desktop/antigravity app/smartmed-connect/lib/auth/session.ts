import { cookies } from 'next/headers';
import { verifyToken } from './jwt';

export async function getSession() {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth_token')?.value || cookieStore.get('auth-token')?.value;

    if (!token) return null;

    return verifyToken(token);
}

export async function requireAuth() {
    const session = await getSession();
    if (!session) {
        throw new Error('Unauthorized');
    }
    return session;
}

export async function requireRole(allowedRoles: string[]) {
    const session = await requireAuth();
    if (!allowedRoles.includes(session.role)) {
        throw new Error('Forbidden');
    }
    return session;
}
