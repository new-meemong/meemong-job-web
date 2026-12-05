import { ChatActionButton } from "./ChatActionButton";
import { useSearchParams } from "next/navigation";

import { WEB_DOMAIN } from "@/apis/consts";


const ViewJobPostingButton = ({ postId, label }: { postId?: string; label: string }) => {
  const searchParams = useSearchParams();
  const source = searchParams.get("source");

  const handleClick = () => {
    if (!postId) return;

    if (source === "web") {
      // 새 탭에서 job posting 페이지 열기
      window.open(
        `/job-posting/${postId}?noButton=true&source=${source}`,
        "_blank",
      );
    }

    if (
      source === "app" &&
      typeof window !== "undefined" &&
      window.externalLink
    ) {
      window.externalLink(
        `${WEB_DOMAIN}/job-posting/${postId}?noButton=true&source=${source}`,
      );
    }
  };
  return (
    <ChatActionButton onClick={handleClick}>{label}</ChatActionButton>
  );
};

export default ViewJobPostingButton;
