import React, { useEffect, useState } from 'react';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../context/StoreContext';

export function Navbar({ hasAnnouncement }: { hasAnnouncement: boolean }) {
  const {
    route,
    navigate,
    wishlist,
    cartSummary,
    setIsCartOpen,
    setIsSearchOpen,
  } = useStore();

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isHeroRoute = route === '/';
  const solid = !isHeroRoute || scrolled;

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 48);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems: { label: string; action: () => void; active: boolean }[] = [
    {
      label: 'Home',
      action: () => navigate('/'),
      active: route === '/',
    },
    {
      label: 'Collections',
      action: () => navigate('/collections'),
      active: route === '/collections',
    },
    {
      label: 'Women',
      action: () => navigate('/shop', { audience: 'Women' }),
      active: false,
    },
    {
      label: 'Men',
      action: () => navigate('/shop', { audience: 'Men' }),
      active: false,
    },
    {
      label: 'Unisex',
      action: () => navigate('/shop', { audience: 'Unisex' }),
      active: false,
    },
    {
      label: 'Best Sellers',
      action: () => navigate('/shop', { badge: 'Best Sellers', sortBy: 'best-selling' }),
      active: false,
    },
    {
      label: 'About',
      action: () => navigate('/about'),
      active: route === '/about',
    },
  ];

  return (
    <>
      <header
        className={`fixed right-0 left-0 z-40 transition-all duration-300 ${
          hasAnnouncement && !scrolled ? 'top-9' : 'top-0'
        } ${
          solid
            ? 'border-b border-[#171916]/10 bg-[#F7F3EB]/95 text-[#171916] shadow-sm backdrop-blur-md'
            : 'bg-gradient-to-b from-[#171916]/65 to-transparent text-[#F7F3EB]'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          {/* Mobile menu button + Brand */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-10 w-10 items-center justify-center lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="font-serif-display text-2xl font-semibold tracking-[0.26em] whitespace-nowrap shrink-0"
            >
              ÉLIXIR
            </a>
          </div>

          {/* Center Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-6 text-[13px] tracking-[0.06em]"
          >
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.action}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#C6A46C] ${
                  item.active ? 'font-semibold text-[#C6A46C]' : ''
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right Utility Actions */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Search fragrances"
              className="flex h-10 w-10 items-center justify-center transition-colors hover:text-[#C6A46C]"
            >
              <Search className="h-[18px] w-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/account')}
              aria-label="Account and orders"
              className="flex h-10 w-10 items-center justify-center transition-colors hover:text-[#C6A46C]"
            >
              <User className="h-[18px] w-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/wishlist')}
              aria-label={`Wishlist (${wishlist.length} items)`}
              className="relative flex h-10 items-center gap-1 px-2 transition-colors hover:text-[#C6A46C]"
            >
              <Heart className="h-[18px] w-[18px]" />
              {wishlist.length > 0 && (
                <span className="tabular-nums text-[11px] font-semibold">
                  {wishlist.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label={`Shopping bag (${cartSummary.itemCount} items)`}
              className="relative flex h-10 items-center gap-1.5 px-2.5 transition-colors hover:text-[#C6A46C]"
            >
              <ShoppingBag className="h-[18px] w-[18px]" />
              <span className="tabular-nums text-xs font-semibold">
                {cartSummary.itemCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex bg-[#171916]/60 backdrop-blur-sm lg:hidden"
          >
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="flex h-full w-80 max-w-[85vw] flex-col justify-between bg-[#F7F3EB] p-6 text-[#171916]"
            >
              <div>
                <div className="flex items-center justify-between border-b border-[#171916]/10 pb-4">
                  <span className="font-serif-display text-2xl font-semibold tracking-[0.26em]">
                    ÉLIXIR
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close navigation menu"
                    className="flex h-11 w-11 items-center justify-center"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <nav className="mt-6 flex flex-col gap-1">
                  {navItems.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        item.action();
                        setMobileOpen(false);
                      }}
                      className="flex min-h-[44px] items-center justify-between border-b border-[#171916]/5 px-1 text-left text-base font-medium transition-colors hover:text-[#123B32]"
                    >
                      {item.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      navigate('/shop', { audience: 'All' });
                      setMobileOpen(false);
                    }}
                    className="flex min-h-[44px] items-center justify-between border-b border-[#171916]/5 px-1 text-left text-base font-medium"
                  >
                    All Fragrances
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('/finder');
                      setMobileOpen(false);
                    }}
                    className="flex min-h-[44px] items-center justify-between border-b border-[#171916]/5 px-1 text-left text-base font-medium text-[#123B32]"
                  >
                    Fragrance Finder
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigate('/admin');
                      setMobileOpen(false);
                    }}
                    className="flex min-h-[44px] items-center justify-between px-1 text-left text-sm text-[#171916]/70"
                  >
                    Atelier Admin
                  </button>
                </nav>
              </div>

              <div className="border-t border-[#171916]/10 pt-4 text-xs text-[#171916]/70">
                <p className="font-medium text-[#123B32]">ÉLIXIR Haute Parfumerie</p>
                <p className="mt-1">Complimentary shipping over PKR 15,000</p>
              </div>
            </motion.div>
            <div className="flex-1" onClick={() => setMobileOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
