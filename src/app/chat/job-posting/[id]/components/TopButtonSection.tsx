import HowToUseButton from "./buttons/HowToUseButton";
import SendResumeButton from "./buttons/SendResumeButton";
import { UserJobPostingChatChannelType } from "@/types/chat/job-posting/user-job-posting-chat-channel-type";
import ViewJobPostingButton from "./buttons/ViewJobPostingButton";
import ViewResumeButton from "./buttons/ViewResumeButton";
import styled from "styled-components";

const Container = styled.div`
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding: 8px 16px;
`;

const TopButtonSection = ({
  canSend,
  userChannel,
  userId,
}: {
  canSend: boolean;
  userChannel: UserJobPostingChatChannelType | null;
  userId: string | null;
}) => {
  // console.log("moonsae topButtonSection channel", userChannel);

  if (!userChannel) return null;

  const { channelType, channelId, otherUser, postId } = userChannel;
  const legacyChannelParts =
    userChannel.schemaVersion === 2 ? [] : channelId.split("_");
  const resolvedPostId =
    postId ??
    (channelType === "jobPostingApplicant" || channelType === "jobPostingStore"
      ? legacyChannelParts[legacyChannelParts.length - 2]
      : legacyChannelParts[legacyChannelParts.length - 1]);

  const renderButtons = () => {
    switch (channelType) {
      case "jobPostingApplicant":
        return (
          <>
            <HowToUseButton />
            <SendResumeButton disabled={!canSend}
              channelId={channelId}
              senderId={userId}
              receiverId={otherUser.id}
            />
            <ViewJobPostingButton postId={resolvedPostId} label="공고 보기" />
          </>
        );
      case "jobPostingStore":
        return (
          <>
            <HowToUseButton />
            <ViewJobPostingButton postId={resolvedPostId} label="모집공고 보기" />
          </>
        );
      case "resumeApplicant":
        return (
          <>
            <HowToUseButton />
            <ViewResumeButton postId={resolvedPostId} />
          </>
        );
      case "resumeStore":
        return (
          <>
            <HowToUseButton />
            <ViewResumeButton postId={resolvedPostId} />
          </>
        );
      default:
        return null;
    }
  };
  return <Container>{renderButtons()}</Container>;
};

export default TopButtonSection;
