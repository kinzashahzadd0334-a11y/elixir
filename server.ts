import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import { createServer as createHttpServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { INITIAL_ORDERS, INITIAL_PRODUCTS } from './src/data/catalog.ts';
import { calculateShipping, getSizePrices } from './src/utils/currency.ts';
import type {
  Audience,
  BottleSize,
  CollectionSlug,
  FragranceFamily,
  NewsletterEntry,
  Order,
  OrderLineItem,
  OrderStatus,
  PaymentMethod,
  Product,
} from './src/types/elixir.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const DATA_DIR = path.join(__dirname, 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_FAILED_ATTEMPTS = 8;
const ALLOW_PORT_FALLBACK = process.env.PORT === undefined;

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

interface AdminPasswordRecord {
  salt: string;
  hash: string;
  createdAt: string;
}

interface PersistedStore {
  products: Product[];
  orders: Order[];
  newsletterList: NewsletterEntry[];
  adminPasswordHash: AdminPasswordRecord | null;
}

interface SessionPayload {
  role: 'admin';
  jti: string;
  iat: number;
  exp: number;
}

interface RateRecord {
  count: number;
  windowStart: number;
  lockedUntil: number;
}

const activeSessions = new Map<string, number>();
const loginAttempts = new Map<string, RateRecord>();

let writeQueue: Promise<unknown> = Promise.resolve();

function enqueueStoreTask<T>(task: () => Promise<T>): Promise<T> {
  const run = writeQueue.then(task, task);
  writeQueue = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

function listenWithFallback(server: ReturnType<typeof createHttpServer>, port: number): Promise<number> {
  return new Promise((resolve, reject) => {
    const tryListen = (candidatePort: number) => {
      const onError = (error: NodeJS.ErrnoException) => {
        if (error.code === 'EADDRINUSE' && ALLOW_PORT_FALLBACK && candidatePort < 65535) {
          tryListen(candidatePort + 1);
          return;
        }
        reject(error);
      };

      server.once('error', onError);
      server.listen(candidatePort, HOST, () => {
        server.removeListener('error', onError);
        resolve(candidatePort);
      });
    };

    tryListen(port);
  });
}

function getEnvAdminPassword(): string {
  const val = process.env.ADMIN_PASSWORD ?? '';
  return val.length > 0 ? val : '';
}

function cloneSeedProducts(): Product[] {
  return structuredClone(INITIAL_PRODUCTS);
}

function cloneSeedOrders(): Order[] {
  return structuredClone(INITIAL_ORDERS);
}

async function ensureStore(): Promise<PersistedStore> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedStore>;
    return {
      products: Array.isArray(parsed.products) ? parsed.products : cloneSeedProducts(),
      orders: Array.isArray(parsed.orders) ? parsed.orders : cloneSeedOrders(),
      newsletterList: Array.isArray(parsed.newsletterList) ? parsed.newsletterList : [],
      adminPasswordHash:
        parsed.adminPasswordHash &&
        typeof parsed.adminPasswordHash.salt === 'string' &&
        typeof parsed.adminPasswordHash.hash === 'string'
          ? parsed.adminPasswordHash
          : null,
    };
  } catch {
    const initial: PersistedStore = {
      products: cloneSeedProducts(),
      orders: cloneSeedOrders(),
      newsletterList: [],
      adminPasswordHash: null,
    };
    await saveStoreAtomic(initial);
    return initial;
  }
}

async function saveStoreAtomic(store: PersistedStore): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempPath = `${STORE_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(store, null, 2), { encoding: 'utf8', mode: 0o600 });
  await fs.rename(tempPath, STORE_FILE);
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function hashPassword(password: string): AdminPasswordRecord {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return {
    salt,
    hash: derived,
    createdAt: new Date().toISOString(),
  };
}

function verifyScryptPassword(password: string, record: AdminPasswordRecord): boolean {
  const storedBuf = Buffer.from(record.hash, 'hex');
  const derivedBuf = crypto.scryptSync(password, record.salt, 64);
  if (storedBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(storedBuf, derivedBuf);
}

function createSessionToken(): { token: string; expiresAt: number } {
  const now = Date.now();
  const exp = now + SESSION_TTL_MS;
  const jti = crypto.randomBytes(18).toString('hex');
  const payload: SessionPayload = {
    role: 'admin',
    jti,
    iat: now,
    exp,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sigB64 = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  activeSessions.set(jti, exp);
  pruneExpiredSessions();

  return { token: `${payloadB64}.${sigB64}`, expiresAt: exp };
}

function pruneExpiredSessions(): void {
  const now = Date.now();
  for (const [jti, exp] of activeSessions.entries()) {
    if (exp <= now) {
      activeSessions.delete(jti);
    }
  }
}

function verifySessionToken(token: string): SessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (parsed.role !== 'admin' || !parsed.jti || typeof parsed.exp !== 'number') {
      return null;
    }
    const activeExp = activeSessions.get(parsed.jti);
    if (!activeExp || activeExp <= Date.now() || parsed.exp <= Date.now()) {
      activeSessions.delete(parsed.jti);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string') return '';
  if (!authHeader.startsWith('Bearer ')) return '';
  return authHeader.slice(7).trim();
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Authentication required. Please enter your admin password.' });
    return;
  }
  (req as Request & { adminSession?: SessionPayload }).adminSession = session;
  next();
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const record = loginAttempts.get(ip);
  if (!record) return { allowed: true };

  if (record.lockedUntil > now) {
    return {
      allowed: false,
      retryAfterSec: Math.ceil((record.lockedUntil - now) / 1000),
    };
  }

  if (now - record.windowStart > RATE_WINDOW_MS) {
    loginAttempts.delete(ip);
  }
  return { allowed: true };
}

function recordFailedAttempt(ip: string): void {
  const now = Date.now();
  const existing = loginAttempts.get(ip);
  if (!existing || now - existing.windowStart > RATE_WINDOW_MS) {
    loginAttempts.set(ip, { count: 1, windowStart: now, lockedUntil: 0 });
    return;
  }
  const nextCount = existing.count + 1;
  loginAttempts.set(ip, {
    count: nextCount,
    windowStart: existing.windowStart,
    lockedUntil: nextCount >= MAX_FAILED_ATTEMPTS ? now + RATE_WINDOW_MS : 0,
  });
}

const VALID_AUDIENCES: Audience[] = ['Women', 'Men', 'Unisex'];
const VALID_FAMILIES: FragranceFamily[] = ['Oud', 'Floral', 'Woody', 'Fresh', 'Amber'];
const VALID_COLLECTIONS: CollectionSlug[] = [
  'signature',
  'oud',
  'floral',
  'woody',
  'fresh',
  'exclusive',
];
const VALID_SIZES: BottleSize[] = ['30ml', '50ml', '100ml'];
const VALID_ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Preparing',
  'Dispatched',
  'Delivered',
  'Cancelled',
];
const VALID_PAYMENT_METHODS: PaymentMethod[] = [
  'Cash on Delivery',
  'Bank Transfer (Demo)',
  'Easypaisa (Demo)',
  'JazzCash (Demo)',
];

function isSafeImageSource(src: unknown): src is string {
  if (typeof src !== 'string') return false;
  const trimmed = src.trim();
  if (!trimmed || trimmed.length > 3_500_000) return false;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) {
    return !trimmed.includes('..');
  }
  if (/^https:\/\/[^\s"'<>]+$/i.test(trimmed)) {
    return true;
  }
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }
  return false;
}

function sanitizeString(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

function sanitizeNoteLayer(
  input: unknown,
  fallback: { ingredients: string[]; description: string; botanicalOrigin: string; accentHex: string }
) {
  if (!input || typeof input !== 'object') return fallback;
  const obj = input as Record<string, unknown>;
  const ingredients = Array.isArray(obj.ingredients)
    ? obj.ingredients
        .map((s) => sanitizeString(s, 60))
        .filter(Boolean)
        .slice(0, 12)
    : fallback.ingredients;
  const accentHex =
    typeof obj.accentHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(obj.accentHex.trim())
      ? obj.accentHex.trim()
      : fallback.accentHex;
  return {
    ingredients: ingredients.length > 0 ? ingredients : fallback.ingredients,
    description: sanitizeString(obj.description, 300, fallback.description),
    botanicalOrigin: sanitizeString(obj.botanicalOrigin, 120, fallback.botanicalOrigin),
    accentHex,
  };
}

function validateProductPayload(
  raw: unknown,
  existingProduct?: Product
): { ok: true; product: Product } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Invalid product payload.' };
  }
  const obj = raw as Record<string, unknown>;
  const name = sanitizeString(obj.name, 120);
  if (name.length < 2) {
    return { ok: false, error: 'Product name must be at least 2 characters.' };
  }

  const audience = VALID_AUDIENCES.includes(obj.audience as Audience)
    ? (obj.audience as Audience)
    : existingProduct?.audience ?? 'Unisex';
  const family = VALID_FAMILIES.includes(obj.family as FragranceFamily)
    ? (obj.family as FragranceFamily)
    : existingProduct?.family ?? 'Oud';
  const collection = VALID_COLLECTIONS.includes(obj.collection as CollectionSlug)
    ? (obj.collection as CollectionSlug)
    : existingProduct?.collection ?? 'signature';

  const originalPrice = Math.round(Number(obj.originalPrice));
  const rawDiscounted = Math.round(Number(obj.discountedPrice));
  if (!Number.isFinite(originalPrice) || originalPrice < 100 || originalPrice > 5_000_000) {
    return { ok: false, error: 'Original price must be between 100 and 5,000,000 PKR.' };
  }
  if (!Number.isFinite(rawDiscounted) || rawDiscounted < 100 || rawDiscounted > 5_000_000) {
    return { ok: false, error: 'Sale price must be between 100 and 5,000,000 PKR.' };
  }
  const discountedPrice = Math.min(originalPrice, rawDiscounted);

  const stock = Math.floor(Number(obj.stock));
  if (!Number.isFinite(stock) || stock < 0 || stock > 100_000) {
    return { ok: false, error: 'Stock must be a whole number between 0 and 100,000.' };
  }

  const slugBase = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const slug = slugBase || existingProduct?.slug || `fragrance-${Date.now().toString(36)}`;

  const rawImages = Array.isArray(obj.images) ? obj.images.filter(isSafeImageSource) : [];
  if (Array.isArray(obj.images) && obj.images.length > 0 && rawImages.length === 0) {
    return {
      ok: false,
      error: 'Product images must be PNG, JPEG, WEBP uploads or valid atelier image paths.',
    };
  }
  const images =
    rawImages.length > 0
      ? rawImages.slice(0, 6)
      : existingProduct?.images ?? ['/src/assets/images/perfume_royal_oud_1797334416434.jpg'];

  const rawSizes = Array.isArray(obj.sizes)
    ? obj.sizes.filter((s): s is BottleSize => VALID_SIZES.includes(s as BottleSize))
    : [];
  const sizes: BottleSize[] =
    rawSizes.length > 0 ? rawSizes : existingProduct?.sizes ?? ['30ml', '50ml', '100ml'];

  const rawNotes = (obj.notes && typeof obj.notes === 'object' ? obj.notes : {}) as Record<
    string,
    unknown
  >;

  const product: Product = {
    id: existingProduct ? existingProduct.id : `elx-${crypto.randomBytes(4).toString('hex')}`,
    slug,
    name,
    subtitle: sanitizeString(
      obj.subtitle,
      160,
      existingProduct?.subtitle ?? 'Extrait de Parfum · Bespoke Edition'
    ),
    audience,
    family,
    collection,
    originalPrice,
    discountedPrice,
    sizes,
    images,
    notes: {
      top: sanitizeNoteLayer(
        rawNotes.top,
        existingProduct?.notes.top ?? {
          ingredients: ['Calabrian Bergamot', 'Pink Pepper'],
          description: 'Bright citrus-spiced opening.',
          botanicalOrigin: 'Calabria',
          accentHex: '#C6A46C',
        }
      ),
      heart: sanitizeNoteLayer(
        rawNotes.heart,
        existingProduct?.notes.heart ?? {
          ingredients: ['Damask Rose', 'Aged Oud'],
          description: 'Rich resinous floral heart.',
          botanicalOrigin: 'Grasse & Assam',
          accentHex: '#7A4B2A',
        }
      ),
      base: sanitizeNoteLayer(
        rawNotes.base,
        existingProduct?.notes.base ?? {
          ingredients: ['Sandalwood', 'Golden Amber'],
          description: 'Warm long-lasting drydown.',
          botanicalOrigin: 'Mysore',
          accentHex: '#123B32',
        }
      ),
    },
    description: sanitizeString(
      obj.description,
      1500,
      existingProduct?.description ?? ''
    ),
    craftStory: sanitizeString(
      obj.craftStory,
      800,
      existingProduct?.craftStory ?? 'Aged in darkened vessels for seamless olfactive depth.'
    ),
    rating: existingProduct?.rating ?? 4.9,
    reviewCount: existingProduct?.reviewCount ?? 1,
    stock,
    isBestSeller:
      typeof obj.isBestSeller === 'boolean'
        ? obj.isBestSeller
        : existingProduct?.isBestSeller ?? false,
    isNewArrival:
      typeof obj.isNewArrival === 'boolean'
        ? obj.isNewArrival
        : existingProduct?.isNewArrival ?? true,
    concentration: sanitizeString(
      obj.concentration,
      80,
      existingProduct?.concentration ?? '24% Extrait de Parfum'
    ),
    longevityHours: sanitizeString(
      obj.longevityHours,
      40,
      existingProduct?.longevityHours ?? '10–12 Hours'
    ),
    sillage: existingProduct?.sillage ?? 'Strong',
    scentProfiles: existingProduct?.scentProfiles ?? ['Woody', 'Spicy'],
    occasion: existingProduct?.occasion ?? 'Versatile',
    intensity: existingProduct?.intensity ?? 'Balanced',
    bottle3D: existingProduct?.bottle3D ?? {
      liquidColor: '#9D6234',
      glassTint: '#FFF6E8',
      capStyle: 'cylinder',
      capMetal: 'champagne',
      silhouette: 'architectural',
      labelTone: 'obsidian',
    },
    createdAt: existingProduct?.createdAt ?? new Date().toISOString().slice(0, 10),
  };

  return { ok: true, product };
}

async function startServer() {
  await ensureStore();

  const app = express();
  const httpServer = createHttpServer(app);
  app.set('trust proxy', 1);

  // Never expose internal data directory or dotfiles
  app.use((req, res, next) => {
    const lower = req.path.toLowerCase();
    if (lower.startsWith('/data/') || lower === '/data' || lower.includes('/.env')) {
      res.status(404).send('Not found');
      return;
    }
    next();
  });

  app.use(express.json({ limit: '6mb' }));

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public Storefront Catalog (no PII)
  app.get('/api/products', async (_req, res) => {
    const store = await ensureStore();
    res.json({ products: store.products });
  });

  // Public Order Placement (server recalculates pricing & validates stock)
  app.post('/api/orders', async (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid order payload.' });
      return;
    }

    const customerRaw = body.customer as Record<string, unknown> | undefined;
    if (!customerRaw || typeof customerRaw !== 'object') {
      res.status(400).json({ error: 'Customer details are required.' });
      return;
    }

    const customer = {
      name: sanitizeString(customerRaw.name, 100),
      phone: sanitizeString(customerRaw.phone, 30),
      email: sanitizeString(customerRaw.email, 160).toLowerCase(),
      address: sanitizeString(customerRaw.address, 250),
      city: sanitizeString(customerRaw.city, 80),
      postalCode: sanitizeString(customerRaw.postalCode, 20),
    };

    if (
      customer.name.length < 2 ||
      !/^\d{10,13}$/.test(customer.phone.replace(/[\s\-+]/g, '')) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email) ||
      customer.address.length < 8 ||
      !customer.city ||
      !/^[A-Za-z0-9\-\s]{4,10}$/.test(customer.postalCode)
    ) {
      res.status(400).json({ error: 'Please provide valid recipient delivery details.' });
      return;
    }

    const paymentMethod = VALID_PAYMENT_METHODS.includes(body.paymentMethod as PaymentMethod)
      ? (body.paymentMethod as PaymentMethod)
      : 'Cash on Delivery';

    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (rawItems.length === 0 || rawItems.length > 30) {
      res.status(400).json({ error: 'Your bag must contain between 1 and 30 line items.' });
      return;
    }

    const promoRaw = sanitizeString(body.promoCode, 30).toUpperCase();
    const promoCode =
      promoRaw === 'ELIXIR10' || promoRaw === 'ATELIER10' ? promoRaw : undefined;

    const result = await enqueueStoreTask(async () => {
      const store = await ensureStore();
      const lineItems: OrderLineItem[] = [];
      const qtyByProduct = new Map<string, number>();

      for (const entry of rawItems) {
        if (!entry || typeof entry !== 'object') {
          return { status: 400 as const, error: 'Invalid bag item.' };
        }
        const { productId, size, quantity } = entry as {
          productId?: unknown;
          size?: unknown;
          quantity?: unknown;
        };
        if (typeof productId !== 'string' || !VALID_SIZES.includes(size as BottleSize)) {
          return { status: 400 as const, error: 'Invalid fragrance or bottle size.' };
        }
        const qty = Math.floor(Number(quantity));
        if (!Number.isFinite(qty) || qty < 1 || qty > 50) {
          return { status: 400 as const, error: 'Quantity must be between 1 and 50.' };
        }
        const product = store.products.find((p) => p.id === productId);
        if (!product) {
          return { status: 404 as const, error: 'One or more fragrances could not be found.' };
        }
        const nextTotalQty = (qtyByProduct.get(product.id) ?? 0) + qty;
        if (nextTotalQty > product.stock) {
          return {
            status: 409 as const,
            error: `${product.name} only has ${product.stock} unit(s) remaining in stock.`,
          };
        }
        qtyByProduct.set(product.id, nextTotalQty);

        const unitPrice = getSizePrices(product, size as BottleSize).discounted;
        lineItems.push({
          productId: product.id,
          productName: product.name,
          size: size as BottleSize,
          quantity: qty,
          unitPrice,
          lineTotal: unitPrice * qty,
        });
      }

      const subtotal = lineItems.reduce((sum, li) => sum + li.lineTotal, 0);
      const discount = promoCode ? Math.round(subtotal * 0.1) : 0;
      const subtotalAfterPromo = Math.max(0, subtotal - discount);
      const shipping = calculateShipping(subtotalAfterPromo);
      const total = subtotalAfterPromo + shipping;

      const orderNum = crypto.randomInt(1100, 9999);
      const order: Order = {
        id: `ELX-2026-${orderNum}`,
        createdAt: new Date().toISOString(),
        customer,
        items: lineItems,
        subtotal,
        discount,
        shipping,
        total,
        promoCode,
        paymentMethod,
        paymentNote:
          paymentMethod === 'Cash on Delivery'
            ? 'Payable in cash upon courier hand-delivery.'
            : `${paymentMethod} — Recorded in preview state (not connected to a live payment gateway).`,
        status: 'Pending',
      };

      store.products = store.products.map((p) => {
        const deduct = qtyByProduct.get(p.id) ?? 0;
        return deduct > 0 ? { ...p, stock: Math.max(0, p.stock - deduct) } : p;
      });
      store.orders = [order, ...store.orders];

      await saveStoreAtomic(store);
      return { status: 201 as const, order, products: store.products };
    });

    if ('error' in result) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    res.status(201).json({ order: result.order, products: result.products });
  });

  // Public Newsletter Signup
  app.post('/api/newsletter', async (req, res) => {
    const rawEmail = sanitizeString((req.body as { email?: unknown })?.email, 160).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      res.status(400).json({ ok: false, message: 'Please enter a valid email address.' });
      return;
    }

    const result = await enqueueStoreTask(async () => {
      const store = await ensureStore();
      if (store.newsletterList.some((entry) => entry.email === rawEmail)) {
        return {
          ok: true,
          alreadySubscribed: true,
          message: 'This email is already registered in our private atelier list.',
        };
      }
      store.newsletterList = [
        { email: rawEmail, subscribedAt: new Date().toISOString() },
        ...store.newsletterList,
      ];
      await saveStoreAtomic(store);
      return {
        ok: true,
        alreadySubscribed: false,
        message: 'Welcome to ÉLIXIR. Your invitation request has been recorded.',
      };
    });

    res.json(result);
  });

  // Admin Auth Status (never leaks secret or hash)
  app.get('/api/admin/status', async (_req, res) => {
    const envConfigured = Boolean(getEnvAdminPassword());
    const store = await ensureStore();
    res.json({
      envConfigured,
      needsSetup: !envConfigured && !store.adminPasswordHash,
    });
  });

  // First-Run Admin Password Setup (only when ADMIN_PASSWORD is unset and no hash exists)
  app.post('/api/admin/setup', async (req, res) => {
    const ip = getClientIp(req);
    const rate = checkRateLimit(ip);
    if (!rate.allowed) {
      res.status(429).json({
        error: `Too many attempts. Please try again in ${rate.retryAfterSec} seconds.`,
      });
      return;
    }

    const { password, confirmPassword } = (req.body ?? {}) as {
      password?: unknown;
      confirmPassword?: unknown;
    };

    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      res.status(400).json({
        error: 'Choose an admin password between 8 and 128 characters.',
      });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Password confirmation does not match.' });
      return;
    }

    const result = await enqueueStoreTask(async () => {
      if (getEnvAdminPassword()) {
        return {
          status: 403 as const,
          error: 'Admin password is managed by server environment secrets.',
        };
      }
      const store = await ensureStore();
      if (store.adminPasswordHash) {
        return {
          status: 409 as const,
          error: 'Admin password has already been claimed. Please sign in.',
        };
      }
      store.adminPasswordHash = hashPassword(password);
      await saveStoreAtomic(store);
      const session = createSessionToken();
      return { status: 201 as const, session };
    });

    if ('error' in result) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    res.status(201).json(result.session);
  });

  // Admin Login
  app.post('/api/admin/login', async (req, res) => {
    const ip = getClientIp(req);
    const rate = checkRateLimit(ip);
    if (!rate.allowed) {
      res.status(429).json({
        error: `Too many incorrect attempts. Try again in ${rate.retryAfterSec} seconds.`,
      });
      return;
    }

    const { password } = (req.body ?? {}) as { password?: unknown };
    if (typeof password !== 'string' || password.length === 0 || password.length > 256) {
      res.status(400).json({ error: 'Please enter the admin password.' });
      return;
    }

    const envPass = getEnvAdminPassword();
    const store = await ensureStore();

    if (!envPass && !store.adminPasswordHash) {
      res.status(409).json({
        error: 'Admin password has not been set up yet.',
        needsSetup: true,
      });
      return;
    }

    const isValid = envPass
      ? timingSafeCompareStrings(password, envPass)
      : store.adminPasswordHash
        ? verifyScryptPassword(password, store.adminPasswordHash)
        : false;

    if (!isValid) {
      recordFailedAttempt(ip);
      res.status(401).json({ error: 'Incorrect admin password.' });
      return;
    }

    loginAttempts.delete(ip);
    const session = createSessionToken();
    res.json(session);
  });

  // Admin Logout
  app.post('/api/admin/logout', (req, res) => {
    const token = extractBearerToken(req);
    const session = verifySessionToken(token);
    if (session) {
      activeSessions.delete(session.jti);
    }
    res.json({ ok: true });
  });

  // Admin Session Check (protected)
  app.get('/api/admin/session', requireAdmin, (req, res) => {
    const adminReq = req as Request & { adminSession?: SessionPayload };
    res.json({
      authenticated: true,
      expiresAt: adminReq.adminSession?.exp,
    });
  });

  // Admin Overview (protected: returns catalog, all orders, subscribers)
  app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
    const store = await ensureStore();
    res.json({
      products: store.products,
      orders: store.orders,
      newsletterList: store.newsletterList,
    });
  });

  // Admin Create Product (protected)
  app.post('/api/admin/products', requireAdmin, async (req, res) => {
    const validation = validateProductPayload(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const products = await enqueueStoreTask(async () => {
      const store = await ensureStore();
      let candidateSlug = validation.product.slug;
      if (store.products.some((p) => p.slug === candidateSlug)) {
        candidateSlug = `${candidateSlug}-${crypto.randomBytes(2).toString('hex')}`;
      }
      const created: Product = { ...validation.product, slug: candidateSlug };
      store.products = [created, ...store.products];
      await saveStoreAtomic(store);
      return store.products;
    });

    res.status(201).json({ product: products[0], products });
  });

  // Admin Update Product (protected)
  app.put('/api/admin/products/:id', requireAdmin, async (req, res) => {
    const targetId = sanitizeString(req.params.id, 64);
    const result = await enqueueStoreTask(async () => {
      const store = await ensureStore();
      const existing = store.products.find((p) => p.id === targetId);
      if (!existing) {
        return { status: 404 as const, error: 'Fragrance not found.' };
      }
      const validation = validateProductPayload(req.body, existing);
      if (!validation.ok) {
        return { status: 400 as const, error: validation.error };
      }
      let nextSlug = validation.product.slug;
      if (store.products.some((p) => p.id !== targetId && p.slug === nextSlug)) {
        nextSlug = `${nextSlug}-${targetId.slice(-4)}`;
      }
      const updated: Product = { ...validation.product, id: existing.id, slug: nextSlug };
      store.products = store.products.map((p) => (p.id === targetId ? updated : p));
      await saveStoreAtomic(store);
      return { status: 200 as const, product: updated, products: store.products };
    });

    if ('error' in result) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ product: result.product, products: result.products });
  });

  // Admin Delete Product (protected)
  app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
    const targetId = sanitizeString(req.params.id, 64);
    const result = await enqueueStoreTask(async () => {
      const store = await ensureStore();
      if (!store.products.some((p) => p.id === targetId)) {
        return { status: 404 as const, error: 'Fragrance not found.' };
      }
      store.products = store.products.filter((p) => p.id !== targetId);
      await saveStoreAtomic(store);
      return { status: 200 as const, products: store.products };
    });

    if ('error' in result) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ products: result.products });
  });

  // Admin Update Order Status (protected)
  app.patch('/api/admin/orders/:id', requireAdmin, async (req, res) => {
    const orderId = sanitizeString(req.params.id, 64);
    const nextStatus = (req.body as { status?: unknown })?.status;
    if (!VALID_ORDER_STATUSES.includes(nextStatus as OrderStatus)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }

    const result = await enqueueStoreTask(async () => {
      const store = await ensureStore();
      const target = store.orders.find((o) => o.id === orderId);
      if (!target) {
        return { status: 404 as const, error: 'Order not found.' };
      }
      const updatedOrder: Order = { ...target, status: nextStatus as OrderStatus };
      store.orders = store.orders.map((o) => (o.id === orderId ? updatedOrder : o));
      await saveStoreAtomic(store);
      return { status: 200 as const, order: updatedOrder, orders: store.orders };
    });

    if ('error' in result) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ order: result.order, orders: result.orders });
  });

  // Admin Reset Catalog & Sample Orders (protected)
  app.post('/api/admin/reset', requireAdmin, async (_req, res) => {
    const result = await enqueueStoreTask(async () => {
      const store = await ensureStore();
      store.products = cloneSeedProducts();
      store.orders = cloneSeedOrders();
      await saveStoreAtomic(store);
      return { products: store.products, orders: store.orders };
    });
    res.json(result);
  });

  // Unknown API routes return JSON 404 instead of SPA HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.get('*', async (req, res, next) => {
      try {
        const template = await fs.readFile(path.join(__dirname, 'index.html'), 'utf8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        next(err);
      }
    });
  }

  const port = await listenWithFallback(httpServer, PORT);
  console.log(`ÉLIXIR server listening on http://localhost:${port}`);
}

startServer().catch((err) => {
  console.error('Failed to start ÉLIXIR server:', err);
  process.exit(1);
});
