import React, { useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { StoreProvider, useStore } from './context/StoreContext';
import { AnnouncementBar } from './components/AnnouncementBar';
import { Navbar } from './components/Navbar';
import { CartDrawer } from './components/CartDrawer';
import { SearchModal } from './components/SearchModal';
import { QuickViewModal } from './components/QuickViewModal';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { CollectionsPage } from './pages/CollectionsPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { FinderPage } from './pages/FinderPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { WishlistPage } from './pages/WishlistPage';
import { AboutPage } from './pages/AboutPage';
import { AccountPage } from './pages/AccountPage';
import { SupportPage } from './pages/SupportPage';
import { AdminPage } from './pages/AdminPage';

function AppShell() {
  const { route, toastMessage } = useStore();
  const [showAnnouncement, setShowAnnouncement] = useState(true);

  const renderPage = () => {
    if (route === '/' || route === '') return <HomePage />;
    if (route === '/shop') return <ShopPage />;
    if (route === '/collections') return <CollectionsPage />;
    if (route === '/finder') return <FinderPage />;
    if (route === '/about') return <AboutPage />;
    if (route === '/wishlist') return <WishlistPage />;
    if (route === '/checkout') return <CheckoutPage />;
    if (route === '/account') return <AccountPage />;
    if (route === '/admin') return <AdminPage />;
    if (route.startsWith('/support-')) return <SupportPage section={route} />;
    if (route.startsWith('/product/')) {
      const slug = route.replace('/product/', '');
      return <ProductDetailPage slug={slug} />;
    }
    return <HomePage />;
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F3EB] text-[#171916]">
      <AnnouncementBar
        visible={showAnnouncement}
        onDismiss={() => setShowAnnouncement(false)}
      />
      <Navbar hasAnnouncement={showAnnouncement} />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={route}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          >
            {renderPage()}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer />

      <CartDrawer />
      <SearchModal />
      <QuickViewModal />

      {/* Subtle Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            role="status"
            className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 border border-[#C6A46C]/45 bg-[#171916] px-5 py-3 text-xs font-medium tracking-wider text-[#F7F3EB] shadow-xl"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </MotionConfig>
  );
}
