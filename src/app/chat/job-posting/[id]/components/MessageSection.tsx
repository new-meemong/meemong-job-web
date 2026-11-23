import { DeletedMessage, MessageActions } from "./message-actions";
import {
  JobPostingChatMessageType,
  JobPostingChatMessageTypeEnum,
} from "@/types/chat/job-posting/job-posting-chat-message-type";
import { useEffect, useRef } from "react";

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
  padding-bottom: ${pxToVw(60)};
`;

const MessageWrapper = styled.div<{ $isMine: boolean }>`
  display: flex;
  flex-direction: ${(props) => (props.$isMine ? "row-reverse" : "row")};
  align-items: flex-start;
  margin-bottom: ${pxToVw(20)};
`;

const ProfileContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-right: ${pxToVw(8)};
  width: ${pxToVw(40)};
`;

const ProfileImage = styled.img`
  width: ${pxToVw(40)};
  height: ${pxToVw(40)};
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

const MessageItem = styled.div<{ $isMine: boolean }>`
  ${(props) => (props.$isMine ? fonts.whiteNormal14 : fonts.blackNormal14)}
  padding: ${pxToVw(8)} ${pxToVw(12)};
  background-color: ${(props) =>
    props.$isMine ? colors.modelSecondary : colors.purpleBackground2};
  color: ${(props) => (props.$isMine ? "white" : "black")};
  border-radius: ${pxToVw(8)};
`;

const MessageContainer = styled.div`
  display: flex;
  flex-direction: row;
  justify-content: flex-end;
  align-items: flex-end;
  gap: ${pxToVw(4)};
  max-width: 80%;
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

const SystemMessageTime = styled.span`
  font-size: ${pxToVw(12)};
  color: #666;
  margin-bottom: ${pxToVw(4)};
`;

const SystemMessageText = styled.div`
  ${fonts.blackNormal14}
  text-align: center;
  /* background-color: ${colors.greyBackground}; */
  padding: ${pxToVw(4)} ${pxToVw(12)};
  max-width: 80%;
`;

const ReadStatusText = styled.span`
  font-size: ${pxToVw(12)};
  color: #666;
  min-width: ${pxToVw(20)};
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
  min-width: ${pxToVw(60)};
`;

const SystemMessage = ({ message }: { message: JobPostingChatMessageType }) => (
  <SystemMessageWrapper>
    {message && (
      <>
        <SystemMessageTime>
          {moment((message.createdAt as Timestamp).toDate()).format(
            "MM.DD HH:mm",
          )}
        </SystemMessageTime>
        <SystemMessageText>{message.message}</SystemMessageText>
      </>
    )}
  </SystemMessageWrapper>
);

const MessageSection = ({
  userChannel,
  source,
}: {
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
        ? messageCreatedAt?.toMillis() <= otherLastReadAt?.toMillis()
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
          {messages.map((message) => {
            if (message.deletedAt) return <DeletedMessage key={message.id} />;
            const messageCreatedAt = message.createdAt as Timestamp;
            const isRead = checkIsRead(messageCreatedAt, message);

            if (message.messageType === JobPostingChatMessageTypeEnum.SYSTEM) {
              return <SystemMessage key={message.id} message={message} />;
            }

            return message.senderId === userId ? (
              <MyMessage
                channelId={userChannel.channelId}
                userId={userId ?? ""}
                key={message.id}
                message={message}
                isRead={isRead}
                source={source}
              />
            ) : (
              <OtherMessage
                channelId={userChannel.channelId}
                userId={userId ?? ""}
                key={message.id}
                message={message}
                userChannel={userChannel}
                source={source}
              />
            );
          })}
          <div ref={messagesEndRef} /> {/* 스크롤 위치 지정을 위한 요소 */}
        </>
      )}
    </MessagesContainer>
  );
};

export default MessageSection;

// 내 메시지 컴포넌트
const MyMessage = ({
  message,
  isRead,
  source,
  channelId,
  userId,
}: {
  message: JobPostingChatMessageType;
  isRead: boolean;
  source: string;
  channelId: string;
  userId: string;
}) => (
  <MessageWrapper $isMine={true}>
    <MessageContainer>
      <MessageStatusContainer>
        <ReadStatusText>{isRead ? "읽음" : "1"}</ReadStatusText>
        <MessageTime>
          {moment((message.createdAt as Timestamp)?.toDate()).format(
            "MM.DD HH:mm",
          )}
        </MessageTime>
      </MessageStatusContainer>
      <MessageActions message={message} channelId={channelId} userId={userId}>
        <MessageItem $isMine={true}>
          {renderMessageContent(message, source)}
        </MessageItem>
      </MessageActions>
    </MessageContainer>
  </MessageWrapper>
);

// 상대방 메시지 컴포넌트
const OtherMessage = ({
  message,
  userChannel,
  source,
  channelId,
  userId,
}: {
  message: JobPostingChatMessageType;
  userChannel: UserJobPostingChatChannelType;
  source: string;
  channelId: string;
  userId: string;
}) => (
  <MessageWrapper $isMine={false}>
    <ProfileContainer>
      <ProfileImage
        src={
          userChannel?.otherUser?.profileUrl ||
          "/images/default_profile_image.jpg"
        }
        alt="프로필"
      />
      <ProfileName>
        {userChannel?.otherUser?.DisplayName || "사용자"}
      </ProfileName>
    </ProfileContainer>
    <MessageContainer>
      <MessageActions message={message} channelId={channelId} userId={userId}>
        <MessageItem $isMine={false}>
          {renderMessageContent(message, source)}
        </MessageItem>
      </MessageActions>
      <MessageTime>
        {moment((message.createdAt as Timestamp).toDate()).format(
          "MM.DD HH:mm",
        )}
      </MessageTime>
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
  return message.message;
};
