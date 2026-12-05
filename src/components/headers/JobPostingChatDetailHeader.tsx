import LeaveDialog from "@/app/chat/job-posting/[id]/components/buttons/LeaveButton";
import { apiFetch } from "@/apis/fetch";
import toast from "react-hot-toast";
import BackIcon from "./header-icons/BackIcon";
import ConfirmModal from "../modals/ConfirmModal";
import OptionIcon from "./header-icons/OptionIcon";
import SingleSelectBottomModal from "../modals/single-select-bottom-modal";
import { colors } from "@/styles/colors";
import { fonts } from "@/styles/fonts";
import pxToVw from "@/lib/dpi-converter";
import styled from "styled-components";
import { useRouter } from "next/navigation";
import { useState } from "react";
// import { useJobPostingEditStore } from "@/stores/job-posting-edit-store";

const Container = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: 50px;
  flex-shrink: 0;
  padding-left: ${pxToVw(8)};
  padding-right: ${pxToVw(8)};
  position: sticky;
  top: 0;
  background-color: white;
  /* border-bottom: ${pxToVw(1)} solid ${colors.greyLine}; */
  z-index: 1;
`;

const LeftContainer = styled.div`
  width: ${pxToVw(40)};
`;

const RightContainer = styled.div`
  width: ${pxToVw(40)};
`;

const Title = styled.span`
  display: flex; align-items: center; gap: 8px; flex: 1;
  ${fonts.greyTextBold18}
`;

const JobPostingChatDetailHeader = ({
  channelId, peerId, profileUrl, byMe, canBlock, onBlock,
  otherUserDisplayName,
  source,
  onBeforeBack,
}: {
  channelId: string;
  peerId?: string;
  profileUrl?: string;
  byMe: boolean;
  canBlock: boolean;
  onBlock: () => Promise<void>;
  otherUserDisplayName: string;
  source: string;
  onBeforeBack?: () => Promise<void>;
}) => {
  const router = useRouter();
  const [isOptionModalOpen, setIsOptionModalOpen] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isNavigatingBack, setIsNavigatingBack] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const host = () => (window as Window & { GoAppRouter?: { postMessage: (value: string) => void } }).GoAppRouter;
  const blockLabel = byMe ? "차단 해제" : "차단하기";
  const options = [
    { key: "나가기", value: "나가기" },
    ...(canBlock ? [{ key: blockLabel, value: blockLabel }] : []),
    { key: "신고하기", value: "신고하기" },
  ];

  const handleBackClick = async () => {
    if (isNavigatingBack) return;
    setIsNavigatingBack(true);
    try {
      await onBeforeBack?.();
    } catch (error) {
      console.error("채팅 읽음 처리 실패:", error);
    }

    if (source === "app" && typeof window.closeWebview === "function") {
      try {
        const didRequestNativeClose = window.closeWebview("close");
        if (didRequestNativeClose) return;
      } catch (error) {
        console.error("앱 WebView 닫기 실패:", error);
      }
    }

    try {
      router.back();
    } catch (error) {
      console.error("채팅 뒤로가기 실패:", error);
    } finally {
      setIsNavigatingBack(false);
    }
  };

  const handleOptionClick = () => {
    setIsOptionModalOpen(true);
  };

  const handleOptionSelect = (option: string | null) => {
    setIsOptionModalOpen(false);

    if (option === "나가기") { setLeaveOpen(true); return; }
    if (option === blockLabel) {
      setIsConfirmModalOpen(true);
    } else if (option === "신고하기") {
      const bridge = source === "app" && host();
      if (bridge) bridge.postMessage(JSON.stringify("/chat/model-matching/report/" + encodeURIComponent(channelId)));
      else setIsReportModalOpen(true);
    }
  };

  return (
    <Container>
      <LeftContainer onClick={handleBackClick}>
        <BackIcon />
      </LeftContainer>
      <Title onClick={() => { if (source === "app" && peerId) host()?.postMessage(JSON.stringify("/designer/profile/" + encodeURIComponent(peerId))); }}>
        <img width={32} height={32} alt="" style={{ borderRadius: "50%", objectFit: "cover" }} src={profileUrl || "/images/default_profile_image.jpg"} />
        {otherUserDisplayName}</Title>
      <RightContainer onClick={handleOptionClick}>
        <span style={{display:"block",transform:"rotate(90deg)"}}><OptionIcon /></span>
      </RightContainer>
      <LeaveDialog open={leaveOpen} onClose={() => setLeaveOpen(false)} />
      <SingleSelectBottomModal
        isOpen={isOptionModalOpen}
        onClose={() => setIsOptionModalOpen(false)}
        options={options}
        onSelect={handleOptionSelect}
      />
      <ConfirmModal
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        message={byMe ? "차단을 해제하시겠습니까?" : "차단하시겠습니까?"}
        confirmText={blockLabel}
        onConfirm={onBlock}
        cancelText="취소"
        isWarning
      />
      <SingleSelectBottomModal isOpen={isReportModalOpen} onClose={() => setIsReportModalOpen(false)}
        options={["타 플랫폼 이용 유도","가격, 프로필 등의 허위기재","불건전한 채팅","과도한 재료비 요구","노쇼(No-Show)","지각, 일방적 예약취소","협의되지 않은 초상권 이미지 사용","기타 (직접입력)"].map(reason => ({key: reason, value: reason}))}
        onSelect={async reason => {
          setIsReportModalOpen(false);
          if (!reason) return;
          const other = reason === "기타 (직접입력)";
          const reasonOtherText = other ? window.prompt("신고 사유를 입력해주세요")?.trim() : undefined;
          if ((other && !reasonOtherText) || !window.confirm("신고하시겠습니까?")) return;
          try {
            await apiFetch("/api/v1/chatting-room-reports", "POST", {chattingRoomId: channelId, reason, ...(other ? {reasonOtherText} : {})});
            toast.success("신고가 접수되었습니다.");
            await handleBackClick();
          } catch { toast.error("신고를 접수하지 못했어요."); }
        }}
      />
    </Container>
  );
};

export default JobPostingChatDetailHeader;
