import { useEffect, useState } from 'react';
import {
  buildBookstoreSatelliteLinkUrl,
  normalizeTelHref,
  PARTNER_BOOKSTORES,
  type PartnerBookstore,
} from './partnerBookstores';

const SESSION_HIDDEN_KEY = 'edushare_side_posters_hidden';
const ROTATE_INTERVAL_MS = 5500;
const RIGHT_RAIL_STAGGER_MS = 2750;

type HiddenState = {
  left: boolean;
  right: boolean;
};

function readInitialHiddenState(): HiddenState {
  if (typeof window === 'undefined') {
    return { left: false, right: false };
  }
  try {
    const raw = window.sessionStorage.getItem(SESSION_HIDDEN_KEY);
    if (!raw) return { left: false, right: false };
    const parsed = JSON.parse(raw) as Partial<HiddenState>;
    return {
      left: Boolean(parsed.left),
      right: Boolean(parsed.right),
    };
  } catch {
    return { left: false, right: false };
  }
}

function writeHiddenState(state: HiddenState) {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(SESSION_HIDDEN_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage restriction
  }
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

interface SingleRailProps {
  side: 'left' | 'right';
  stores: readonly PartnerBookstore[];
  hidden: boolean;
  staggerMs?: number;
  onHide: () => void;
}

function SidePosterRail({ side, stores, hidden, staggerMs = 0, onHide }: SingleRailProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (hidden || paused || stores.length < 2 || prefersReducedMotion()) {
      return;
    }

    let intervalId: number | undefined;
    const startInterval = () => {
      intervalId = window.setInterval(() => {
        setActiveIndex((prev) => (prev + 1) % stores.length);
      }, ROTATE_INTERVAL_MS);
    };

    let timeoutId: number | undefined;
    if (staggerMs > 0) {
      timeoutId = window.setTimeout(() => {
        setActiveIndex((prev) => (prev + 1) % stores.length);
        startInterval();
      }, staggerMs);
    } else {
      startInterval();
    }

    return () => {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [hidden, paused, staggerMs, stores.length]);

  if (hidden || stores.length === 0) {
    return null;
  }

  const safeIndex = activeIndex % stores.length;
  const store = stores[safeIndex];
  const ariaLabel = side === 'left'
    ? 'Poster đối tác nhà sách tuyến Hùng Vương'
    : 'Poster đối tác nhà sách tuyến Lê Hồng Phong';

  return (
    <aside
      className={`side-poster-rail side-poster-rail--${side}`}
      aria-label={ariaLabel}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="side-poster-header">
        <div className="side-poster-header-meta">
          <span className="side-poster-eyebrow">Đối tác Ngãi Giao</span>
          {stores.length > 1 ? (
            <span className="side-poster-counter" aria-hidden="true">
              {safeIndex + 1}/{stores.length}
            </span>
          ) : null}
        </div>
        <button
          type="button"
          className="side-poster-close-btn"
          aria-label={`Ẩn poster ${store.routeLabel}`}
          title="Ẩn poster tạm thời"
          onClick={onHide}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>
      </div>

      <div className="side-poster-media">
        <img
          key={store.id}
          src={store.imageUrl}
          alt={`Mặt tiền ${store.name} - ${store.shortAddress}`}
          className="side-poster-img"
          loading="lazy"
        />
      </div>

      <div className="side-poster-body">
        <div>
          <div className="side-poster-route">{store.routeLabel}</div>
          <h3 className="side-poster-title">{store.name}</h3>
          <p className="side-poster-address">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span>{store.shortAddress}</span>
          </p>
        </div>

        <div className="side-poster-divider">
          <div className="side-poster-badge-row">
            {store.rating ? (
              <span className="side-poster-rating-pill">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="#d97706" aria-hidden="true">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
                {store.rating}{typeof store.reviewCount === 'number' ? ` (${store.reviewCount})` : ''}
              </span>
            ) : (
              <span className="side-poster-partner-pill">Đã ký Thư ngỏ</span>
            )}
          </div>

          <div className="side-poster-hours">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <span>{store.shortHours}</span>
          </div>

          <div className="side-poster-ad-headline">{store.adHeadline}</div>
          <p className="side-poster-desc">{store.adDescription}</p>
        </div>

        <div className="side-poster-actions">
          <a
            href={buildBookstoreSatelliteLinkUrl(store)}
            target="_blank"
            rel="noopener noreferrer"
            className="side-poster-cta-primary"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
              <line x1="9" y1="3" x2="9" y2="18" />
              <line x1="15" y1="6" x2="15" y2="21" />
            </svg>
            Xem bản đồ
          </a>
          <a
            href={normalizeTelHref(store.phone)}
            className="side-poster-cta-secondary"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            Gọi {store.phone}
          </a>
        </div>
      </div>

      {stores.length > 1 ? (
        <div className="side-poster-progress-track" aria-hidden="true">
          <span key={store.id} className="side-poster-progress-bar" />
        </div>
      ) : null}
    </aside>
  );
}

export default function SidePosterRails() {
  const [hidden, setHidden] = useState<HiddenState>(readInitialHiddenState);

  const leftStores = PARTNER_BOOKSTORES.filter((store) => store.railSide === 'left');
  const rightStores = PARTNER_BOOKSTORES.filter((store) => store.railSide === 'right');

  const updateHidden = (next: HiddenState) => {
    setHidden(next);
    writeHiddenState(next);
  };

  const anyHidden = hidden.left || hidden.right;

  return (
    <>
      <SidePosterRail
        side="left"
        stores={leftStores}
        hidden={hidden.left}
        onHide={() => updateHidden({ ...hidden, left: true })}
      />
      <SidePosterRail
        side="right"
        stores={rightStores}
        hidden={hidden.right}
        staggerMs={RIGHT_RAIL_STAGGER_MS}
        onHide={() => updateHidden({ ...hidden, right: true })}
      />
      {anyHidden ? (
        <button
          type="button"
          className="side-poster-restore-btn"
          onClick={() => updateHidden({ left: false, right: false })}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <line x1="8" y1="4" x2="8" y2="20" />
            <line x1="16" y1="4" x2="16" y2="20" />
          </svg>
          Hiện poster nhà sách
        </button>
      ) : null}
    </>
  );
}
