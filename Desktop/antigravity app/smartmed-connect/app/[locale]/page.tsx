import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import LanguageSwitcher from '@/components/LanguageSwitcher';

export default function Home() {
  const t = useTranslations('HomePage');
  const tAuth = useTranslations('Auth');

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 dark:bg-black p-4 relative">
      <div className="absolute top-4 right-4">
        <LanguageSwitcher />
      </div>
      <main className="flex flex-col items-center gap-8 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-blue-600 dark:text-blue-400 sm:text-6xl">
          {t('title')}
        </h1>
        <p className="text-lg text-zinc-600 dark:text-zinc-400">
          {t('subtitle')}
        </p>

        <div className="flex gap-4">
          <Link
            href="/login"
            className="rounded-full bg-blue-600 px-6 py-3 text-white transition-colors hover:bg-blue-700"
          >
            {tAuth('login')}
          </Link>
          <Link
            href="/signup"
            className="rounded-full border border-blue-600 px-6 py-3 text-blue-600 transition-colors hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/20"
          >
            {tAuth('signup')}
          </Link>
        </div>
      </main>
    </div>
  );
}
