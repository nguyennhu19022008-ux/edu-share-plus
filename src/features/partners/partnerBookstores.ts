export interface PartnerBookstore {
  id: string;
  name: string;
  address: string;
  shortAddress: string;
  area: string;
  routeLabel: string;
  railSide: 'left' | 'right';
  phone: string;
  hours: string;
  shortHours: string;
  rating?: string;
  reviewCount?: number;
  highlightBadge: string;
  adHeadline: string;
  adDescription: string;
  note?: string;
  websiteLabel?: string;
  websiteUrl?: string;
  imageUrl: string;
  satelliteImageUrl?: string;
  mapQuery: string;
  googleMapsUrl: string;
}

/**
 * Danh sách 04 nhà sách thực tế tại khu vực Ngãi Giao (xác minh từ Google Maps).
 */
export const PARTNER_BOOKSTORES: readonly PartnerBookstore[] = [
  {
    id: 'bs-tien-phat',
    name: 'Nhà sách Tiến Phát',
    address: '379 Hùng Vương, Ngãi Giao, TP. Hồ Chí Minh',
    shortAddress: '379 Hùng Vương, Ngãi Giao',
    area: 'Tuyến đường Hùng Vương • Ngãi Giao',
    routeLabel: 'Tuyến Hùng Vương',
    railSide: 'left',
    phone: '0254 3881 501',
    hours: 'Thứ 2 – Thứ 7: 06:15 – 21:00 | Chủ nhật: 08:00 – 21:00',
    shortHours: '06:15 – 21:00 (CN 08:00)',
    rating: '4,9/5',
    reviewCount: 253,
    highlightBadge: 'Đánh giá 4,9/5 (253)',
    adHeadline: 'Mở sớm 06:15 • Hỗ trợ giao hàng',
    adDescription:
      'Đánh giá cao nhất khu vực (4,9/5), hỗ trợ giao hàng và thuận tiện ghé mua nhanh sách giáo khoa, văn phòng phẩm.',
    note: 'Theo thông tin trên bản đồ, cửa hàng chỉ nhận thanh toán tiền mặt.',
    websiteLabel: 'Facebook Nhà sách Tiến Phát',
    websiteUrl: 'https://www.facebook.com/pg/nhasachtienphat/about/?ref=page_internal',
    imageUrl: '/assets/bookstores/tien-phat.jpg',
    mapQuery: 'Nhà sách Tiến Phát, 379 Hùng Vương, Ngãi Giao',
    googleMapsUrl: 'https://www.google.com/maps/place/Bookstore+Tien+Phat/@10.6522635,107.2440536,17z',
  },
  {
    id: 'bs-minh-hung',
    name: 'Nhà sách Minh Hưng',
    address: '387 Hùng Vương, Ngãi Giao, TP. Hồ Chí Minh',
    shortAddress: '387 Hùng Vương, Ngãi Giao',
    area: 'Tuyến đường Hùng Vương • Ngãi Giao',
    routeLabel: 'Tuyến Hùng Vương',
    railSide: 'left',
    phone: '0983 494 916',
    hours: 'Thứ 2 – Thứ 6: 06:00 – 20:00 | Thứ 7: 06:00 – 18:00 | CN: 06:30 – 12:00',
    shortHours: '06:00 – 20:00 (T2–T6)',
    highlightBadge: 'Đối tác đã ký Thư ngỏ',
    adHeadline: 'Mở sớm nhất 06:00 • Photo – In – Scan & SGK',
    adDescription:
      'Đối tác đã ký Thư ngỏ cùng Edu Share+, tích hợp văn phòng phẩm, sách giáo khoa và dịch vụ photocopy – in ấn – scan tài liệu.',
    imageUrl: '/assets/bookstores/minh-hung.jpg',
    mapQuery: 'Nhà Sách Minh Hưng, 387 Hùng Vương, Ngãi Giao',
    googleMapsUrl: 'https://www.google.com/maps/place/Nh%C3%A0+S%C3%A1ch+Minh+H%C6%B0ng/@10.6525841,107.2363522,15z',
  },
  {
    id: 'bs-tin-duc',
    name: 'Nhà sách Tín Đức',
    address: '154 Lê Hồng Phong, Ngãi Giao, TP. Hồ Chí Minh',
    shortAddress: '154 Lê Hồng Phong, Ngãi Giao',
    area: 'Tuyến đường Lê Hồng Phong • Ngãi Giao',
    routeLabel: 'Tuyến Lê Hồng Phong',
    railSide: 'right',
    phone: '0254 3881 212',
    hours: 'Thứ 2 – Thứ 7: 07:00 – 21:30 | Chủ nhật: 09:30 – 20:30',
    shortHours: '07:00 – 21:30 (T2–T7)',
    rating: '4,4/5',
    reviewCount: 10,
    highlightBadge: 'Đánh giá 4,4/5 • Mở đến 21:30',
    adHeadline: 'Đầy đủ SGK – VPP – Balo & Photocopy',
    adDescription:
      'Đối tác đã ký Thư ngỏ, cung cấp đầy đủ sách giáo khoa, văn phòng phẩm, balo học sinh và dịch vụ photocopy đến 21:30.',
    imageUrl: '/assets/bookstores/tin-duc.jpg',
    mapQuery: 'Nhà sách Tín Đức, 154 Lê Hồng Phong, Ngãi Giao',
    googleMapsUrl: 'https://www.google.com/maps/place/Nh%C3%A0+s%C3%A1ch+T%C3%ADn+%C4%90%E1%BB%A9c/@10.6469036,107.2466948,17z',
  },
  {
    id: 'bs-dang-khoa',
    name: 'Nhà sách Đăng Khoa',
    address: '140 Lê Hồng Phong, Ngãi Giao, TP. Hồ Chí Minh',
    shortAddress: '140 Lê Hồng Phong, Ngãi Giao',
    area: 'Tuyến đường Lê Hồng Phong • Ngãi Giao',
    routeLabel: 'Tuyến Lê Hồng Phong',
    railSide: 'right',
    phone: '0963 337 939',
    hours: 'Thứ 2 – Thứ 7: 06:30 – 21:30 | Chủ nhật: 06:30 – 21:30',
    shortHours: '06:30 – 21:30 hàng ngày',
    rating: '3,9/5',
    reviewCount: 31,
    highlightBadge: 'Mở sớm 06:30 • Có Zalo',
    adHeadline: 'Mua nhanh sách vở & VPP trước giờ học',
    adDescription:
      'Mở cửa sớm từ 06:30 đến 21:30 mỗi ngày, hỗ trợ tư vấn qua Zalo 0963 337 939, tiện ghé mua dụng cụ trước giờ vào lớp.',
    imageUrl: '/assets/bookstores/dang-khoa.jpg',
    mapQuery: 'Nhà Sách Đăng Khoa, 140 Lê Hồng Phong, Ngãi Giao',
    googleMapsUrl: 'https://www.google.com/maps/place/Nh%C3%A0+S%C3%A1ch+%C4%90%C4%83ng+Khoa/@10.6466267,107.2471176,17z',
  },
];

export function buildBookstoreSatelliteEmbedUrl(bookstore: PartnerBookstore): string {
  const q = encodeURIComponent(bookstore.mapQuery || `${bookstore.name}, ${bookstore.address}`);
  return `https://maps.google.com/maps?q=${q}&t=k&z=18&ie=UTF8&iwloc=&output=embed`;
}

export function buildBookstoreSatelliteLinkUrl(bookstore: PartnerBookstore): string {
  if (bookstore.googleMapsUrl) {
    return bookstore.googleMapsUrl;
  }
  const q = encodeURIComponent(bookstore.mapQuery || `${bookstore.name}, ${bookstore.address}`);
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

export function normalizeTelHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}
