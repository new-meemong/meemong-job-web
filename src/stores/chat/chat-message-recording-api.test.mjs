import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import * as queueApi from '../../lib/chat-message-recording-queue.ts';
const require = createRequire(import.meta.url);
const ts = require('typescript');
const {Timestamp} = require('firebase/firestore');
const compiled = ts.transpileModule(readFileSync(new URL('../../lib/chat-message-recording.ts', import.meta.url), 'utf8'), {
  compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020},
}).outputText;
for (const senderId of ['11', '22', 'system']) test(`production jobs reader upgrades and freezes metadata: ${senderId}`, async () => {
  const items = new Map();
  const storage = {get length() {return items.size;}, key: (i) => [...items.keys()][i] ?? null,
    getItem: (k) => items.get(k) ?? null, setItem: (k, v) => items.set(k, v), removeItem: (k) => items.delete(k)};
  const ownerId = senderId === '22' ? '22' : '11';
  const peer = ownerId === '11' ? 22 : 11;
  const at = Timestamp.fromDate(new Date('2026-10-30T00:00:00.000Z'));
  let readCount = 0, status = 503;
  const calls = [];
  const ports = {
    'firebase/firestore': {Timestamp, doc: (...parts) => parts, getDocFromServer: async (path) => {
      readCount++;
      return {exists: () => true, metadata: {hasPendingWrites: false}, data: () => path.length === 5
        ? {senderId, messageType: senderId === 'system' ? 'system' : 'unknown-type', analyticsKind: senderId === 'system' ? 'automatic' : 'user', createdAt: at,
            metaPathList: [{key: 'MESSAGE_TYPE', value: 'RESERVATION_CANCELED'}]}
        : {schemaVersion: 2, channelType: 'jobPosting', postType: 'JOB_POSTING', postId: '123', participantIds: ['11','22']}};
    }},
    './chat-message-recording-queue': queueApi,
    '@/stores/auth-store': {useAuthStore: {getState: () => ({userId: ownerId, jwt: 'captured-token'})}},
    './firebase': {db: {}},
    '@/apis/chat-message-recording': {postChatMessageRecord: async (body, token) => {calls.push([{...body}, token]); return status;}},
  };
  const loaded = {exports: {}};
  vm.runInNewContext(`(function(require,module,exports){${compiled}\n})`, {console, window: {localStorage: storage, addEventListener: () => {}}})(
    (name) => {assert.ok(name in ports, name); return ports[name];}, loaded, loaded.exports);
  const queue = loaded.exports.chatMessageRecording;
  try {
    const reference = {sourceCollection: 'jobPostingChatChannels', channelId: 'room', messageId: 'message', senderId, receiverUserId: peer,
      ...(senderId === 'system' ? {recordingUserId: ownerId} : {})};
    items.set('chat-message-recording-v1:' + JSON.stringify([ownerId, reference.sourceCollection, 'room', 'message']), JSON.stringify(reference));
    await queue.flush();
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0], [{sourceCollection: 'jobPostingChatChannels', channelId: 'room', messageId: 'message', receiverUserId: peer,
      senderId, messageType: senderId === 'system' ? 'system' : 'unknown-type', messageSubType: 'RESERVATION_CANCELED',
      analyticsKind: senderId === 'system' ? 'automatic' : 'user', isSystemMessage: senderId === 'system', sentAt: '2026-10-30T00:00:00.000Z'}, 'captured-token']);
    assert.equal(readCount, 2);
    status = 204;
    await queue.flush();
    assert.deepEqual(calls[0], calls[1]);
    assert.equal(readCount, 2);
    assert.equal(items.size, 0);
  } finally {queue.dispose();}
});
