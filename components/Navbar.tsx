'use client';

import Link from 'next/link';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { getPreferredPrivyWallet } from '../lib/privyWallet';

export function Navbar() {
  const { ready, authenticated, login, logout } = usePrivy();
  const { wallets } = useWallets();

  const address = getPreferredPrivyWallet(wallets)?.address;
  const shortAddress = address
    ? `${address.slice(0, 6)}...${address.slice(-4)}`
    : null;

  return (
    <header
      style={{
        background: 'var(--app-bg-primary)',
        borderBottom: '1px solid var(--app-border-secondary)',
      }}
      className='w-full flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4'
    >
      <nav className='flex items-center gap-3 sm:gap-6'>
        <Link
          href='/'
          style={{ color: 'var(--app-text-primary)' }}
          className='font-bold text-lg tracking-tight'
        >
          Deframe
        </Link>
        <Link href='/swap' className='app-nav-link hidden sm:block'>
          Swap
        </Link>
        <Link href='/earn' className='app-nav-link hidden sm:block'>
          Earn
        </Link>
      </nav>

      <div className='flex items-center gap-2 sm:gap-3'>
        {!ready ? (
          <div
            style={{ background: 'var(--app-bg-tertiary)' }}
            className='h-9 w-24 sm:w-32 rounded-lg animate-pulse'
          />
        ) : authenticated && shortAddress ? (
          <div className='flex items-center gap-2 sm:gap-3'>
            <span
              style={{
                color: 'var(--app-text-secondary)',
                background: 'var(--app-bg-tertiary)',
                border: '1px solid var(--app-border-secondary)',
              }}
              className='text-xs sm:text-sm px-2 sm:px-3 py-1.5 rounded-lg font-mono'
            >
              {shortAddress}
            </span>
            <button
              onClick={logout}
              style={{
                color: 'var(--app-text-secondary)',
                border: '1px solid var(--app-border-secondary)',
              }}
              className='text-xs sm:text-sm px-3 sm:px-4 py-1.5 rounded-lg transition-colors hover:opacity-80'
            >
              <span className='sm:hidden'>Sair</span>
              <span className='hidden sm:inline'>Disconnect</span>
            </button>
          </div>
        ) : (
          <button
            onClick={login}
            style={{ background: 'var(--app-brand-primary)' }}
            className='text-xs sm:text-sm font-semibold text-white px-4 sm:px-5 py-2 rounded-lg transition-opacity hover:opacity-90'
          >
            <span className='sm:hidden'>Conectar</span>
            <span className='hidden sm:inline'>Connect Wallet</span>
          </button>
        )}
      </div>
    </header>
  );
}

export default Navbar;
