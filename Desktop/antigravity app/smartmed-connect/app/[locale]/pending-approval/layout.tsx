import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Pending Approval | SmartMed Connect',
    description: 'Your account is pending admin approval',
};

export default function PendingApprovalLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <>{children}</>
    );
}
