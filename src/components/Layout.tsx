import { type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { SignInButton, SignOutButton, useUser } from '@clerk/clerk-react';
import Icon from './Icon';
import Sidebar from './Sidebar';

interface LayoutProps {
  children: ReactNode;
  subtitle?: string;
  showBackButton?: boolean;
  headerAction?: {
    label: string;
    onClick: () => void;
    color?: 'green' | 'blue';
  };
}

export default function Layout({ children, subtitle, showBackButton, headerAction }: LayoutProps) {
  const navigate = useNavigate();
  const { isSignedIn, user } = useUser();

  return (
    <div className="counter-shell">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
      <header className="counter-header">
        <div className="counter-width counter-header-inner">
          <Sidebar />
          {isSignedIn ? (
            <SignOutButton>
              <button type="button" className="counter-button counter-button-quiet" aria-label={user?.firstName ? 'Sign out ' + user.firstName : 'Sign out'}>Sign out</button>
            </SignOutButton>
          ) : (
            <SignInButton mode="modal">
              <button type="button" className="counter-button counter-button-quiet">Admin sign in</button>
            </SignInButton>
          )}
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="counter-width counter-main">
        {subtitle && (
          <div className="counter-heading">
            <div>
              {showBackButton && <button type="button" className="counter-back" onClick={() => navigate(-1)}><Icon name="back" className="size-4" /> Back</button>}
              <h1>{subtitle}</h1>
            </div>
            {headerAction && isSignedIn && (
              <button type="button" className="counter-button counter-button-primary" onClick={headerAction.onClick}>{headerAction.label}</button>
            )}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
