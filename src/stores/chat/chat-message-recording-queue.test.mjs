import assert from "node:assert/strict";
import test from "node:test";
import { createChatMessageRecordingQueue, resolveChatMessageRecord } from "../../lib/chat-message-recording-queue.ts";
test("jobs recording retries references with the sending account and never resends a message", async () => {
  const items = new Map();
  const storage = {
    get length() {
      return items.size;
    },
    key: (i) => [...items.keys()][i] ?? null,
    getItem: (k) => items.get(k) ?? null,
    setItem: (k, v) => items.set(k, v),
    removeItem: (k) => items.delete(k),
  };
  let owner = { id: "11", token: "first" },
    status = 503;
  const calls = [];
  const queue = createChatMessageRecordingQueue({
    storage: () => storage,
    session: () => owner,
    read: async (r) => resolveChatMessageRecord(r, {senderId: r.senderId, messageType: 'text'}, {}, '2026-10-30T00:00:00.000Z'),
    post: async (body, session) => {
      calls.push([body, session]);
      return status;
    },
  });
  try {
    queue.enqueue({
      sourceCollection: "jobPostingChatChannels",
      channelId: "room",
      messageId: "message",
      senderId: "11",
      receiverUserId: 22,
    });
    await queue.flush();
    assert.equal(items.size, 1);
    owner = { id: "22", token: "other" };
    await queue.flush();
    assert.equal(calls.length, 1);
    owner = { id: "11", token: "first" };
    status = 204;
    await queue.flush();
    assert.deepEqual(calls[0], calls[1]);
    assert.equal(items.size, 0);
  } finally {
    queue.dispose();
  }
});

for (const [postType, postId, field] of [
  ['MODEL_ANNOUNCEMENT','33','beautyApplicationId'],
  ['QUICK_MATCHING_PREMIUM','33','thunderAnnouncementId'],
  ['QUICK_MATCHING_GENERAL','33','thunderAnnouncementId'],
  ['REVIEW_SPECIAL','33','timeSaleMenuId'], ['EXPERIENCE_GROUP','33',null],
  ['HAIR_CONSULTATION','33',null], ['HAIR_CONSULTATION','v3-33','v3HairConsultationId'],
  ['CHAT','0',null], ['JOB_POSTING','33',null], ['RESUME','33',null],
]) test(`records actual room source ${postType}/${postId}`, () => {
  const r = {sourceCollection:'modelMatchingChatChannels',channelId:'room',messageId:'message',senderId:'11',receiverUserId:22};
  const channelType = postType === 'HAIR_CONSULTATION' ? 'hairConsultation' : postType === 'REVIEW_SPECIAL' ? 'reviewSpecial' : ['JOB_POSTING','RESUME'].includes(postType) ? 'jobPosting' : 'modelMatching';
  assert.equal(resolveChatMessageRecord(r, {senderId:'11',messageType:'text'}, {
    schemaVersion:2,channelType,postType,postId,answerId:postType === 'HAIR_CONSULTATION' ? 'v3-999' : null,participantIds:['11','22'],
  }, '2026-10-30T00:00:00.000Z'), 'ready');
  const links = Object.fromEntries(Object.entries(r.body).filter(([key]) => ['beautyApplicationId','thunderAnnouncementId','v3HairConsultationId','timeSaleMenuId'].includes(key)));
  assert.deepEqual(links, field ? {[field]:33} : {});
});
