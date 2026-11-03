import { doc, getDocFromServer, Timestamp } from "firebase/firestore";
import {
  createChatMessageRecordingQueue,
  resolveChatMessageRecord,
  type ChatMessageRecord,
} from "./chat-message-recording-queue";
import { useAuthStore } from "@/stores/auth-store";
import { db } from "./firebase";
import { postChatMessageRecord } from "@/apis/chat-message-recording";

export const chatMessageRecording = createChatMessageRecordingQueue({
  storage: () => window.localStorage,
  session: () => {
    const user = useAuthStore.getState();
    return user.userId && user.jwt
      ? { id: user.userId, token: user.jwt }
      : null;
  },
  read: async (record) => {
    const snapshot = await getDocFromServer(
      doc(
        db,
        record.sourceCollection,
        record.channelId,
        "messages",
        record.messageId,
      ),
    );
    if (!snapshot.exists()) return "rejected";
    const value = snapshot.data();
    if (snapshot.metadata.hasPendingWrites || !(value.createdAt instanceof Timestamp)) return 'pending';
    const channel = await getDocFromServer(doc(db, record.sourceCollection, record.channelId));
    if (!channel.exists()) return 'rejected';
    return resolveChatMessageRecord(record, value, channel.data(), value.createdAt.toDate().toISOString());
  },
  post: async (body, owner) => {
    return postChatMessageRecord(body, owner.token);
  },
});

export function recordAcceptedChatMessage(record: ChatMessageRecord) {
  chatMessageRecording.enqueue(record);
}

if (typeof window !== "undefined") {
  for (const event of ["online", "focus", "storage"])
    window.addEventListener(event, () => void chatMessageRecording.flush());
}
