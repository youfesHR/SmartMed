import { ToastProvider } from '@/components/ui/Toast';
import '../globals.css';

export const metadata = {
    title: 'Complete Your Profile - SmartMed Connect',
    description: 'Complete your profile setup',
};

export default function ProfileSetupLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en">
            <body>
                <ToastProvider>{children}</ToastProvider>
            </body>
        </html>
    );
}
