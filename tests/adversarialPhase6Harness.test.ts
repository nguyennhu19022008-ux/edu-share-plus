import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import {
  calculateReputationScore,
  evaluatePostOwnerReputation,
} from '../src/features/reputation/reputationService';
import {
  generateRecommendations,
} from '../src/features/recommendations/recommendationService';
import {
  buildSmartMarketplacePosts,
  deriveMarketplacePageState,
} from '../src/features/marketplace/marketplacePageModel';
import {
  MarketplaceSmartStrip,
  MarketplacePostCard,
} from '../src/features/marketplace/components/MarketplaceCards';
import {
  estimateItemImpact,
  IMPACT_BENCHMARKS,
  formatVnd,
} from '../src/features/transactions/impactCalculator';
import {
  estimateSchoolPrice,
  validateInputPrice,
} from '../src/features/estimator/priceEstimator';

// =========================================================================
// 1. REPUTATION RANKING ENGINE ADVERSARIAL STRESS TESTS
// =========================================================================

test('Reputation Engine: unverified student with zero trades and no ratings starts at baseline bronze', () => {
  const rep = calculateReputationScore({
    isVerifiedStudent: false,
    completedTradesCount: 0,
  });

  assert.equal(rep.isVerifiedStudent, false);
  assert.equal(rep.completedTradesCount, 0);
  assert.equal(rep.breakdown.verifiedBase, 20);
  assert.equal(rep.breakdown.tradesBonus, 0);
  assert.equal(rep.breakdown.ratingBonus, 15); // default fallback
  assert.equal(rep.breakdown.penalty, 0);
  assert.equal(rep.score, 35);
  assert.equal(rep.tier, 'bronze');
  assert.equal(rep.badgeLabel, 'Tân binh học đường');
  assert.equal(rep.badgeTone, 'normal');
});

test('Reputation Engine: verified student graduates strictly from bronze -> silver -> gold', () => {
  // Bronze boundary (< 60)
  const repBronze = calculateReputationScore({
    isVerifiedStudent: false,
    completedTradesCount: 1, // tradesBonus = 10
    ratings: [3], // ratingBonus = round(3/5 * 20) = 12 -> 20 + 10 + 12 = 42
  });
  assert.equal(repBronze.tier, 'bronze');
  assert.equal(repBronze.score, 42);

  // Silver boundary exact threshold (60)
  // verifiedBase = 50, tradesBonus = 0, ratings = [2.5] -> ratingBonus = round(2.5/5 * 20) = 10 -> 50 + 0 + 10 = 60
  const repSilver = calculateReputationScore({
    isVerifiedStudent: true,
    completedTradesCount: 0,
    ratings: [2.5],
  });
  assert.equal(repSilver.score, 60);
  assert.equal(repSilver.tier, 'silver');
  assert.equal(repSilver.badgeLabel, 'Thành viên tích cực');
  assert.equal(repSilver.badgeTone, 'good');

  // Silver upper boundary (79)
  // verifiedBase = 50, tradesBonus = 10 (1 trade), ratings = [4.75] -> round(4.8/5 * 20) = 19 -> 50 + 10 + 19 = 79
  const repSilverHigh = calculateReputationScore({
    isVerifiedStudent: true,
    completedTradesCount: 1,
    ratings: [4.75],
  });
  assert.equal(repSilverHigh.score, 79);
  assert.equal(repSilverHigh.tier, 'silver');

  // Gold lower boundary exact threshold (80)
  // verifiedBase = 50, tradesBonus = 10 (1 trade), ratings = [5] -> ratingBonus = 20 -> 50 + 10 + 20 = 80
  const repGold = calculateReputationScore({
    isVerifiedStudent: true,
    completedTradesCount: 1,
    ratings: [5],
  });
  assert.equal(repGold.score, 80);
  assert.equal(repGold.tier, 'gold');
  assert.equal(repGold.badgeLabel, 'Đại sứ chia sẻ uy tín');
  assert.equal(repGold.badgeTone, 'excellent');
});

test('Reputation Engine: ratings filtering rejects out-of-range ratings and handles empty/corrupted inputs', () => {
  const repWithCorrupted = calculateReputationScore({
    isVerifiedStudent: true,
    completedTradesCount: 0,
    ratings: [-5, 0, 10, 999, NaN],
  });
  // Since all ratings are out of range (1..5), validRatings is empty, falls back to default 5 star / 15 bonus
  assert.equal(repWithCorrupted.averageRating, 5);
  assert.equal(repWithCorrupted.breakdown.ratingBonus, 15);
  assert.equal(repWithCorrupted.score, 65);
});

test('Reputation Engine: active reports apply 25-point penalty and score floors safely at 0', () => {
  const massivePenalty = calculateReputationScore({
    isVerifiedStudent: false,
    completedTradesCount: 0,
    activeReportsCount: 10, // penalty = 250
  });
  assert.equal(massivePenalty.score, 0);
  assert.equal(massivePenalty.tier, 'bronze');
  assert.equal(massivePenalty.breakdown.penalty, 250);
});

test('Reputation Engine: completedTradesCount caps tradesBonus at 30 points max', () => {
  const maxTrades = calculateReputationScore({
    isVerifiedStudent: true,
    completedTradesCount: 9999,
    ratings: [5],
  });
  assert.equal(maxTrades.breakdown.tradesBonus, 30);
  assert.equal(maxTrades.score, 100);
});

test('Reputation Engine: evaluatePostOwnerReputation handles 10-scale, 100-scale, and non-numeric edge cases', () => {
  // Non-finite score falls back to 5
  const nanEval = evaluatePostOwnerReputation({
    ownerReputationScore: NaN,
  });
  assert.equal(nanEval.normalizedOwnerScore, 5);

  // Negative score clamps to 0
  const negEval = evaluatePostOwnerReputation({
    ownerReputationScore: -10,
  });
  assert.equal(negEval.normalizedOwnerScore, 0);
  assert.ok(negEval.rankScore >= 10);

  // 100-scale score (e.g. 85.0) divides by 10 -> 8.5
  const hundredScale = evaluatePostOwnerReputation({
    ownerReputationScore: 85.0,
    favoriteCount: 5,
    hasImage: true,
    tradeType: 'give',
  });
  assert.equal(hundredScale.normalizedOwnerScore, 8.5);
  assert.equal(hundredScale.reputationSummary.tier, 'gold');
  assert.match(hundredScale.reason, /8\.5\/10/);
  assert.match(hundredScale.reason, /Có ảnh thực tế/);
  assert.match(hundredScale.reason, /5 lượt lưu/);

  // Clamping test: rankScore stays within [10, 99]
  const extremeMax = evaluatePostOwnerReputation({
    ownerReputationScore: 100,
    favoriteCount: 100,
    hasImage: true,
    tradeType: 'Cho tặng',
  });
  assert.ok(extremeMax.rankScore <= 99);
  assert.ok(extremeMax.rankScore >= 10);
});

// =========================================================================
// 2. AI RECOMMENDATION ENGINE ADVERSARIAL STRESS TESTS
// =========================================================================

test('AI Recommendations: grade extraction correctly extracts grade level and avoids false substring matches', () => {
  const samplePosts = [
    {
      id: 'p-12a10',
      title: 'Đề cương tổng hợp',
      className: '12A10',
      tradeType: 'sale',
      price: 20000,
    },
    {
      id: 'p-10a1',
      title: 'Vở bài tập',
      className: '10A1',
      tradeType: 'sale',
      price: 15000,
    },
    {
      id: 'p-no-class-grade10-keyword',
      title: 'Sách giáo khoa Hóa 10 Cánh Diều',
      className: null,
      tradeType: 'sale',
      price: 30000,
    },
    {
      id: 'p-grade10-math-vietnamese-accent',
      title: 'Tài liệu Chuyên đề Vật lí 10 nâng cao',
      className: 'Không công khai',
      tradeType: 'sale',
      price: 10000,
    },
  ];

  // Requesting recommendations for Grade 10 student (className 10A05)
  const recs = generateRecommendations(samplePosts, { className: '10A05' });
  const byId = new Map(recs.map((r) => [r.id, r]));

  // p-10a1 matches className
  assert.equal(byId.get('p-10a1')?.explanationTag, 'Dành cho Khối 10');
  // p-no-class-grade10-keyword matches 'Hóa 10'
  assert.equal(byId.get('p-no-class-grade10-keyword')?.explanationTag, 'Dành cho Khối 10');
  // p-grade10-math-vietnamese-accent matches 'Vật lí 10'
  assert.equal(byId.get('p-grade10-math-vietnamese-accent')?.explanationTag, 'Dành cho Khối 10');

  // Negative test: 12A10 must NOT match grade 10!
  assert.notEqual(byId.get('p-12a10')?.explanationTag, 'Dành cho Khối 10');
});

test('AI Recommendations: negative cases for quantities and monetary units do not trigger grade match', () => {
  const falseTriggerPosts = [
    { id: 'f1', title: 'Tập 10 quyển vở kẻ ngang', tradeType: 'sale', price: 50000 },
    { id: 'f2', title: 'Thước kẻ 10cm Deli', tradeType: 'sale', price: 5000 },
    { id: 'f3', title: 'Bút bi 10 cây giá rẻ', tradeType: 'sale', price: 20000 },
    { id: 'f4', title: 'Sách 100 trang bài tập', tradeType: 'sale', price: 15000 },
    { id: 'f5', title: 'Sổ tay 10.000đ thanh lý', tradeType: 'sale', price: 10000 },
    { id: 'f6', title: 'Bộ màu 10k', tradeType: 'sale', price: 10000 },
  ];

  const recs = generateRecommendations(falseTriggerPosts, { gradeLevel: '10' });
  for (const item of recs) {
    assert.notEqual(
      item.explanationTag,
      'Dành cho Khối 10',
      `Post ${item.id} (${item.title}) should NOT falsely trigger 'Dành cho Khối 10'`
    );
  }
});

test('AI Recommendations: tradeType weighting hierarchy (Grade Match > Give > Casio > Lend > Exchange > Generic)', () => {
  const posts = [
    { id: 'item-generic', title: 'Giấy note vàng', tradeType: 'sale', price: 10000 },
    { id: 'item-exchange', title: 'Bút chì bấm', tradeType: 'Trao đổi', price: 0 },
    { id: 'item-lend', title: 'Compa kim loại', tradeType: 'Cho mượn', price: 0 },
    { id: 'item-casio', title: 'Máy tính Casio fx 570VN', tradeType: 'sale', price: 200000 },
    { id: 'item-give', title: 'Balo học sinh cũ', tradeType: 'Cho tặng', price: 0 },
    { id: 'item-grade', title: 'Sách Ngữ văn 11', tradeType: 'sale', price: 20000 },
  ];

  const recs = generateRecommendations(posts, { gradeLevel: '11' });

  // Correct order based on scores:
  // grade (50 + 40 = 90)
  // give (50 + 25 = 75)
  // casio (50 + 20 = 70)
  // lend (50 + 18 = 68)
  // exchange (50 + 15 = 65)
  // generic (50 + 0 = 50)
  assert.equal(recs[0].id, 'item-grade');
  assert.equal(recs[0].explanationTag, 'Dành cho Khối 11');

  assert.equal(recs[1].id, 'item-give');
  assert.equal(recs[1].explanationTag, 'Tặng 0 đồng');

  assert.equal(recs[2].id, 'item-casio');
  assert.equal(recs[2].explanationTag, 'Đồ dùng thiết yếu');

  assert.equal(recs[3].id, 'item-lend');
  assert.equal(recs[3].explanationTag, 'Mượn ngắn hạn');

  assert.equal(recs[4].id, 'item-exchange');
  assert.equal(recs[4].explanationTag, 'Trao đổi học liệu');

  assert.equal(recs[5].id, 'item-generic');
  assert.equal(recs[5].explanationTag, 'Gợi ý cho bạn');
});

test('AI Recommendations: robust handling of empty, null, and non-array post lists', () => {
  // @ts-expect-error testing invalid inputs
  assert.deepEqual(generateRecommendations(null), []);
  // @ts-expect-error testing invalid inputs
  assert.deepEqual(generateRecommendations(undefined), []);
  assert.deepEqual(generateRecommendations([]), []);
});

// =========================================================================
// 3. SMART STRIP & MARKETPLACE PAGE MODEL ADVERSARIAL STRESS TESTS
// =========================================================================

test('Marketplace Page Model: mode switching between off, rank, and ai maintains data integrity', () => {
  const baseItems = [
    {
      id: 'p1',
      title: 'Đề cương Toán 12',
      description: 'Ôn thi THPT',
      name: 'Trần Văn B',
      className: '12A1',
      tradeType: 'Bán giá rẻ' as const,
      category: 'Sách',
      price: 20000,
      date: '01/09/2026 10:00',
      dateTs: 1000,
      hasImage: false,
      favoriteCount: 1,
      ownerReputationScore: 5.0,
      ownerReputationLabel: 'Khá',
    },
    {
      id: 'p2',
      title: 'Máy tính Casio 580',
      description: 'Máy dùng tốt',
      name: 'Lê C',
      className: '11B1',
      tradeType: 'Cho mượn' as const,
      category: 'Máy tính',
      price: 0,
      date: '02/09/2026 10:00',
      dateTs: 2000,
      hasImage: true,
      favoriteCount: 10,
      ownerReputationScore: 9.5,
      ownerReputationLabel: 'Đại sứ',
    },
  ];

  const readResponse = {
    items: baseItems,
    totalCount: 2,
    page: 1,
    pageSize: 12,
    totalPages: 1,
    stats: { totalOpen: 2, free: 1, sale: 1, hasImage: 1 },
    classes: [],
    categories: [],
  };

  // 1. Mode 'off': posts must equal raw items without reordering
  const stateOff = deriveMarketplacePageState(readResponse, { smartMode: 'off' });
  assert.deepEqual(stateOff.posts, baseItems);
  assert.equal(stateOff.smartPosts.length, 2);

  // 2. Mode 'rank': sorted by rankScore descending
  const stateRank = deriveMarketplacePageState(readResponse, { smartMode: 'rank' });
  assert.equal(stateRank.posts[0].id, 'p2'); // p2 has higher rep (9.5 vs 5.0) + fav + image
  assert.ok(stateRank.posts[0].rankScore > stateRank.posts[1].rankScore);
  assert.match(stateRank.posts[0].recommendationReason, /Đại sứ/);

  // 3. Mode 'ai' with grade 12 student: p1 matches grade 12 (+40) -> p1 aiScore > p2 aiScore
  const stateAi = deriveMarketplacePageState(readResponse, {
    smartMode: 'ai',
    studentClassLabel: '12A3',
  });
  assert.equal(stateAi.posts[0].id, 'p1');
  assert.equal(stateAi.posts[0].explanationTag, 'Dành cho Khối 12');
  assert.equal(stateAi.posts[1].id, 'p2');
  assert.equal(stateAi.posts[1].explanationTag, 'Đồ dùng thiết yếu');
});

test('MarketplaceSmartStrip: SSR rendering safety with 0 items, 1 item, and >6 items', () => {
  // 1. Empty posts renders gracefully without errors
  const emptyHtml = renderToStaticMarkup(
    React.createElement(MarketplaceSmartStrip, {
      posts: [],
      mode: 'rank',
      filteredCount: 0,
    })
  );
  assert.match(emptyHtml, /v26-empty-state/);
  assert.match(emptyHtml, /Chưa có bài đăng phù hợp/);

  // 2. 8 posts rendered -> strictly slice to 6 mini-cards
  const manyPosts = Array.from({ length: 8 }).map((_, i) => ({
    id: `card-${i}`,
    title: `Sách ôn tập ${i}`,
    description: '',
    name: `Học sinh ${i}`,
    className: '10A1',
    tradeType: 'Cho tặng' as const,
    category: 'Sách',
    price: 0,
    date: '2026-09-01',
    dateTs: Date.now(),
    hasImage: true,
    favoriteCount: i,
    ownerReputationScore: 8,
    rankScore: 80 + i,
    aiScore: 70 + i,
    reputationBadgeLabel: 'Đại sứ',
    explanationTag: 'Tặng 0 đồng',
    recommendationReason: 'Học sinh tặng',
  }));

  const manyHtml = renderToStaticMarkup(
    React.createElement(MarketplaceSmartStrip, {
      posts: manyPosts,
      mode: 'ai',
      filteredCount: 8,
      studentClassLabel: '10A1',
    })
  );

  // Verify slice(0, 6)
  assert.match(manyHtml, /#01/);
  assert.match(manyHtml, /#06/);
  assert.doesNotMatch(manyHtml, /#07/);
  assert.doesNotMatch(manyHtml, /#08/);
  assert.match(manyHtml, /Đang phân tích 8\/8 bài phù hợp/);
});

// =========================================================================
// 4. CIRCULAR IMPACT & PRICE ESTIMATOR ADVERSARIAL STRESS TESTS
// =========================================================================

test('Circular Impact: category matching handles mixed case, diacritics, and partial strings', () => {
  // Benchmark matching by code or name
  const tb1 = estimateItemImpact('textbook', 'give', 0);
  const tb2 = estimateItemImpact('Sách giáo khoa lớp 11', 'give', 0);
  assert.equal(tb1.financialSaved, tb2.financialSaved);
  assert.equal(tb1.wasteReducedKg, tb2.wasteReducedKg);

  const calc = estimateItemImpact('Máy tính cầm tay Casio', 'loan', 0);
  assert.equal(calc.financialSaved, Math.round(350000 / 2));
  assert.equal(calc.wasteReducedKg, 0.25);

  // Sale price higher than retail price: financialSaved must floor at 0 (never negative)
  const overpriceSale = estimateItemImpact('textbook', 'sale', 100000); // retail 50000, sale 100000
  assert.equal(overpriceSale.financialSaved, 0);

  // Unknown category fallback to 'other'
  const unknown = estimateItemImpact('Vật thể lạ chưa biết', 'give', 0);
  assert.equal(unknown.financialSaved, 40000);
  assert.equal(unknown.wasteReducedKg, 0.40);
});

test('Smart Price Estimator: condition discount factors and ceiling enforcement', () => {
  // Calculator with custom retail price 500,000 VND
  const calcEst = estimateSchoolPrice({
    categoryCodeOrName: 'calculator',
    condition: 'good_85',
    originalRetailPrice: 500000,
  });

  // maxCeilingRatio for calculator is 0.60 -> ceiling = 300,000 VND
  assert.equal(calcEst.maxCeilingPrice, 300000);
  // minFactor = 0.30 -> min = 150,000 VND; maxFactor = 0.45 -> max = 225,000 VND
  assert.equal(calcEst.suggestedMinPrice, 150000);
  assert.equal(calcEst.suggestedMaxPrice, 225000);

  // Validation:
  // 0 VND (giveaway) is always valid
  assert.equal(validateInputPrice(0, calcEst).isValid, true);
  // 200,000 VND (within ceiling) is valid
  assert.equal(validateInputPrice(200000, calcEst).isValid, true);
  // 350,000 VND (above 300,000 ceiling) is invalid
  const invalidVal = validateInputPrice(350000, calcEst);
  assert.equal(invalidVal.isValid, false);
  assert.match(invalidVal.warningMessage || '', /vượt quá mức giá trần khuyến nghị/);

  // Fair condition advice note
  const fairEst = estimateSchoolPrice({
    categoryCodeOrName: 'textbook',
    condition: 'fair_70',
  });
  assert.match(fairEst.adviceMessage, /Đồ dùng có dấu vết sử dụng nên ưu tiên giá rẻ hoặc tặng kèm/);
});
