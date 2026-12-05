import { ChatActionButton } from "./ChatActionButton";
import { useSearchParams } from "next/navigation";

import { WEB_DOMAIN } from "@/apis/consts";


const ViewResumeButton = ({ postId }: { postId?: string }) => {
  const searchParams = useSearchParams();
  const source = searchParams.get("source");

  const handleClick = () => {
    if (!postId) return;

    if (source === "web") {
      // 새 탭에서 job posting 페이지 열기
      window.open(`/resume/${postId}?noButton=true&source=${source}`, "_blank");
    }

    if (
      source === "app" &&
      typeof window !== "undefined" &&
      window.externalLink
    ) {
      window.externalLink(
        `${WEB_DOMAIN}/resume/${postId}?noButton=true&source=${source}`,
      );
    }
  };

  return (
    <ChatActionButton onClick={handleClick}>이력서 보기</ChatActionButton>
  );
};

export default ViewResumeButton;
