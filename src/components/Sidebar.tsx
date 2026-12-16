import { useAuth } from '@clerk/clerk-react';
﻿import { Link, NavLink, useLocation } from 'react-router-dom';
import Icon, { type IconName } from './Icon';

const links: { label: string; path: string; icon: IconName; adminOnly?: boolean }[] = [
  { label: 'Counter', path: '/', icon: 'menu' },
  { label: 'Orders', path: '/orders', icon: 'orders', adminOnly: true },
  { label: 'Sales', path: '/daily-sales', icon: 'sales', adminOnly: true },
  { label: 'Inventory', path: '/inventory', icon: 'inventory' },
];

export default function Sidebar() {
  const { isSignedIn } = useAuth();
  const { pathname } = useLocation();

  return (
    <div className="counter-nav">
      <Link to="/" className="counter-brand" aria-label="BrewBatter home">
        <span className="counter-mark" aria-hidden="true">B</span>
        BrewBatter
      </Link>
      <nav aria-label="Main navigation">
        {links.filter(link => !link.adminOnly || isSignedIn).map(({ label, path, icon }) => {
          const isActive = path === '/' ? pathname === '/' || pathname.startsWith('/category/') : pathname === path || pathname.startsWith(path + '/');
          return (
            <NavLink key={path} to={path} end={path === '/'} className={isActive ? 'counter-nav-active' : ''} aria-current={isActive ? 'page' : undefined}>
              <Icon name={icon} className="size-4 shrink-0" />
              {label}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
