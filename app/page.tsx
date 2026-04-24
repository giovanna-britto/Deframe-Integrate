import Link from 'next/link';

export default function Home() {
  return (
    <main className='min-h-screen flex flex-col items-center justify-center gap-10 sm:gap-12 px-6 sm:px-8'>
      <div className='text-center max-w-sm sm:max-w-lg'>
        <h1
          style={{ color: 'var(--app-text-primary)' }}
          className='text-3xl sm:text-4xl font-bold mb-3 sm:mb-4'
        >
          Deframe + Privy
        </h1>
        <p
          style={{ color: 'var(--app-text-secondary)' }}
          className='text-base sm:text-lg leading-relaxed'
        >
          Swap tokens and earn yield — powered by Deframe SDK
        </p>
      </div>

      <div className='flex flex-col sm:flex-row gap-3 sm:gap-4 w-full max-w-xs sm:w-auto'>
        <Link
          href='/swap'
          style={{ background: 'var(--app-brand-primary)' }}
          className='px-10 py-3.5 sm:py-4 rounded-xl text-white font-semibold text-base sm:text-lg transition-opacity hover:opacity-90 text-center'
        >
          Swap
        </Link>
        <Link
          href='/earn'
          style={{
            background: 'var(--app-bg-secondary)',
            border: '1px solid var(--app-border-secondary)',
            color: 'var(--app-text-primary)',
          }}
          className='px-10 py-3.5 sm:py-4 rounded-xl font-semibold text-base sm:text-lg transition-opacity hover:opacity-80 text-center'
        >
          Earn
        </Link>
      </div>
    </main>
  );
}
