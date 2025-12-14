import { db } from '@/lib/db';

export interface AuditLogData {
    action: string;
    entityType: string;
    entityId: string;
    userId: string;
    userRole: string;
    userName?: string;
    ipAddress?: string;
    userAgent?: string;
    metadata?: Record<string, any>;
    status: 'SUCCESS' | 'FAILED' | 'WARNING';
    errorMessage?: string;
}

/**
 * Create an audit log entry
 */
export async function createAuditLog(data: AuditLogData) {
    try {
        await db.auditLog.create({
            data: {
                action: data.action,
                entityType: data.entityType,
                entityId: data.entityId,
                userId: data.userId,
                userRole: data.userRole,
                userName: data.userName,
                ipAddress: data.ipAddress,
                userAgent: data.userAgent,
                metadata: data.metadata ? JSON.stringify(data.metadata) : null,
                status: data.status,
                errorMessage: data.errorMessage,
            },
        });
    } catch (error) {
        // Silently fail to avoid breaking the main operation
        console.error('Failed to create audit log:', error);
    }
}

/**
 * Helper to extract IP address from request
 */
export function getClientIP(request: Request): string | undefined {
    const forwarded = request.headers.get('x-forwarded-for');
    if (forwarded) {
        return forwarded.split(',')[0].trim();
    }
    return request.headers.get('x-real-ip') || undefined;
}

/**
 * Helper to get user agent from request
 */
export function getUserAgent(request: Request): string | undefined {
    return request.headers.get('user-agent') || undefined;
}

/**
 * Audit log action types
 */
export const AuditActions = {
    // Authentication
    USER_LOGIN: 'USER_LOGIN',
    USER_LOGOUT: 'USER_LOGOUT',
    USER_SIGNUP: 'USER_SIGNUP',

    // Prescriptions
    PRESCRIPTION_CREATED: 'PRESCRIPTION_CREATED',
    PRESCRIPTION_VIEWED: 'PRESCRIPTION_VIEWED',
    PRESCRIPTION_DELETED: 'PRESCRIPTION_DELETED',

    // Appointments
    APPOINTMENT_BOOKED: 'APPOINTMENT_BOOKED',
    APPOINTMENT_CANCELLED: 'APPOINTMENT_CANCELLED',
    APPOINTMENT_RESCHEDULED: 'APPOINTMENT_RESCHEDULED',
    APPOINTMENT_COMPLETED: 'APPOINTMENT_COMPLETED',

    // Medical Records
    MEDICAL_RECORD_UPLOADED: 'MEDICAL_RECORD_UPLOADED',
    MEDICAL_RECORD_VIEWED: 'MEDICAL_RECORD_VIEWED',
    MEDICAL_RECORD_DELETED: 'MEDICAL_RECORD_DELETED',

    // Clinical Data
    CLINICAL_DATA_CREATED: 'CLINICAL_DATA_CREATED',
    CLINICAL_DATA_UPDATED: 'CLINICAL_DATA_UPDATED',
    CLINICAL_DATA_DELETED: 'CLINICAL_DATA_DELETED',
    CLINICAL_DATA_EXPORTED: 'CLINICAL_DATA_EXPORTED',

    // Access Requests
    ACCESS_REQUEST_CREATED: 'ACCESS_REQUEST_CREATED',
    ACCESS_REQUEST_APPROVED: 'ACCESS_REQUEST_APPROVED',
    ACCESS_REQUEST_REJECTED: 'ACCESS_REQUEST_REJECTED',

    // Messages
    MESSAGE_SENT: 'MESSAGE_SENT',
    MESSAGE_EDITED: 'MESSAGE_EDITED',
    MESSAGE_DELETED: 'MESSAGE_DELETED',

    // Consultations
    CONSULTATION_STARTED: 'CONSULTATION_STARTED',
    CONSULTATION_ENDED: 'CONSULTATION_ENDED',
    CONSULTATION_RECORDED: 'CONSULTATION_RECORDED',

    // Admin Actions
    ADMIN_CREATED: 'ADMIN_CREATED',
    ADMIN_DEACTIVATED: 'ADMIN_DEACTIVATED',
    COMPLIANCE_EXPORT: 'COMPLIANCE_EXPORT',
    AUDIT_LOG_REVIEWED: 'AUDIT_LOG_REVIEWED',
    SETTINGS_UPDATED: 'SETTINGS_UPDATED',
} as const;
