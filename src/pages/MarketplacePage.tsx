import { useEffect, useMemo, useRef, useState } from 'react';
import { navigateLegacy } from '../app/legacyRouter';
import StudentHeader from '../components/student/StudentHeader';
import { useStudentAuth } from '../features/auth/session/AuthSessionProvider';
import { currentRelativeTarget } from '../features/auth/session/routeAccess';
import { listMySavedPosts, setPostSaved } from '../features/interactions/interactionService';
import { SkeletonMarketplaceGrid } from '../components/common/Skeleton';
import { StickerLoader } from '../components/common/StickerLoader';
import { MarketplacePostCard, MarketplaceSmartStrip } from '../features/marketplace/components/MarketplaceCards';
import MarketplacePagination from '../features/marketplace/components/MarketplacePagination';
import PartnerBookstoresSection from '../features/partners/PartnerBookstoresSection';
import SidePosterRails from '../features/partners/SidePosterRails';
import { deriveMarketplacePageState } from '../features/marketplace/marketplacePageModel';
import {
  type MarketplaceReadResponse,
} from '../features/marketplace/marketplaceReadModel';
import { listMarketplacePosts } from '../features/marketplace/marketplaceReadService';
import type { MarketSort, SmartMode, TradeType } from '../features/marketplace/types';
import { PAGE_SIZE, TRADE_TYPES } from '../features/marketplace/viewUtils';

const EMPTY_RESPONSE: MarketplaceReadResponse = {
  items:[],
  totalCount:0,
  page:1,
  pageSize:PAGE_SIZE,
  totalPages:0,
  stats:{ totalOpen:0, free:0, sale:0, hasImage:0 },
  classes:[],
  categories:[],
};

type ServerFilters = {
  tradeType:'' | TradeType;
  categoryId:string;
  classId:string;
  sort:MarketSort;
};

const INITIAL_FILTERS:ServerFilters = {
  tradeType:'',
  categoryId:'',
  classId:'',
  sort:'new',
};

function getInitialSearchKeyword():string {
  return new URLSearchParams(window.location.search).get('search')?.trim() || '';
}

export default function MarketplacePage() {
  const auth = useStudentAuth();
  const initialSearch = getInitialSearchKeyword();
  const [keyword,setKeyword] = useState(initialSearch);
  const [debouncedKeyword,setDebouncedKeyword] = useState(initialSearch);
  const [heroKeyword,setHeroKeyword] = useState(initialSearch);
  const [filters,setFilters] = useState<ServerFilters>(INITIAL_FILTERS);
  const [smartMode,setSmartMode] = useState<SmartMode>('off');
  const [page,setPage] = useState(1);
  const [response,setResponse] = useState<MarketplaceReadResponse>(EMPTY_RESPONSE);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState<string | null>(null);
  const [retryKey,setRetryKey] = useState(0);
  const [savedIds,setSavedIds] = useState<Set<string>>(new Set());
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersRef = useRef<HTMLElement | null>(null);
  const heroSearchInputRef = useRef<HTMLInputElement | null>(null);
  const requestSequence = useRef(0);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        heroSearchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!auth.session) {
      setSavedIds(new Set());
      return;
    }
    let isMounted = true;
    listMySavedPosts(100, 0)
      .then((res) => {
        if (isMounted) {
          setSavedIds(new Set(res.items.map((i) => i.id)));
        }
      })
      .catch((err) => {
        console.warn('Could not load saved posts', err);
      });
    return () => {
      isMounted = false;
    };
  }, [auth.session]);

  const handleToggleSaved = async (postId: string) => {
    if (!auth.session) {
      navigateLegacy('loginStudent');
      return;
    }
    const isCurrentlySaved = savedIds.has(postId);
    const nextSaved = !isCurrentlySaved;

    setSavedIds((current) => {
      const next = new Set(current);
      if (nextSaved) next.add(postId);
      else next.delete(postId);
      return next;
    });

    try {
      await setPostSaved(postId, nextSaved);
    } catch (err) {
      console.error('Failed to update saved status', err);
      setSavedIds((current) => {
        const next = new Set(current);
        if (isCurrentlySaved) next.add(postId);
        else next.delete(postId);
        return next;
      });
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedKeyword(keyword.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [keyword]);

  const query = useMemo(() => ({
    keyword:debouncedKeyword,
    tradeType:filters.tradeType,
    categoryId:filters.categoryId,
    classId:filters.classId,
    sort:filters.sort,
    page,
    pageSize:PAGE_SIZE,
  }), [debouncedKeyword, filters, page]);

  useEffect(() => {
    if (!auth.authReady) return;
    if (!auth.session) {
      navigateLegacy('loginStudent', { next: currentRelativeTarget() });
    }
  }, [auth.authReady, auth.session]);

  useEffect(() => {
    if (!auth.authReady || !auth.session) {
      return;
    }

    const sequence = ++requestSequence.current;
    setLoading(true);
    setError(null);

    listMarketplacePosts(query)
      .then((next) => {
        if (sequence !== requestSequence.current) return;
        setResponse(next);
        if (next.totalPages > 0 && page > next.totalPages) setPage(next.totalPages);
      })
      .catch((cause:unknown) => {
        if (sequence !== requestSequence.current) return;
        setError(cause instanceof Error ? cause.message : 'Không thể tải chợ học tập.');
      })
      .finally(() => {
        if (sequence === requestSequence.current) setLoading(false);
      });
  }, [auth.authReady, auth.session, query, retryKey, page]);

  const studentClassLabel = useMemo(() => {
    if (filters.classId) {
      return response.classes.find((item) => item.id === filters.classId)?.label ?? null;
    }
    if (auth.profile?.classId) {
      return response.classes.find((item) => item.id === auth.profile?.classId)?.label ?? null;
    }
    return null;
  }, [filters.classId, auth.profile?.classId, response.classes]);

  const view = useMemo(
    () => deriveMarketplacePageState(response, { smartMode, studentClassLabel }),
    [response, smartMode, studentClassLabel],
  );

  const updateFilter = <K extends keyof ServerFilters>(key:K,value:ServerFilters[K]) => {
    setFilters((current) => ({ ...current,[key]:value }));
    setPage(1);
  };

  const updateKeyword = (value:string) => {
    setKeyword(value);
    setPage(1);
  };

  const runHeroSearch = () => {
    updateKeyword(heroKeyword);
    window.setTimeout(() => filtersRef.current?.scrollIntoView({ behavior:'smooth',block:'center' }),0);
  };

  const clearFilters = () => {
    setFilters(INITIAL_FILTERS);
    setSmartMode('off');
    setKeyword('');
    setDebouncedKeyword('');
    setHeroKeyword('');
    setPage(1);
  };

  const toggleSmartMode = (targetMode: Exclude<SmartMode, 'off'>, checked: boolean) => {
    setSmartMode(checked ? targetMode : 'off');
  };

  const changePage = (target:number) => {
    setPage(target);
    if (filtersRef.current) {
      filtersRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      try { window.scrollTo({ top: 380, behavior: 'smooth' }); }
      catch { window.scrollTo(0, 380); }
    }
  };

  return (
    <>
      <StudentHeader activePage="index" />
      <main className="container ecom-page market-page">
        <section className="hero-2c">
          <div>
            <div className="hero-2c-kicker">CHỢ HỌC LIỆU · THPT NGUYỄN DU</div>
            <h1>Cần gì, gõ vào là thấy.</h1>
            <p className="hero-2c-lede">Sách giáo khoa, máy tính, đồng phục từ các bạn cùng trường — đã được giáo viên kiểm duyệt.</p>
            <div className="hero-2c-search">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                ref={heroSearchInputRef}
                value={heroKeyword}
                onChange={(event) => setHeroKeyword(event.target.value)}
                onKeyDown={(event) => { if (event.key === 'Enter') runHeroSearch(); }}
                placeholder="Ví dụ: SGK Toán 12, Casio fx-580VN X..."
                aria-label="Tìm nhanh học liệu"
              />
              <span className="hero-2c-kbd" aria-hidden="true">Ctrl K</span>
              <button className="btn primary" type="button" onClick={runHeroSearch}>Tìm</button>
            </div>
          </div>

          <div className="hero-2c-right">
            <div className="hero-2c-photo">
              <img src="/assets/landing-curriculum-stem.jpg" alt="Sách giáo khoa và học liệu chia sẻ" />
            </div>
            <div className="hero-2c-stat">
              <strong>{view.stats.totalOpen}</strong>
              <span>món đang có</span>
            </div>
            <div className="hero-2c-stat">
              <strong>{view.stats.free}</strong>
              <span>món miễn phí</span>
            </div>
          </div>
        </section>

        <section className="doors-2c" aria-label="Bắt đầu nhanh">
          <button
            type="button"
            className="door-2c is-free"
            onClick={() => {
              updateFilter('tradeType', 'Cho tặng');
              filtersRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          >
            <span className="door-2c-num">01</span>
            <b>Nhận đồ miễn phí</b>
            <span>{view.stats.free} món đang chờ</span>
            <span className="door-2c-arrow" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
            </span>
          </button>

          <button
            type="button"
            className="door-2c is-loan"
            onClick={() => {
              updateFilter('tradeType', 'Cho mượn');
              filtersRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          >
            <span className="door-2c-num">02</span>
            <b>Mượn theo học kỳ</b>
            <span>Trả lại vào cuối kỳ</span>
            <span className="door-2c-arrow" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
            </span>
          </button>

          <button
            type="button"
            className="door-2c is-post"
            onClick={() => navigateLegacy('add')}
          >
            <span className="door-2c-num">03</span>
            <b>Đăng đồ cũ</b>
            <span>Chụp ảnh, xong trong 1 phút</span>
            <span className="door-2c-arrow" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
            </span>
          </button>
        </section>

        <section ref={filtersRef} aria-label="Bộ lọc bài đăng">
          <div className="market-feed-head-2c">
            <h2>Mới đăng hôm nay</h2>
            <div className="market-feed-controls-2c">
              <div className="seg-2c" role="group" aria-label="Lọc nhanh theo hình thức">
                <button
                  type="button"
                  className={filters.tradeType === '' ? 'active' : ''}
                  onClick={() => updateFilter('tradeType', '')}
                >
                  Tất cả
                </button>
                <button
                  type="button"
                  className={filters.tradeType === 'Cho tặng' ? 'active' : ''}
                  onClick={() => updateFilter('tradeType', 'Cho tặng')}
                >
                  Miễn phí
                </button>
                <button
                  type="button"
                  className={filters.tradeType === 'Cho mượn' ? 'active' : ''}
                  onClick={() => updateFilter('tradeType', 'Cho mượn')}
                >
                  Cho mượn
                </button>
                <button
                  type="button"
                  className={filters.tradeType === 'Bán giá rẻ' ? 'active' : ''}
                  onClick={() => updateFilter('tradeType', 'Bán giá rẻ')}
                >
                  Bán rẻ
                </button>
              </div>
              <button
                type="button"
                className={`filter-toggle-2c${filtersOpen ? ' active' : ''}`}
                aria-expanded={filtersOpen}
                onClick={() => setFiltersOpen((prev) => !prev)}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" />
                </svg>
                Lọc
              </button>
            </div>
          </div>

          {filtersOpen ? (
            <div className="toolbar market-toolbar market-filter-drawer-2c">
              <div className="market-filter-head">
                <div className="market-filter-heading">
                  <span>Bộ lọc chi tiết</span>
                </div>
                <button className="market-clear-filter" type="button" onClick={clearFilters}>Xóa bộ lọc</button>
              </div>

              <div className="market-filter-main">
                <div className="market-filter-search">
                  <span aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8"/><path d="m16 16 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg></span>
                  <input aria-label="Tìm kiếm bài đăng" value={keyword} onChange={(event)=>updateKeyword(event.target.value)} placeholder="Tìm theo tiêu đề hoặc mô tả..." />
                </div>
                <select aria-label="Lọc theo hình thức" value={filters.tradeType} onChange={(event)=>updateFilter('tradeType',event.target.value as ''|TradeType)}>
                  <option value="">Tất cả loại hình</option>{TRADE_TYPES.map((type)=><option key={type} value={type}>{type}</option>)}
                </select>
                <select aria-label="Lọc theo danh mục" value={filters.categoryId} onChange={(event)=>updateFilter('categoryId',event.target.value)}>
                  <option value="">Tất cả danh mục</option>{view.categories.map((category)=><option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
                <select aria-label="Lọc theo lớp" value={filters.classId} onChange={(event)=>updateFilter('classId',event.target.value)}>
                  <option value="">Tất cả lớp học</option>{view.classes.map((classItem)=><option key={classItem.id} value={classItem.id}>{classItem.label}</option>)}
                </select>
              </div>

              <div className="market-filter-divider" />
              <div className="market-filter-bottom">
                <div className="market-sort-control">
                  <span>Sắp xếp:</span>
                  <select aria-label="Sắp xếp bài đăng" value={filters.sort} onChange={(event)=>updateFilter('sort',event.target.value as MarketSort)}>
                    <option value="new">Mới nhất</option><option value="priceAsc">Giá thấp trước</option><option value="priceDesc">Giá cao trước</option><option value="image">Có ảnh trước</option>
                  </select>
                </div>
                <div className="market-smart-switches" role="group" aria-label="Tùy chọn xếp hạng uy tín và gợi ý AI">
                  <label className={`market-switch-control${smartMode === 'rank' ? ' is-active' : ''}`}>
                    <span>Bật xếp hạng theo uy tín</span>
                    <input
                      type="checkbox"
                      aria-label="Bật xếp hạng theo uy tín"
                      checked={smartMode === 'rank'}
                      onChange={(event) => toggleSmartMode('rank', event.target.checked)}
                    />
                    <span className="market-switch" aria-hidden="true" />
                  </label>
                  <span className="market-switch-separator" aria-hidden="true" />
                  <label className={`market-switch-control market-switch-control-ai${smartMode === 'ai' ? ' is-active' : ''}`}>
                    <span>Bật gợi ý AI</span>
                    <input
                      type="checkbox"
                      aria-label="Bật gợi ý AI"
                      checked={smartMode === 'ai'}
                      onChange={(event) => toggleSmartMode('ai', event.target.checked)}
                    />
                    <span className="market-switch" aria-hidden="true" />
                  </label>
                </div>
              </div>
            </div>
          ) : null}
        </section>

        {!loading && !error && smartMode !== 'off' ? (
          <MarketplaceSmartStrip
            posts={view.smartPosts}
            mode={smartMode}
            filteredCount={view.totalCount}
            studentClassLabel={studentClassLabel}
            onModeChange={setSmartMode}
          />
        ) : null}

        <section className="post-grid" aria-busy={loading}>
          {loading ? (
            <div style={{ gridColumn: '1 / -1' }}>
              <StickerLoader message="Đang tải sàn đồ dùng học tập..." subtext="Edu Share+ • Chia sẻ đồ dùng học tập an toàn" />
            </div>
          ) : null}
          {!loading && error ? (
            <div className="state" style={{ gridColumn: '1 / -1', padding: '36px 20px', textAlign: 'center', backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #fee2e2' }}>
              <div style={{ width: '48px', height: '48px', margin: '0 auto 14px', borderRadius: '50%', backgroundColor: '#fee2e2', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#dc2626' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              </div>
              <h3 style={{ fontSize: '17px', fontWeight: 700, color: '#111827', margin: '0 0 8px' }}>
                {error.includes('EDU_SHARE_MARKETPLACE_ACCESS_DENIED') ? 'Chưa thể truy cập Chợ học tập' : 'Không thể tải dữ liệu'}
              </h3>
              <p style={{ fontSize: '14px', color: '#4b5563', maxWidth: '540px', margin: '0 auto 20px', lineHeight: '1.55' }}>
                {error.includes('EDU_SHARE_MARKETPLACE_ACCESS_DENIED')
                  ? 'Chợ học tập chỉ dành cho học sinh đã đối chiếu danh sách trường hoặc Thầy/Cô quản trị viên. Nếu bạn là Giáo viên, bạn có thể chuyển ngay sang Cổng Quản trị để duyệt bài và đối chiếu tài khoản.'
                  : error}
              </p>
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button className="btn primary" type="button" onClick={() => setRetryKey((value) => value + 1)}>
                  Thử lại
                </button>
                <button
                  className="btn light"
                  type="button"
                  onClick={() => navigateLegacy('admin')}
                  style={{ border: '1px solid #fca5a5', color: '#dc2626', backgroundColor: '#fef2f2', fontWeight: 650 }}
                >
                  Vào trang Quản trị giáo viên
                </button>
                <button
                  className="btn light"
                  type="button"
                  onClick={() => navigateLegacy('profile')}
                  style={{ border: '1px solid #d1d5db', color: '#374151', fontWeight: 600 }}
                >
                  Xem hồ sơ tài khoản
                </button>
              </div>
            </div>
          ) : null}
          {!loading && !error && view.posts.length ? view.posts.map((post)=><MarketplacePostCard key={post.id} post={post} saved={savedIds.has(post.id)} onToggleSaved={()=>void handleToggleSaved(post.id)}/>) : null}
          {!loading && !error && !view.posts.length ? <div className="state">Chưa có bài đăng phù hợp.</div> : null}
        </section>

        {!loading && !error ? <MarketplacePagination totalPages={view.totalPages} safePage={view.safePage} filteredCount={view.totalCount} onChange={changePage} /> : null}
        <PartnerBookstoresSection />
      </main>
      <SidePosterRails />
      <footer className="page-footer">Edu Share+ • Chia sẻ đồ dùng học tập an toàn trong mạng lưới trường học</footer>
    </>
  );
}
