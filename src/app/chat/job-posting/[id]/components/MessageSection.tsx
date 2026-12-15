import { isTransferWarningText, TransferWarningCard } from "./TransferWarningCard";
import { DeletedMessage, MessageActions } from "./message-actions";
import {
  JobPostingChatMessageType,
  JobPostingChatMessageTypeEnum,
} from "@/types/chat/job-posting/job-posting-chat-message-type";
import { Fragment, useEffect, useRef } from "react";

import CenterSpinner from "@/components/spinners/CenterSpinner";
import Link from "next/link";
import { Timestamp } from "firebase/firestore";
import { UserJobPostingChatChannelType } from "@/types/chat/job-posting/user-job-posting-chat-channel-type";
import { WEB_DOMAIN } from "@/apis/consts";
import { colors } from "@/styles/colors";
import { fonts } from "@/styles/fonts";
import moment from "moment";
import pxToVw from "@/lib/dpi-converter";
import styled from "styled-components";
import { useAuthStore } from "@/stores/auth-store";
import { useJobPostingChatChannelStore } from "@/stores/job-posting-chat-channel-store";
import { useJobPostingChatMessageStore } from "@/stores/job-posting-chat-message-store";

const Container = styled.div``;

const MessagesContainer = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: ${pxToVw(16)};
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding-bottom: 12px;
  &::before { content: ""; margin-top: auto; }
  & > * { flex-shrink: 0; }
`;

const MessageWrapper = styled.div<{ $isMine: boolean; $first:boolean }>`
  display: flex;
  flex-direction: ${(props) => (props.$isMine ? "row-reverse" : "row")};
  align-items: flex-start;
  margin-top: ${p=> p.$first ? "16px" : "6px"};
`;

const ProfileContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-right: 6px;
  width: 32px;
`;

const ProfileImage = styled.img`
  width: 32px;
  height: 32px;
  border-radius: 50%;
  margin-bottom: ${pxToVw(4)};
  object-fit: cover;
`;

const ProfileName = styled.span`
  font-size: ${pxToVw(12)};
  color: #666;
  word-break: break-all;
  text-align: center;
`;

const MessageItem = styled.div<{ $isMine: boolean; $first: boolean; $photo: boolean }>`
  ${(props) => (props.$isMine ? fonts.whiteNormal14 : fonts.blackNormal14)}
  padding: ${pxToVw(8)} ${pxToVw(12)};
  background-color: ${(props) =>
    props.$isMine ? "#1d2024" : "#eff1f4"};
  color: ${(props) => (props.$isMine ? "white" : "black")};
  border-radius: 18px;
  border-top-left-radius: ${p => p.$first && !p.$isMine ? "6px" : "18px"};
  border-top-right-radius: ${p => p.$first && p.$isMine ? "6px" : "18px"};
  max-width: ${p => p.$isMine ? "264px" : "232px"};
  white-space: pre-wrap; overflow-wrap: anywhere;
  ${p => p.$photo && "background: transparent; padding: 0; border-radius: 18px;"}
`;

const MessageContainer = styled.div`
  display: flex;
  flex-direction: row;
  justify-content: flex-end;
  align-items: flex-end;
  gap: 6px;
  max-width: 100%;
`;

const MessageStatusContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: ${pxToVw(4)};
`;

const SystemMessageWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: ${pxToVw(10)} 0;
`;

const SystemMessageText = styled.div`
  background: #f8f9fb;
  color: #525a66;
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  text-align: center;
  border-radius: 12px;
  padding: 6px 12px;
  max-width: 100%;
`;

const ReadStatusText = styled.span`
  font-size: ${pxToVw(12)};
  color: #666;
  line-height: 18px;
`;

const LinkButton = styled(Link)`
  display: inline-block;
  margin-top: ${pxToVw(8)};
  padding: ${pxToVw(6)} ${pxToVw(12)};
  background-color: #ffffff;
  color: #007bff;
  border-radius: ${pxToVw(4)};
  text-decoration: none;
  font-size: ${pxToVw(14)};

  &:hover {
    background-color: #f8f9fa;
  }
`;

const MessageTime = styled.span`
  font-size: ${pxToVw(12)};
  color: #666;
  align-self: flex-end;
  white-space: nowrap;
`;

const SystemMessage = ({ message }: { message: JobPostingChatMessageType }) => (
  <SystemMessageWrapper>
    {message && (
      <>
        <SystemMessageText>{message.message.replace(/님이\s+채팅방을 나갔어요$/, "님이 채팅방을 나갔어요")}</SystemMessageText>
      </>
    )}
  </SystemMessageWrapper>
);

function dateOf(message: JobPostingChatMessageType) {
  const at = message.createdAt as Timestamp;
  return typeof at?.toDate === "function" ? at.toDate() : undefined;
}
function continuesGroup(older?: JobPostingChatMessageType, newer?: JobPostingChatMessageType) {
  if (!older || !newer || older.isSystemMessage || newer.isSystemMessage || older.deletedAt || newer.deletedAt ||
    older.messageType === JobPostingChatMessageTypeEnum.SYSTEM || newer.messageType === JobPostingChatMessageTypeEnum.SYSTEM || older.senderId !== newer.senderId) return false;
  const a = dateOf(older), b = dateOf(newer);
  return !!a && !!b && a.toDateString() === b.toDateString() && b.getTime() - a.getTime() < 600000;
}

const MessageSection = ({
  userChannel,
  source,
  blocked,
}: {
  blocked: boolean;
  userChannel: UserJobPostingChatChannelType;
  source: string;
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { messages, loading } = useJobPostingChatMessageStore((state) => ({
    messages: state.messages,
    loading: state.loading,
  }));
  const { userId } = useAuthStore((state) => ({
    userId: state.userId,
  }));
  const currentUnreadCount =
    typeof userChannel.unreadCount === "number" && userChannel.unreadCount > 0
      ? userChannel.unreadCount
      : 0;

  const {
    markJobPostingChannelMessagesRead,
    otherUserJobPostingChatChannel,
    subscribeToOtherUser,
  } = useJobPostingChatChannelStore((state) => ({
    markJobPostingChannelMessagesRead: state.markJobPostingChannelMessagesRead,
    otherUserJobPostingChatChannel: state.otherUserJobPostingChatChannel,
    subscribeToOtherUser: state.subscribeToOtherUser,
  }));

  useEffect(() => {
    if (!userChannel?.channelId || !userChannel.otherUser?.id) return;

    const unsubscribe = subscribeToOtherUser(
      userChannel.channelId,
      userChannel.otherUser.id,
    );

    return () => {
      unsubscribe();
    };
  }, [
    userChannel?.channelId,
    userChannel?.otherUser?.id,
    subscribeToOtherUser,
  ]);

  useEffect(() => {
    if (!userChannel?.channelId || !userId || loading) return;
    // 앱이 백그라운드인 동안 도착한 메시지는 사용자가 보지 않았으므로 읽음으로
    // 기록하지 않는다. 화면이 다시 보이면 아래 visibilitychange에서 기록한다.
    if (document.visibilityState !== "visible") return;

    void markJobPostingChannelMessagesRead(userChannel.channelId, userId);
  }, [
    userChannel?.channelId,
    userId,
    messages.length,
    loading,
    currentUnreadCount,
    markJobPostingChannelMessagesRead,
  ]);

  useEffect(() => {
    if (!userChannel?.channelId || !userId) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void markJobPostingChannelMessagesRead(userChannel.channelId, userId);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [userChannel?.channelId, userId, markJobPostingChannelMessagesRead]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // 채팅방 첫 접속시 스크롤 아래로
  useEffect(() => {
    if (!loading) {
      messagesEndRef.current?.scrollIntoView({ behavior: "instant" });
    }
  }, [loading]);

  // 새 메시지가 올 때마다 스크롤 아래로
  useEffect(() => {
    scrollToBottom();
  }, [messages.length]);

  const checkIsRead = (
    messageCreatedAt: Timestamp,
    message: JobPostingChatMessageType,
  ) => {
    // 내가 보낸 메시지인 경우에만 상대방의 lastReadAt 확인
    if (userId === message.senderId) {
      const otherLastReadAt =
        otherUserJobPostingChatChannel?.lastReadAt as Timestamp | null;
      return otherLastReadAt
        ? typeof messageCreatedAt?.toMillis === "function" && typeof otherLastReadAt?.toMillis === "function" && messageCreatedAt.toMillis() <= otherLastReadAt.toMillis()
        : false;
    }
    return true; // 상대방 메시지는 항상 false 반환
  };

  return (
    <MessagesContainer>
      {loading ? (
        <CenterSpinner />
      ) : (
        <>
          {messages.map((message, index) => {
            const previous = messages[index-1];
            const first = !continuesGroup(previous, message);
            const last = !continuesGroup(message, messages[index+1]);
            const date = dateOf(message);
            const own = message.senderId === userId;
            return <Fragment key={message.id}>
              {date && (!previous || date.toDateString() !== dateOf(previous)?.toDateString()) &&
                <p style={{textAlign:"center",fontSize:12,color:"#99a2ad",margin:"16px 0"}}>{date.getFullYear()}년 {date.getMonth()+1}월 {date.getDate()}일({"일월화수목금토"[date.getDay()]})</p>}
              {message.deletedAt ? <DeletedMessage /> :
                message.messageType === JobPostingChatMessageTypeEnum.SYSTEM ? <SystemMessage message={message}/> :
                own ? <MyMessage first={first} last={last} channelId={userChannel.channelId} userId={userId ?? ""} message={message}
                  isRead={checkIsRead(message.createdAt as Timestamp, message)} source={source}/> :
                <OtherMessage first={first} last={last} blocked={blocked} channelId={userChannel.channelId} userId={userId ?? ""} message={message} userChannel={userChannel} source={source}/>}
              {!message.deletedAt && !message.isSystemMessage && message.messageType === JobPostingChatMessageTypeEnum.TEXT && isTransferWarningText(message.message) && <TransferWarningCard />}
            </Fragment>;
          })}
          {userChannel?.otherUserLeft && !messages.some(m =>
            m.messageType === JobPostingChatMessageTypeEnum.SYSTEM && /채팅방을 나갔어요$/.test(m.message.trim())
          ) && <SystemMessageWrapper><SystemMessageText>{userChannel.otherUser?.DisplayName || "상대방"}님이 채팅방을 나갔어요</SystemMessageText></SystemMessageWrapper>}
          <div ref={messagesEndRef} /> {/* 스크롤 위치 지정을 위한 요소 */}
        </>
      )}
    </MessagesContainer>
  );
};

export default MessageSection;

// 내 메시지 컴포넌트
const MyMessage = ({
  first, last,
  message,
  isRead,
  source,
  channelId,
  userId,
}: {
  first: boolean; last: boolean;
  message: JobPostingChatMessageType;
  isRead: boolean;
  source: string;
  channelId: string;
  userId: string;
}) => (
  <MessageWrapper $first={first} $isMine={true}>
    <MessageContainer>
      {last && <MessageStatusContainer>
        <ReadStatusText>{isRead ? "읽음" : "1"}</ReadStatusText>
        <MessageTime>
          {moment(dateOf(message)).format("HH:mm")}
        </MessageTime>
      </MessageStatusContainer>}
      <MessageActions message={message} channelId={channelId} userId={userId}>
        <MessageItem $photo={message.messageType === JobPostingChatMessageTypeEnum.IMAGE} $first={first} $isMine={true}>
          {renderMessageContent(message, source)}
        </MessageItem>
      </MessageActions>
    </MessageContainer>
  </MessageWrapper>
);

// 상대방 메시지 컴포넌트
const OtherMessage = ({
  first, last,
  message,
  blocked,
  userChannel,
  source,
  channelId,
  userId,
}: {
  first: boolean; last: boolean;
  message: JobPostingChatMessageType;
  blocked: boolean;
  userChannel: UserJobPostingChatChannelType;
  source: string;
  channelId: string;
  userId: string;
}) => (
  <MessageWrapper $first={first} $isMine={false}>
    <ProfileContainer>
      {first && <ProfileImage src={(!blocked && userChannel.otherUser.profileUrl) || "/images/default_profile_image.jpg"} alt="상대 프로필"
        onClick={() => { const host = (window as Window & { GoAppRouter?: { postMessage: (v: string) => void } }).GoAppRouter;
          if (source === "app") host?.postMessage(JSON.stringify("/designer/profile/"+encodeURIComponent(userChannel.otherUserId))); }} />}
    </ProfileContainer>
    <MessageContainer>
      <MessageActions message={message} channelId={channelId} userId={userId}>
        <MessageItem $photo={message.messageType === JobPostingChatMessageTypeEnum.IMAGE} $first={first} $isMine={false}>
          {renderMessageContent(message, source)}
        </MessageItem>
      </MessageActions>
      {last && <MessageTime>
        {moment(dateOf(message)).format("HH:mm")}
      </MessageTime>}
    </MessageContainer>
  </MessageWrapper>
);

const renderMessageContent = (
  message: JobPostingChatMessageType,
  source: string,
) => {
  if (
    (message.messageType === JobPostingChatMessageTypeEnum.JOB_POSTING ||
      message.messageType === JobPostingChatMessageTypeEnum.RESUME) &&
    message.metaPathList?.[0]
  ) {
    let url = `${WEB_DOMAIN}`;
    // let url = "http://localhost:3008";

    if (message.messageType === JobPostingChatMessageTypeEnum.JOB_POSTING) {
      url += `/job-posting/${message.metaPathList[0].jobPostingId}`;
    } else if (message.messageType === JobPostingChatMessageTypeEnum.RESUME) {
      url += `/resume/${message.metaPathList[0].resumeId}`;
    }

    return (
      <>
        <div>{message.message}</div>
        <LinkButton
          href={`${url}?noButton=true&source=${source}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          {message.messageType === JobPostingChatMessageTypeEnum.JOB_POSTING
            ? "모집공고 보기"
            : "이력서 보기"}
        </LinkButton>
      </>
    );
  }
  if (message.messageType === JobPostingChatMessageTypeEnum.IMAGE) {
    const url = message.metaPathList?.find(meta => meta.href)?.href ?? message.message;
    if (/^https?:\/\//.test(url)) return <ChatPhoto url={url}/>;
  }
  return message.message;
};


function ChatPhoto({url}: {url: string}) {
  const dialog = useRef<HTMLDialogElement>(null);
  return <><button aria-label="사진 크게 보기" onClick={() => dialog.current?.showModal()}><img src={url} alt="채팅 사진" style={{display:"block",width:200,maxWidth:"100%",borderRadius:18}} /></button>
    <dialog ref={dialog} aria-label="사진 전체 화면" onClick={() => dialog.current?.close()} style={{background:"black", width:"100vw", height:"100dvh", maxWidth:"100vw", maxHeight:"100dvh"}}>
      <img src={url} alt="전체 화면 사진" style={{width:"100%",height:"100%",objectFit:"contain"}}/>
      <button style={{position:"absolute",right:16,top:16,color:"white"}} onClick={() => dialog.current?.close()}>닫기</button>
    </dialog></>;
}
