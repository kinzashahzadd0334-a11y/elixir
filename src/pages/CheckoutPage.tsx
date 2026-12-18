import React, { useState } from 'react';
import { CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Order, PaymentMethod } from '../types/elixir';
import { formatPKR, getSizePrices } from '../utils/currency';
import { SmartImage } from '../components/SmartImage';

const PAYMENT_OPTIONS: {
  id: PaymentMethod;
  title: string;
  note: string;
  isLive: boolean;
}[] = [
  {
    id: 'Cash on Delivery',
    title: 'Cash on Delivery (COD)',
    note: 'Pay in cash upon hand-delivery anywhere in Pakistan.',
    isLive: true,
  },
  {
    id: 'Bank Transfer (Demo)',
    title: 'Bank Transfer (Simulated Demo)',
    note: 'Demo preview only — not connected to a live banking gateway.',
    isLive: false,
  },
  {
    id: 'Easypaisa (Demo)',
    title: 'Easypaisa Mobile Wallet (Simulated Demo)',
    note: 'Demo preview only — not connected to live Easypaisa checkout.',
    isLive: false,
  },
  {
    id: 'JazzCash (Demo)',
    title: 'JazzCash Mobile Wallet (Simulated Demo)',
    note: 'Demo preview only — not connected to live JazzCash checkout.',
    isLive: false,
  },
];

const PAKISTAN_CITIES = [
  'Lahore',
  'Karachi',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Quetta',
  'Sialkot',
  'Other',
];

export function CheckoutPage() {
  const { cart, products, cartSummary, placeOrder, navigate, preferences } = useStore();

  const [name, setName] = useState(preferences.preferredName || '');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState(preferences.preferredCity || 'Lahore');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash on Delivery');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const validate = () => {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = 'Please enter your full name.';
    const digits = phone.replace(/[\s\-+]/g, '');
    if (!/^(\d{10,13})$/.test(digits)) {
      next.phone = 'Enter a valid Pakistan mobile number (e.g. 0300 1234567).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (address.trim().length < 8) {
      next.address = 'Please enter your complete street address and house/suite number.';
    }
    if (!city.trim()) next.city = 'Please select or enter a city.';
    if (!/^[A-Za-z0-9\-\s]{4,10}$/.test(postalCode.trim())) {
      next.postalCode = 'Enter a valid postal code (e.g. 54660).';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validate() || submitting) return;
    setSubmitting(true);
    try {
      const order = await placeOrder(
        {
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          address: address.trim(),
          city: city.trim(),
          postalCode: postalCode.trim(),
        },
        paymentMethod
      );
      setConfirmedOrder(order);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to complete your order right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="mx-auto max-w-3xl px-4 pt-28 pb-24 sm:px-6">
        <div className="border border-[#123B32]/25 bg-[#FAF7F2] p-8 sm:p-12">
          <div className="flex items-center gap-3 text-[#123B32]">
            <CheckCircle2 className="h-7 w-7" />
            <span className="text-xs font-semibold tracking-[0.2em] uppercase">
              Order Confirmed
            </span>
          </div>

          <h1 className="mt-4 font-serif-display text-3xl font-semibold text-[#171916] sm:text-4xl">
            Order #{confirmedOrder.id} Confirmed
          </h1>
          <p className="mt-2 text-sm text-[#171916]/75">
            Thank you, {confirmedOrder.customer.name}. Your order has been recorded with the
            ÉLIXIR Atelier and saved to your order history.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-4 border-y border-[#171916]/10 py-6 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs tracking-[0.14em] text-[#171916]/55 uppercase">
                Delivery Destination
              </p>
              <p className="mt-1.5 font-medium">{confirmedOrder.customer.name}</p>
              <p className="text-[#171916]/75">{confirmedOrder.customer.address}</p>
              <p className="text-[#171916]/75">
                {confirmedOrder.customer.city}, {confirmedOrder.customer.postalCode}
              </p>
              <p className="mt-1 text-xs text-[#171916]/65">{confirmedOrder.customer.phone}</p>
            </div>

            <div>
              <p className="text-xs tracking-[0.14em] text-[#171916]/55 uppercase">
                Payment State
              </p>
              <p className="mt-1.5 font-medium text-[#123B32]">
                {confirmedOrder.paymentMethod}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#171916]/70">
                {confirmedOrder.paymentNote}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-2.5 text-sm">
            {confirmedOrder.items.map((item) => (
              <div
                key={`${item.productId}-${item.size}`}
                className="flex items-center justify-between"
              >
                <span>
                  {item.productName} ({item.size}) × {item.quantity}
                </span>
                <span className="tabular-nums font-medium">{formatPKR(item.lineTotal)}</span>
              </div>
            ))}
            <div className="flex justify-between border-t border-[#171916]/10 pt-3 text-base font-semibold">
              <span>Total</span>
              <span className="tabular-nums text-[#123B32]">
                {formatPKR(confirmedOrder.total)}
              </span>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('/account')}
              className="bg-[#123B32] px-6 py-3 text-xs font-semibold tracking-[0.15em] text-[#F7F3EB] uppercase hover:bg-[#0C2923]"
            >
              View Order History
            </button>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="border border-[#171916]/25 px-6 py-3 text-xs font-semibold tracking-[0.15em] uppercase hover:border-[#123B32]"
            >
              Continue Exploring
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 pt-32 pb-24 text-center">
        <h1 className="font-serif-display text-4xl font-semibold text-[#171916]">
          Your Bag is Empty
        </h1>
        <p className="mt-3 text-sm text-[#171916]/70">
          Select a fragrance before proceeding to checkout.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 bg-[#123B32] px-7 py-3.5 text-xs font-semibold tracking-[0.16em] text-[#F7F3EB] uppercase"
        >
          Browse Fragrances
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pt-28 pb-24 sm:px-6 lg:px-8">
      <div className="border-b border-[#171916]/12 pb-6">
        <p className="text-xs tracking-[0.22em] text-[#123B32] uppercase">
          Client Dispatch · Pakistan
        </p>
        <h1 className="mt-2 font-serif-display text-4xl font-semibold text-[#171916]">
          Atelier Checkout
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12"
      >
        {/* Left Form */}
        <div className="space-y-8 lg:col-span-7">
          <div className="border border-[#171916]/12 bg-[#FAF7F2] p-6 sm:p-8">
            <h2 className="font-serif-display text-2xl font-semibold text-[#171916]">
              1. Recipient & Delivery Details
            </h2>

            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium tracking-wider text-[#171916]/75 uppercase">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ayesha Siddiqui"
                  className="mt-1.5 w-full border border-[#171916]/20 bg-[#F7F3EB] px-3.5 py-2.5 text-sm focus:border-[#123B32] focus:outline-none"
                />
                {errors.name && <p className="mt-1 text-xs text-red-700">{errors.name}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium tracking-wider text-[#171916]/75 uppercase">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+92 300 1234567"
                  className="mt-1.5 w-full border border-[#171916]/20 bg-[#F7F3EB] px-3.5 py-2.5 text-sm focus:border-[#123B32] focus:outline-none"
                />
                {errors.phone && <p className="mt-1 text-xs text-red-700">{errors.phone}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium tracking-wider text-[#171916]/75 uppercase">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="client@example.com"
                  className="mt-1.5 w-full border border-[#171916]/20 bg-[#F7F3EB] px-3.5 py-2.5 text-sm focus:border-[#123B32] focus:outline-none"
                />
                {errors.email && <p className="mt-1 text-xs text-red-700">{errors.email}</p>}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium tracking-wider text-[#171916]/75 uppercase">
                  Complete Street Address *
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House / Suite, Street, Sector or Phase"
                  className="mt-1.5 w-full border border-[#171916]/20 bg-[#F7F3EB] px-3.5 py-2.5 text-sm focus:border-[#123B32] focus:outline-none"
                />
                {errors.address && (
                  <p className="mt-1 text-xs text-red-700">{errors.address}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium tracking-wider text-[#171916]/75 uppercase">
                  City *
                </label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1.5 w-full border border-[#171916]/20 bg-[#F7F3EB] px-3.5 py-2.5 text-sm focus:border-[#123B32] focus:outline-none"
                >
                  {PAKISTAN_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                {errors.city && <p className="mt-1 text-xs text-red-700">{errors.city}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium tracking-wider text-[#171916]/75 uppercase">
                  Postal Code *
                </label>
                <input
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="e.g. 54660"
                  className="mt-1.5 w-full border border-[#171916]/20 bg-[#F7F3EB] px-3.5 py-2.5 text-sm focus:border-[#123B32] focus:outline-none"
                />
                {errors.postalCode && (
                  <p className="mt-1 text-xs text-red-700">{errors.postalCode}</p>
                )}
              </div>
            </div>
          </div>

          {/* Payment Options */}
          <div className="border border-[#171916]/12 bg-[#FAF7F2] p-6 sm:p-8">
            <h2 className="font-serif-display text-2xl font-semibold text-[#171916]">
              2. Payment Method
            </h2>
            <p className="mt-1 text-xs text-[#171916]/65">
              Digital wallet and bank transfer options below operate in simulated demo mode without
              charging real funds.
            </p>

            <div className="mt-5 space-y-3">
              {PAYMENT_OPTIONS.map((opt) => (
                <label
                  key={opt.id}
                  className={`flex cursor-pointer items-start gap-3 border p-4 transition-colors ${
                    paymentMethod === opt.id
                      ? 'border-[#123B32] bg-[#123B32]/5'
                      : 'border-[#171916]/15 bg-[#F7F3EB] hover:border-[#171916]/40'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === opt.id}
                    onChange={() => setPaymentMethod(opt.id)}
                    className="mt-1 accent-[#123B32]"
                  />
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#171916]">{opt.title}</span>
                      <span className="text-[11px] font-medium text-[#123B32]">
                        {opt.isLive ? 'Available Nationwide' : 'Simulated State'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#171916]/70">{opt.note}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Right Summary */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 border border-[#171916]/12 bg-[#FAF7F2] p-6 sm:p-8">
            <h2 className="font-serif-display text-2xl font-semibold text-[#171916]">
              Order Summary
            </h2>

            <ul className="mt-5 divide-y divide-[#171916]/10">
              {cart.map((item) => {
                const product = products.find((p) => p.id === item.productId);
                if (!product) return null;
                const linePrice = getSizePrices(product, item.size).discounted * item.quantity;

                return (
                  <li key={item.id} className="flex items-center gap-3.5 py-3.5">
                    <div className="h-14 w-12 shrink-0 overflow-hidden bg-[#E8DFD1]">
                      <SmartImage
                        src={product.images[0]}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-serif-display text-base font-semibold">
                        {product.name}
                      </p>
                      <p className="text-xs text-[#171916]/60">
                        {item.size} × {item.quantity}
                      </p>
                    </div>
                    <span className="tabular-nums text-sm font-medium">
                      {formatPKR(linePrice)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <div className="mt-5 space-y-2 border-t border-[#171916]/10 pt-4 text-sm">
              <div className="flex justify-between text-[#171916]/75">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatPKR(cartSummary.subtotal)}</span>
              </div>
              {cartSummary.promoDiscount > 0 && (
                <div className="flex justify-between text-xs text-[#123B32]">
                  <span>Courtesy Discount</span>
                  <span className="tabular-nums">-{formatPKR(cartSummary.promoDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#171916]/75">
                <span>Express Shipping</span>
                <span className="tabular-nums">
                  {cartSummary.shipping === 0
                    ? 'Complimentary'
                    : formatPKR(cartSummary.shipping)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#171916]/10 pt-3 text-base font-semibold">
                <span>Total Payable</span>
                <span className="tabular-nums text-[#123B32]">
                  {formatPKR(cartSummary.total)}
                </span>
              </div>
            </div>

            {submitError && (
              <p className="mt-4 border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                {submitError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 flex w-full items-center justify-center gap-2 bg-[#123B32] py-4 text-xs font-semibold tracking-[0.16em] text-[#F7F3EB] uppercase transition-colors hover:bg-[#0C2923] disabled:opacity-60"
            >
              <Lock className="h-3.5 w-3.5 text-[#C6A46C]" />
              {submitting ? 'Confirming Order...' : `Confirm Order (${formatPKR(cartSummary.total)})`}
            </button>

            <div className="mt-4 flex items-center justify-center gap-2 text-[11px] text-[#171916]/60">
              <ShieldCheck className="h-3.5 w-3.5 text-[#123B32]" />
              <span>Complimentary 2ml discovery sample included with every order</span>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
