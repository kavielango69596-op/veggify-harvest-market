import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Background } from './Background';
import { Footer } from './Footer';
import { MobileTabBar } from './MobileTabBar';
import { Navbar } from './Navbar';

export function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);
  return null;
}

export function StoreLayout() {
  const { pathname } = useLocation();
  return (
    <div className="flex min-h-screen flex-col">
      <Background />
      <Navbar />
      <main className="flex-1 pt-4 sm:pt-6"><Outlet /></main>
      <Footer slim={pathname !== '/'} />
      <MobileTabBar />
    </div>
  );
}
