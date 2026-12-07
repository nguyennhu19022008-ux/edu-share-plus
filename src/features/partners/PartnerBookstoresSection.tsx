import { useState } from 'react';
import {
  buildBookstoreSatelliteEmbedUrl,
  buildBookstoreSatelliteLinkUrl,
  normalizeTelHref,
  PARTNER_BOOKSTORES,
} from './partnerBookstores';

export default function PartnerBookstoresSection() {
  const [viewModeByStore, setViewModeByStore] = useState<Record<string, 'photo' | 'satellite'>>({});

  const getMode = (id: string): 'photo' | 'satellite' => viewModeByStore[id] ?? 'photo';
  const setMode = (id: string, mode: 'photo' | 'satellite') => {
    setViewModeByStore((prev) => ({ ...prev, [id]: mode }));
  };

  return (
    <section
      aria-labelledby="partner-bookstores-title"
      style={{
        marginTop: '36px',
        paddingTop: '28px',
        borderTop: '1px solid #e2e8f0',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: '12px',
          marginBottom: '20px',
        }}
      >
        <div>
          <span
            style={{
              display: 'inline-block',
              fontSize: '12px',
              fontWeight: 700,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              color: '#064e3b',
              backgroundColor: '#ecfdf5',
              border: '1px solid #a7f3d0',
              borderRadius: '6px',
              padding: '4px 10px',
              marginBottom: '8px',
            }}
          >
            Quảng cáo ngữ cảnh • Tài trợ hạ tầng miễn phí
          </span>
          <h2
            id="partner-bookstores-title"
            style={{
              margin: 0,
              fontSize: '22px',
              fontWeight: 800,
              color: '#0f172a',
              lineHeight: 1.3,
            }}
          >
            Địa chỉ &amp; Quảng cáo 04 Nhà sách khu vực Ngãi Giao
          </h2>
          <p
            style={{
              margin: '6px 0 0',
              fontSize: '14px',
              color: '#475569',
              maxWidth: '760px',
              lineHeight: 1.5,
            }}
          >
            Khi tài liệu cũ trên Edu Share+ đã hết, học sinh có thể tra cứu ngay địa chỉ, số điện thoại, giờ mở cửa, dịch vụ tiện ích và xem trực tiếp vị trí trên bản đồ vệ tinh của các nhà sách quanh khu vực.
          </p>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(285px, 1fr))',
          gap: '16px',
        }}
      >
        {PARTNER_BOOKSTORES.map((store) => {
          const mode = getMode(store.id);
          return (
            <article
              key={store.id}
              style={{
                display: 'flex',
                flexDirection: 'column',
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  padding: '8px 12px',
                  backgroundColor: '#f8fafc',
                  borderBottom: '1px solid #e2e8f0',
                }}
              >
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    color: '#ffffff',
                    backgroundColor: '#064e3b',
                    padding: '4px 8px',
                    borderRadius: '6px',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {store.highlightBadge}
                </span>

                <div
                  role="group"
                  aria-label={`Chế độ xem ${store.name}`}
                  style={{
                    display: 'inline-flex',
                    backgroundColor: '#e2e8f0',
                    borderRadius: '6px',
                    padding: '2px',
                    gap: '2px',
                    flexShrink: 0,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setMode(store.id, 'photo')}
                    style={{
                      border: 'none',
                      borderRadius: '4px',
                      padding: '4px 9px',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      backgroundColor: mode === 'photo' ? '#ffffff' : 'transparent',
                      color: mode === 'photo' ? '#0f172a' : '#475569',
                    }}
                  >
                    Cửa hàng
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode(store.id, 'satellite')}
                    style={{
                      border: 'none',
                      borderRadius: '4px',
                      padding: '4px 9px',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      backgroundColor: mode === 'satellite' ? '#b45309' : 'transparent',
                      color: mode === 'satellite' ? '#ffffff' : '#475569',
                    }}
                  >
                    Vệ tinh
                  </button>
                </div>
              </div>

              <div
                style={{
                  position: 'relative',
                  aspectRatio: '16 / 10',
                  backgroundColor: '#f8fafc',
                  borderBottom: '1px solid #e2e8f0',
                }}
              >
                {mode === 'photo' ? (
                  <img
                    src={store.imageUrl}
                    alt={`Hình ảnh cửa hàng ${store.name}`}
                    loading="lazy"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                    }}
                  />
                ) : store.satelliteImageUrl ? (
                  <img
                    src={store.satelliteImageUrl}
                    alt={`Ảnh vệ tinh ${store.name} - ${store.address}`}
                    loading="lazy"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                    }}
                  />
                ) : (
                  <iframe
                    title={`Bản đồ vệ tinh ${store.name}`}
                    src={buildBookstoreSatelliteEmbedUrl(store)}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    style={{
                      width: '100%',
                      height: '100%',
                      border: 0,
                      display: 'block',
                    }}
                  />
                )}
              </div>

              <div
                style={{
                  padding: '14px 16px 16px',
                  display: 'flex',
                  flexDirection: 'column',
                  flex: 1,
                  gap: '10px',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <h3
                      style={{
                        margin: 0,
                        fontSize: '16px',
                        fontWeight: 800,
                        color: '#0f172a',
                        lineHeight: 1.35,
                      }}
                    >
                      {store.name}
                    </h3>
                    {store.rating ? (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '12px',
                          fontWeight: 700,
                          color: '#b45309',
                          backgroundColor: '#fef3c7',
                          borderRadius: '6px',
                          padding: '2px 7px',
                          whiteSpace: 'nowrap',
                          flexShrink: 0,
                        }}
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="#d97706" aria-hidden="true">
                          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                        </svg>
                        {store.rating}{typeof store.reviewCount === 'number' ? ` (${store.reviewCount})` : ''}
                      </span>
                    ) : (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          color: '#064e3b',
                          backgroundColor: '#ecfdf5',
                          border: '1px solid #a7f3d0',
                          borderRadius: '6px',
                          padding: '2px 7px',
                          whiteSpace: 'nowrap',
                          flexShrink: 0,
                        }}
                      >
                        Đã ký Thư ngỏ
                      </span>
                    )}
                  </div>

                  <div
                    style={{
                      marginTop: '8px',
                      padding: '8px 10px',
                      backgroundColor: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      borderRadius: '6px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        color: '#064e3b',
                        textTransform: 'uppercase',
                        letterSpacing: '0.03em',
                      }}
                    >
                      Địa chỉ &amp; Liên hệ
                    </div>
                    <p
                      style={{
                        margin: 0,
                        fontSize: '13px',
                        fontWeight: 600,
                        color: '#0f172a',
                        lineHeight: 1.4,
                      }}
                    >
                      {store.address}
                    </p>
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: '10px',
                        fontSize: '12.5px',
                        color: '#334155',
                      }}
                    >
                      <a
                        href={normalizeTelHref(store.phone)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          color: '#047857',
                          fontWeight: 700,
                          textDecoration: 'none',
                        }}
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
                        </svg>
                        {store.phone}
                      </a>
                      {store.websiteUrl ? (
                        <a
                          href={store.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            color: '#475569',
                            fontWeight: 600,
                            textDecoration: 'underline',
                          }}
                        >
                          {store.websiteLabel}
                        </a>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    padding: '10px 12px',
                    backgroundColor: '#fffbeb',
                    borderLeft: '3px solid #b45309',
                    borderRadius: '6px',
                  }}
                >
                  <div
                    style={{
                      fontSize: '13px',
                      fontWeight: 700,
                      color: '#92400e',
                      marginBottom: '4px',
                      lineHeight: 1.35,
                    }}
                  >
                    {store.adHeadline}
                  </div>
                  <p
                    style={{
                      margin: 0,
                      fontSize: '12.5px',
                      color: '#334155',
                      lineHeight: 1.45,
                    }}
                  >
                    {store.adDescription}
                  </p>
                  {store.note ? (
                    <p
                      style={{
                        margin: '6px 0 0',
                        fontSize: '12px',
                        fontWeight: 600,
                        color: '#b45309',
                        lineHeight: 1.4,
                      }}
                    >
                      Lưu ý: {store.note}
                    </p>
                  ) : null}
                </div>

                <div
                  style={{
                    marginTop: 'auto',
                    paddingTop: '6px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    fontSize: '12.5px',
                    color: '#475569',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', lineHeight: 1.4 }}>
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={{ flexShrink: 0, marginTop: '2px' }}
                      aria-hidden="true"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                    <span>{store.hours}</span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingTop: '4px',
                      borderTop: '1px solid #f1f5f9',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setMode(store.id, mode === 'satellite' ? 'photo' : 'satellite')}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        fontSize: '12.5px',
                        fontWeight: 700,
                        color: '#b45309',
                        cursor: 'pointer',
                      }}
                    >
                      {mode === 'satellite' ? 'Xem ảnh cửa hàng' : 'Xem vệ tinh tại đây'}
                    </button>
                    <a
                      href={buildBookstoreSatelliteLinkUrl(store)}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        color: '#047857',
                        textDecoration: 'none',
                      }}
                    >
                      Mở Google Maps
                      <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M5 12h14" />
                        <path d="m12 5 7 7-7 7" />
                      </svg>
                    </a>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Tóm tắt so sánh nhanh 04 nhà sách */}
      <div
        style={{
          marginTop: '20px',
          backgroundColor: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          padding: '16px 18px',
        }}
      >
        <h3
          style={{
            margin: '0 0 12px',
            fontSize: '15px',
            fontWeight: 800,
            color: '#0f172a',
          }}
        >
          Bảng tóm tắt so sánh nhanh 04 nhà sách khu vực
        </h3>
        <div style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '13px',
              textAlign: 'left',
              minWidth: '640px',
            }}
          >
            <thead>
              <tr style={{ borderBottom: '2px solid #e2e8f0', color: '#064e3b' }}>
                <th style={{ padding: '8px 10px', fontWeight: 700 }}>Nhà sách</th>
                <th style={{ padding: '8px 10px', fontWeight: 700 }}>Địa chỉ</th>
                <th style={{ padding: '8px 10px', fontWeight: 700 }}>Số điện thoại</th>
                <th style={{ padding: '8px 10px', fontWeight: 700 }}>Giờ mở cửa</th>
                <th style={{ padding: '8px 10px', fontWeight: 700 }}>Đánh giá</th>
                <th style={{ padding: '8px 10px', fontWeight: 700 }}>Điểm nổi bật</th>
              </tr>
            </thead>
            <tbody>
              {PARTNER_BOOKSTORES.map((store) => (
                <tr key={`row-${store.id}`} style={{ borderBottom: '1px solid #f1f5f9', color: '#0f172a' }}>
                  <td style={{ padding: '9px 10px', fontWeight: 700 }}>{store.name}</td>
                  <td style={{ padding: '9px 10px', color: '#334155' }}>{store.address}</td>
                  <td style={{ padding: '9px 10px', whiteSpace: 'nowrap' }}>
                    <a href={normalizeTelHref(store.phone)} style={{ color: '#047857', fontWeight: 600, textDecoration: 'none' }}>
                      {store.phone}
                    </a>
                  </td>
                  <td style={{ padding: '9px 10px', color: '#334155' }}>{store.shortHours}</td>
                  <td style={{ padding: '9px 10px', fontWeight: 700, whiteSpace: 'nowrap' }}>
                    {store.rating
                      ? `${store.rating}${typeof store.reviewCount === 'number' ? ` (${store.reviewCount})` : ''}`
                      : 'Đối tác chính thức'}
                  </td>
                  <td style={{ padding: '9px 10px', color: '#475569' }}>{store.highlightBadge}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
