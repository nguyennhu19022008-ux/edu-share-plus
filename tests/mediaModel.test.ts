import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AVATAR_MAX_BYTES,
  POST_MEDIA_MAX_BYTES,
  POST_MEDIA_MAX_FILES,
  extensionForMime,
  validateAvatarFile,
  validatePostMediaFiles,
} from '../src/features/storage/mediaModel';

type TestFile = { name:string; type:string; size:number };
const file = (name:string, type:string, size:number):TestFile => ({ name, type, size });

test('post media accepts JPEG/PNG/WebP up to POST_MEDIA_MAX_FILES and 5 MiB each', () => {
  const files = [
    file('one.jpg', 'image/jpeg', POST_MEDIA_MAX_BYTES),
    file('two.png', 'image/png', 1024),
    file('three.webp', 'image/webp', 2048),
  ];
  assert.equal(validatePostMediaFiles(files), null);
  assert.equal(validatePostMediaFiles([file('exact.webp', 'image/webp', 5 * 1024 * 1024)]), null);
});

test('post media rejects exceeding image count, oversized file and unsupported/HEIC input', () => {
  const overLimit = Array.from({ length:POST_MEDIA_MAX_FILES + 1 }, (_, index) => file(`${index}.jpg`, 'image/jpeg', 32));
  assert.match(validatePostMediaFiles(overLimit) ?? '', new RegExp(`${POST_MEDIA_MAX_FILES} ảnh`, 'i'));
  assert.match(validatePostMediaFiles([file('large.png', 'image/png', POST_MEDIA_MAX_BYTES + 1)]) ?? '', /5 MiB/i);
  assert.match(validatePostMediaFiles([file('phone.heic', 'image/heic', 1024)]) ?? '', /JPEG.*PNG.*WebP/i);
  assert.match(validatePostMediaFiles([file('vector.svg', 'image/svg+xml', 1024)]) ?? '', /JPEG.*PNG.*WebP/i);
});

test('existing post media count participates in the POST_MEDIA_MAX_FILES limit', () => {
  const twoNew = [file('a.jpg', 'image/jpeg', 100), file('b.jpg', 'image/jpeg', 100)];
  assert.equal(validatePostMediaFiles(twoNew, POST_MEDIA_MAX_FILES - 2), null);
  assert.match(validatePostMediaFiles(twoNew, POST_MEDIA_MAX_FILES - 1) ?? '', new RegExp(`${POST_MEDIA_MAX_FILES} ảnh`, 'i'));
});

test('avatar accepts exact 3 MiB supported image and rejects larger/unsupported input', () => {
  assert.equal(validateAvatarFile(file('avatar.png', 'image/png', AVATAR_MAX_BYTES)), null);
  assert.match(validateAvatarFile(file('avatar.png', 'image/png', AVATAR_MAX_BYTES + 1)) ?? '', /3 MiB/i);
  assert.match(validateAvatarFile(file('avatar.gif', 'image/gif', 1024)) ?? '', /JPEG.*PNG.*WebP/i);
});

test('stored extension is derived only from the accepted MIME type', () => {
  assert.equal(extensionForMime('image/jpeg'), 'jpg');
  assert.equal(extensionForMime('image/png'), 'png');
  assert.equal(extensionForMime('image/webp'), 'webp');
  assert.throws(() => extensionForMime('image/heic'), /MEDIA_MIME_UNSUPPORTED/);
});

test('post media supports mobile MIME aliases and file extension fallbacks', () => {
  const batchOne = [
    file('camera.jpg', 'image/jpg', 2048),
    file('PHOTO_UPPER.JPG', 'IMAGE/JPEG', 4096),
    file('screenshot.png', '', 1024), // empty type from some mobile pickers
  ];
  const batchTwo = [
    file('graphic.webp', 'application/octet-stream', 1024), // generic octet-stream
  ];
  assert.equal(validatePostMediaFiles(batchOne), null);
  assert.equal(validatePostMediaFiles(batchTwo), null);
  assert.equal(extensionForMime('image/jpg'), 'jpg');
  assert.equal(extensionForMime('', 'document.png'), 'png');
  assert.equal(extensionForMime('IMAGE/JPEG'), 'jpg');
});

