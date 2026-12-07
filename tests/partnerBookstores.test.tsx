import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  buildBookstoreSatelliteLinkUrl,
  normalizeTelHref,
  PARTNER_BOOKSTORES,
} from '../src/features/partners/partnerBookstores';
import SidePosterRails from '../src/features/partners/SidePosterRails';

test('PARTNER_BOOKSTORES defines 4 verified bookstores balanced across left and right rails', () => {
  assert.equal(PARTNER_BOOKSTORES.length, 4);

  const leftStores = PARTNER_BOOKSTORES.filter((store) => store.railSide === 'left');
  const rightStores = PARTNER_BOOKSTORES.filter((store) => store.railSide === 'right');
  assert.equal(leftStores.length, 2);
  assert.equal(rightStores.length, 2);

  for (const store of PARTNER_BOOKSTORES) {
    assert.ok(store.imageUrl.startsWith('/assets/bookstores/') && store.imageUrl.endsWith('.jpg'));
    const diskPath = path.resolve('public', store.imageUrl.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing bookstore image file: ${diskPath}`);
    assert.ok(fs.statSync(diskPath).size > 0, `Empty bookstore image file: ${diskPath}`);
    assert.match(normalizeTelHref(store.phone), /^tel:\d+/);
    assert.match(buildBookstoreSatelliteLinkUrl(store), /^https:\/\/www\.google\.com\/maps/);
  }
});

test('SidePosterRails renders both left and right editorial poster rails with auto-rotation progress and no manual switcher buttons', () => {
  const html = renderToStaticMarkup(React.createElement(SidePosterRails));

  assert.match(html, /side-poster-rail--left/);
  assert.match(html, /side-poster-rail--right/);
  assert.match(html, /Nhà sách Tiến Phát/);
  assert.match(html, /Nhà sách Tín Đức/);
  assert.match(html, /Xem bản đồ/);
  assert.match(html, /Gọi 0254 3881 501/);
  assert.match(html, /side-poster-progress-bar/);
  assert.doesNotMatch(html, /side-poster-switcher/);
  assert.doesNotMatch(html, /[\u{1F300}-\u{1FAFF}]/u, 'Side posters must use SVG icons instead of emojis');
});
