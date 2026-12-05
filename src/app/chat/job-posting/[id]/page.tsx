"use client";

import { useEffect, useMemo, useState } from "react";

import { apiFetch } from "@/apis/fetch";
import toast from "react-hot-toast";
import CenterSpinner from "@/components/spinners/CenterSpinner";
import { JobPostingChatChannelType } from "@/types/chat/job-posting/job-posting-chat-channel-type";
import JobPostingChatDetailHeader from "@/components/headers/JobPostingChatDetailHeader";
import { JobPostingChatMessageTypeEnum } from "@/types/chat/job-posting/job-posting-chat-message-type";
import MessageSection from "./components/MessageSection";
import TopButtonSection from "./components/TopButtonSection";
import { UserJobPostingChatChannelType } from "@/types/chat/job-posting/user-job-posting-chat-channel-type";
import pxToVw from "@/lib/dpi-converter";
import { sendPushNotification } from "@/apis/push-notification";
import styled from "styled-components";
import { useAuthStore } from "@/stores/auth-store";
import { useJobPostingChatChannelStore } from "@/stores/job-posting-chat-channel-store";
import { useJobPostingChatMessageStore } from "@/stores/job-posting-chat-message-store";
import { useSearchParams } from "next/navigation";
import { JOB_POSTING_V2_CHANNEL_UNAVAILABLE_ERROR } from "@/stores/chat/job-posting-chat-message-policy";

const Container = styled.div`
  display: flex;
  flex-direction: column;
  position: fixed;
  inset: 0;
  height: 100dvh;
`;

const InputContainer = styled.div`
  background: white;
  padding: 8px 12px max(8px, env(safe-area-inset-bottom));
  flex-shrink: 0;
`;

const MessageInputRow = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 8px;
  border-radius: 20px;
  background: #f8f9fb;
  box-shadow: inset 0 0 0 1px #eff1f4;
  padding: 4px 4px 4px 16px;
`;

const MessageInput = styled.textarea`
  flex: 1;
  min-width: 0;
  resize: none;
  background: transparent;
  border: 0;
  outline: none;
  font: inherit;
  font-size: 15px;
  line-height: 22px;
  min-height: 32px;
  max-height: 98px;
  overflow-y: auto;
  padding: 5px 0;
  &::placeholder { color: #99a2ad; }
`;

const SendButton = styled.button`
  border: 0;
  padding: 0;
  appearance: none;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  background: #1d2024;
  color: white;
  &:disabled { background: #eff1f4; color: #b7bcc7; }
  &::after {
    content: '';
    background: currentColor;
    width: 16px;
    height: 16px;
    mask: url('/icons/chats/arrow-right-line.svg') center / contain no-repeat;
    transform: rotate(-90deg);
  }
`;

export default function JobPostingChatDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const searchParams = useSearchParams();
  const source = searchParams.get("source") || "web";

  const [userChannel, setUserChannel] =
    useState<UserJobPostingChatChannelType | null>(null);
  const [messageText, setMessageText] = useState("");
  const [sendUnavailable, setSendUnavailable] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const peerId = userChannel?.otherUserId || userChannel?.otherUser?.id;
  const token = useAuthStore(state => state.jwt);
  const [relation, setRelation] = useState<{ key: object; mine: boolean; theirs: boolean } | null>(null);
  const [revision, setRevision] = useState(0);
  const [blockError, setBlockError] = useState(false);
  const key = useMemo(() => ({}), [params.id, peerId, token]);
  const current = relation?.key === key ? relation : null;
  useEffect(() => {
    let active = true;
    setBlockError(!peerId || !token);
    if (peerId && token) {
      Promise.all([
        apiFetch("/api/v1/user-block-users/by-user/" + encodeURIComponent(peerId), "GET"),
        apiFetch("/api/v1/user-block-users/blocked-by/" + encodeURIComponent(peerId), "GET"),
      ]).then(([mine, theirs]) => {
        if (typeof mine?.data !== "boolean" || typeof theirs?.data !== "boolean") throw new Error();
        if (active) setRelation({ key, mine: mine.data, theirs: theirs.data });
      }).catch(() => { if (active) setBlockError(true); });
    }
    return () => { active = false; };
  }, [peerId, token, key, revision]);

  const inactive = sendUnavailable || !!userChannel?.deletedAt || !!userChannel?.otherUserLeft;
  const blocked = !!(current?.mine || current?.theirs);
  const channelUnavailable = inactive || !current || blocked || !!userChannel?.isBlockChannel;
  const hint = inactive ? "채팅방이 비활성화 되었습니다" : !current ? "확인 중..." :
    blocked ? "차단된 채팅방입니다" : userChannel?.isBlockChannel ? "정책위반으로 차단된 유저입니다" : "메시지 보내기";

  async function toggleBlock() {
    if (!current || !peerId) return;
    try {
      if (current.mine) await apiFetch("/api/v1/user-block-users/by-user/" + encodeURIComponent(peerId), "DELETE");
      else await apiFetch("/api/v1/user-block-users", "POST", { blockedUserId: Number(peerId) });
      setRelation({ ...current, mine: !current.mine });
      setRevision(value => value + 1);
    } catch { toast.error("차단 상태를 변경하지 못했어요."); }
  }
  const { userId, login } = useAuthStore((state) => ({
    userId: state.userId,
    login: state.login,
  }));

  const { subscribeToMessages, sendMessage, clearMessages } =
    useJobPostingChatMessageStore((state) => ({
      subscribeToMessages: state.subscribeToMessages,
      sendMessage: state.sendMessage,
      clearMessages: state.clearMessages,
    }));

  const {
    userJobPostingChatChannels,
    markJobPostingChannelMessagesRead,
    markV2JobPostingChannelOpenedOnEntry,
    updateChannelUserInfo,
    subscribeToMine,
  } = useJobPostingChatChannelStore((state) => ({
    userJobPostingChatChannels: state.userJobPostingChatChannels,
    markJobPostingChannelMessagesRead: state.markJobPostingChannelMessagesRead,
    markV2JobPostingChannelOpenedOnEntry:
      state.markV2JobPostingChannelOpenedOnEntry,
    updateChannelUserInfo: state.updateChannelUserInfo,
    subscribeToMine: state.subscribeToMine,
  }));

  useEffect(() => {
    const queryUserId = searchParams.get("userId");

    if (!userId && queryUserId) {
      // 로그인되어 있지 않고 쿼리 파라미터로 userId가 있는 경우
      login(queryUserId); // 해당 userId로 로그인
    }
  }, [userId, searchParams, login]);

  // 웹에서 접근한 경우 리스트에서 채널 찾아서 세팅
  useEffect(() => {
    const initializeChannel = async () => {
      if (source === "app") {
        return;
      }

      const foundUserChannel = userJobPostingChatChannels.find(
        (channel) => channel.channelId === params.id,
      );

      if (foundUserChannel) {
        setUserChannel(foundUserChannel);
      } else if (userJobPostingChatChannels.length > 0) {
        setError("사용자 채널 정보를 찾을 수 없습니다.");
      }
    };

    initializeChannel();
  }, [source, userJobPostingChatChannels, params.id]);

  // 앱에서 접근한 경우 내 채널 구독
  // => 앱에서는 리스트와 상관없이 해당 채널 방을 바로 웹뷰로 띄우기 때문에 새로운 구독 필요
  useEffect(() => {
    if (source !== "app" || !params.id || !userId) {
      return;
    }

    const unsubscribe = subscribeToMine(params.id, userId);

    return () => unsubscribe();
  }, [source, params.id, userId, subscribeToMine]);
  // 앱에서 접근한 경우 내채널 구독후 해당 채널 userChannel로 등록

  useEffect(() => {
    if (source !== "app") return;

    const currentChannel = userJobPostingChatChannels.find(
      (channel) => channel.channelId === params.id,
    );
    if (currentChannel) {
      setUserChannel(currentChannel);
    }
  }, [source, userJobPostingChatChannels, params.id]);

  useEffect(() => {
    if (!params.id) return;

    clearMessages();
    const unsubscribe = subscribeToMessages(params.id);
    return () => {
      unsubscribe();
      clearMessages();
    };
  }, [params.id, subscribeToMessages, clearMessages]);

  useEffect(() => {
    setSendUnavailable(false);
  }, [params.id]);

  useEffect(() => {
    if (!userId || !params.id) return;

    // 채팅방 입장 시 상대방 정보 업데이트
    updateChannelUserInfo(params.id, userId);
    markV2JobPostingChannelOpenedOnEntry(params.id, userId);
  }, [
    userId,
    params.id,
    updateChannelUserInfo,
    markV2JobPostingChannelOpenedOnEntry,
  ]);

  const handleSendMessage = async () => {
    if (
      channelUnavailable ||
      !messageText.trim() ||
      !userChannel?.otherUser?.id ||
      !userId
    ) {
      return;
    }

    try {
      const result = await sendMessage({
        channelId: params.id,
        senderId: userId, // TODO: 실제 사용자 ID로 교체 필요
        receiverId: userChannel.otherUser.id,
        message: messageText,
        messageType: JobPostingChatMessageTypeEnum.TEXT,
      });
      if (!result.success) {
        if (result.errorCode === JOB_POSTING_V2_CHANNEL_UNAVAILABLE_ERROR) {
          setSendUnavailable(true);
        }
        return;
      }
      setMessageText(""); // 메시지 전송 후 입력창 초기화
      await sendPushNotification({
        userId: userChannel.otherUser.id,
        message: messageText,
        chatChannelId: userChannel.channelId,
        schemaVersion: userChannel.schemaVersion ?? 1,
      });
    } catch (error) {
      console.error("메시지 전송 실패:", error);
    }
  };

  const handleBeforeBack = async () => {
    if (!userId || !params.id) return;
    await markJobPostingChannelMessagesRead(params.id, userId);
  };

  if (!userId && source !== "app") {
    return <div>로그인이 필요합니다.</div>;
  }

  if (!userChannel && source !== "app") {
    return <div>채널 정보를 불러오는 중 오류가 발생했습니다.</div>;
  }

  if (source === "app" && !userChannel) {
    return <CenterSpinner />;
  }

  return (
    <Container>
      <JobPostingChatDetailHeader
        otherUserDisplayName={userChannel?.otherUser?.DisplayName || ""}
        source={source}
        channelId={params.id}
        profileUrl={blocked ? undefined : userChannel?.otherUser?.profileUrl}
        peerId={peerId}
        canBlock={!!current}
        byMe={!!current?.mine}
        onBlock={toggleBlock}
        onBeforeBack={handleBeforeBack}
      />

      <TopButtonSection canSend={!channelUnavailable} userChannel={userChannel} userId={userId || null} />

      <MessageSection blocked={blocked} userChannel={userChannel!} source={source} />
      <InputContainer>
        {blockError && <button onClick={() => setRevision(value => value + 1)}>차단 상태 다시 확인</button>}
        <MessageInputRow>
          <MessageInput
            rows={1}
            ref={(field) => { if (field) { field.style.height = "auto"; field.style.height = field.scrollHeight + "px"; } }}
            value={messageText}
            disabled={channelUnavailable}
            onChange={(e) => setMessageText(e.target.value)}
            placeholder={hint}
          />
          <SendButton aria-label="메시지 보내기" disabled={channelUnavailable || !messageText.trim()} onClick={handleSendMessage} />
        </MessageInputRow>
      </InputContainer>
    </Container>
  );
}
