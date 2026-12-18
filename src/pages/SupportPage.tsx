import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';

export function SupportPage({ section }: { section: string }) {
  const { navigate } = useStore();
  const [submitted, setSubmitted] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const handleInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.includes('@') || !message.trim()) return;
    setSubmitted(true);
    setName('');
    setEmail('');
    setMessage('');
  };

  const tabs = [
    { path: '/support-contact', label: 'Customer Support' },
    { path: '/support-shipping', label: 'Shipping Information' },
    { path: '/support-returns', label: 'Return Policy' },
    { path: '/support-privacy', label: 'Privacy Policy' },
    { path: '/support-terms', label: 'Terms & Conditions' },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 pt-28 pb-24 sm:px-6 lg:px-8">
      <div className="border-b border-[#171916]/12 pb-6">
        <p className="text-xs tracking-[0.22em] text-[#123B32] uppercase">Client Care</p>
        <h1 className="mt-2 font-serif-display text-4xl font-semibold text-[#171916]">
          ÉLIXIR Concierge & Policies
        </h1>

        <div className="mt-6 flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.path}
              type="button"
              onClick={() => navigate(t.path)}
              className={`border px-3.5 py-2 text-xs font-medium transition-colors ${
                section === t.path
                  ? 'border-[#123B32] bg-[#123B32] text-[#F7F3EB]'
                  : 'border-[#171916]/15 bg-[#FAF7F2] hover:border-[#123B32]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-10 border border-[#171916]/12 bg-[#FAF7F2] p-6 sm:p-10">
        {section === '/support-contact' && (
          <div>
            <h2 className="font-serif-display text-3xl font-semibold">Customer Support</h2>
            <p className="mt-2 text-sm text-[#171916]/75">
              Reach our fragrance specialists Monday–Saturday, 10:00 AM to 7:00 PM PKT.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-4 border-y border-[#171916]/10 py-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-[#171916]/60 uppercase">Concierge Email</p>
                <p className="mt-1 font-medium text-[#123B32]">concierge@elixirparfums.example</p>
              </div>
              <div>
                <p className="text-xs text-[#171916]/60 uppercase">Atelier Salon</p>
                <p className="mt-1 font-medium">Gulberg III, Lahore, Pakistan</p>
              </div>
            </div>

            {submitted ? (
              <div className="mt-6 border border-[#123B32]/30 bg-[#123B32]/5 p-5 text-sm text-[#123B32]">
                Thank you for contacting ÉLIXIR Client Care. Your demo inquiry has been recorded
                locally.
              </div>
            ) : (
              <form onSubmit={handleInquiry} className="mt-6 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your Name"
                    className="border border-[#171916]/20 bg-[#F7F3EB] px-3.5 py-2.5 text-sm focus:border-[#123B32] focus:outline-none"
                  />
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Your Email"
                    className="border border-[#171916]/20 bg-[#F7F3EB] px-3.5 py-2.5 text-sm focus:border-[#123B32] focus:outline-none"
                  />
                </div>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How may our fragrance specialists assist you?"
                  className="w-full border border-[#171916]/20 bg-[#F7F3EB] px-3.5 py-2.5 text-sm focus:border-[#123B32] focus:outline-none"
                />
                <button
                  type="submit"
                  className="bg-[#123B32] px-6 py-3 text-xs font-semibold tracking-[0.15em] text-[#F7F3EB] uppercase"
                >
                  Send Inquiry
                </button>
              </form>
            )}
          </div>
        )}

        {section === '/support-shipping' && (
          <div className="space-y-4 text-sm leading-relaxed text-[#171916]/85">
            <h2 className="font-serif-display text-3xl font-semibold text-[#171916]">
              Shipping Information
            </h2>
            <p>
              All orders across Pakistan are dispatched in protective double-walled presentation
              coffrets within 24 business hours.
            </p>
            <ul className="list-disc space-y-2 pl-5">
              <li>Orders above PKR 15,000 qualify for complimentary express courier delivery.</li>
              <li>Standard courier fee below PKR 15,000 is PKR 650 nationwide.</li>
              <li>Lahore, Islamabad, and Karachi deliveries arrive within 1–3 working days.</li>
              <li>Every flacon ships with a complimentary 2ml tester vial so you can sample before opening the sealed full bottle.</li>
            </ul>
          </div>
        )}

        {section === '/support-returns' && (
          <div className="space-y-4 text-sm leading-relaxed text-[#171916]/85">
            <h2 className="font-serif-display text-3xl font-semibold text-[#171916]">
              Return Policy
            </h2>
            <p>
              If your fragrance is not suited to your palate, unopened and sealed presentation boxes
              may be returned or exchanged within 14 days of delivery.
            </p>
            <p>
              Please test the complimentary 2ml discovery sample included in your parcel before
              breaking the cellophane seal on your 30ml, 50ml, or 100ml flacon.
            </p>
          </div>
        )}

        {section === '/support-privacy' && (
          <div className="space-y-4 text-sm leading-relaxed text-[#171916]/85">
            <h2 className="font-serif-display text-3xl font-semibold text-[#171916]">
              Privacy Policy
            </h2>
            <p>
              In this preview edition of ÉLIXIR, your shopping bag, wishlist, recently viewed
              items, newsletter subscriptions, and demo orders are persisted exclusively in your
              browser’s Local Storage and are never transmitted to third-party trackers.
            </p>
          </div>
        )}

        {section === '/support-terms' && (
          <div className="space-y-4 text-sm leading-relaxed text-[#171916]/85">
            <h2 className="font-serif-display text-3xl font-semibold text-[#171916]">
              Terms & Conditions
            </h2>
            <p>
              All prices are stated in Pakistani Rupees (PKR). Simulated digital wallet and bank
              transfer checkout states are provided for demonstration purposes only without live
              financial processing.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
