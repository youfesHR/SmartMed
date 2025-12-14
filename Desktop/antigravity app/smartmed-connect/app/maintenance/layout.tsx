import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'System Maintenance | SmartMed Connect',
    description: 'Platform is under maintenance',
};

export default function MaintenanceLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en">
            <body>{children}</body>
        </html>
    );
}
