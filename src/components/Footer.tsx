import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function NewsletterSection() {
  const { subscribeNewsletter } = useStore();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await subscribeNewsletter(email);
    setStatus(res);
    if (res.ok) setEmail('');
  };

  return (
    <section className="border-t border-[#171916]/10 bg-[#123B32] py-20 text-[#F7F3EB]">
      <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
        <p className="text-xs tracking-[0.22em] text-[#C6A46C] uppercase">
          Private Atelier Dispatches
        </p>
        <h2 className="mt-3 font-serif-display text-3xl font-semibold tracking-wide text-balance sm:text-5xl">
          ENTER THE WORLD OF ÉLIXIR
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#F7F3EB]/80">
          Receive invitations to small-batch extrait releases, private scent consultations, and
          seasonal botanical harvests.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mx-auto mt-8 flex max-w-md flex-col gap-2 sm:flex-row"
        >
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email address"
            aria-label="Email address for newsletter"
            className="flex-1 border border-[#C6A46C]/40 bg-[#0C2923] px-4 py-3 text-sm text-[#F7F3EB] placeholder:text-[#F7F3EB]/45 focus:border-[#C6A46C] focus:outline-none"
          />
          <button
            type="submit"
            className="flex items-center justify-center gap-2 bg-[#C6A46C] px-6 py-3 text-xs font-semibold tracking-[0.16em] text-[#171916] uppercase transition-colors hover:bg-[#DFC89E]"
          >
            Subscribe
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </form>

        {status && (
          <p
            role="status"
            className={`mt-3 text-xs ${
              status.ok ? 'text-[#DFC89E]' : 'text-red-300'
            }`}
          >
            {status.message}
          </p>
        )}
      </div>
    </section>
  );
}

export function Footer() {
  const { navigate, subscribeNewsletter } = useStore();
  const [footerEmail, setFooterEmail] = useState('');
  const [footerMsg, setFooterMsg] = useState<string | null>(null);

  const handleFooterSub = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await subscribeNewsletter(footerEmail);
    setFooterMsg(res.message);
    if (res.ok) setFooterEmail('');
  };

  return (
    <footer className="overflow-hidden border-t border-[#C6A46C]/25 bg-[#171916] text-[#F7F3EB]">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="font-serif-display text-3xl font-semibold tracking-[0.26em] text-[#F7F3EB]"
            >
              ÉLIXIR
            </button>
            <p className="mt-4 text-sm leading-relaxed text-[#F7F3EB]/70">
              An independent luxury fragrance house dedicated to rare botanical extracts,
              long-aged extraits, and sculptural glassmaking.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs tracking-[0.12em] text-[#C6A46C] uppercase">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="hover:underline"
              >
                Instagram
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                className="hover:underline"
              >
                Facebook
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://pinterest.com"
                target="_blank"
                rel="noreferrer"
                className="hover:underline"
              >
                Pinterest
              </a>
            </div>
          </div>

          {/* Maison & Shop */}
          <div className="min-w-0">
            <h3 className="text-xs font-semibold tracking-[0.18em] text-[#C6A46C] uppercase">
              Maison & Collections
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#F7F3EB]/75">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/shop')}
                  className="hover:text-[#C6A46C]"
                >
                  All Fragrances
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/collections')}
                  className="hover:text-[#C6A46C]"
                >
                  Curated Collections
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/finder')}
                  className="hover:text-[#C6A46C]"
                >
                  Scent Discovery Assistant
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/about')}
                  className="hover:text-[#C6A46C]"
                >
                  Our Craft & Philosophy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="hover:text-[#C6A46C]"
                >
                  Atelier Admin
                </button>
              </li>
            </ul>
          </div>

          {/* Client Care */}
          <div className="min-w-0">
            <h3 className="text-xs font-semibold tracking-[0.18em] text-[#C6A46C] uppercase">
              Client Care
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-[#F7F3EB]/75">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/support-contact')}
                  className="hover:text-[#C6A46C]"
                >
                  Customer Support
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/support-shipping')}
                  className="hover:text-[#C6A46C]"
                >
                  Shipping Information
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/support-returns')}
                  className="hover:text-[#C6A46C]"
                >
                  Return Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/support-privacy')}
                  className="hover:text-[#C6A46C]"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/support-terms')}
                  className="hover:text-[#C6A46C]"
                >
                  Terms & Conditions
                </button>
              </li>
            </ul>
          </div>

          {/* Footer Newsletter */}
          <div className="min-w-0">
            <h3 className="text-xs font-semibold tracking-[0.18em] text-[#C6A46C] uppercase">
              Journal & Releases
            </h3>
            <p className="mt-4 text-xs leading-relaxed text-[#F7F3EB]/65">
              Subscribe for early access to numbered extraits. Demo storage persists locally in your
              browser.
            </p>
            <form onSubmit={handleFooterSub} className="mt-3 flex border border-[#F7F3EB]/20">
              <input
                type="email"
                value={footerEmail}
                onChange={(e) => setFooterEmail(e.target.value)}
                placeholder="Email address"
                aria-label="Footer newsletter email"
                className="min-w-0 flex-1 bg-transparent px-3 py-2 text-xs text-[#F7F3EB] placeholder:text-[#F7F3EB]/40 focus:outline-none"
              />
              <button
                type="submit"
                className="bg-[#C6A46C] px-3 py-2 text-[11px] font-semibold tracking-wider text-[#171916] uppercase hover:bg-[#DFC89E]"
              >
                Join
              </button>
            </form>
            {footerMsg && <p className="mt-2 text-[11px] text-[#DFC89E]">{footerMsg}</p>}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-[#F7F3EB]/55 sm:flex-row">
          <p>© 2026 ÉLIXIR Haute Parfumerie. All rights reserved.</p>
          <p>Crafted with botanical distillations · Nationwide Pakistan Delivery</p>
        </div>
      </div>
    </footer>
  );
}
