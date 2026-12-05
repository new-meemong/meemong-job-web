import { useParams, useRouter, useSearchParams } from "next/navigation";

import ConfirmModal from "@/components/modals/ConfirmModal";
import toast from "react-hot-toast";
import { useAuthStore } from "@/stores/auth-store";
import { useJobPostingChatChannelStore } from "@/stores/job-posting-chat-channel-store";

export default function LeaveDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();

  const { user } = useAuthStore((state) => ({
    user: state.user,
  }));

  const channelId = Array.isArray(params.id) ? params.id[0] : params.id;

  const { leaveChannel } = useJobPostingChatChannelStore((state) => ({
    leaveChannel: state.leaveChannel,
  }));

  const handleLeaveChannel = async () => {
    if (!user) return;

    const userName = user.DisplayName;
    const userId = user.id;

    try {
      await leaveChannel(channelId, userId, userName);

      const source = searchParams.get("source");
      const didRequestNativeClose =
        source === "app" &&
        typeof window !== "undefined" &&
        typeof window.closeWebview === "function" &&
        window.closeWebview("close");
      if (!didRequestNativeClose) {
        router.back();
      }
    } catch (error) {
      console.error("채널 나가기 실패:", error);
      toast.error("채널 나가기 실패");
    }
  };

  return <ConfirmModal isOpen={open} onClose={onClose} onConfirm={handleLeaveChannel}
    message="정말 채팅방을 나가시겠습니까?" confirmText="나가기" isWarning />;
}
