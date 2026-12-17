"use client";

import { useEffect, useState } from "react";

import BottomButtonSection from "./components/bottom-button-section";
import Divider from "./components/divider";
import OptionalInfoSection from "./components/optional-info-section";
import ProfileSection from "./components/profile-section";
import RequiredInfoSection from "./components/required-info-section";
import ResumeHeader from "@/components/headers/resume-header";
import { ResumeType } from "@/types/resume-type";
import SelfIntroductionSection from "./components/self-introduction-section";
import StoreFloatingButton from "@/components/buttons/store-floating-button";
import TitleSection from "./components/title-section";
import UserProfile from "./components/user-profile-section";
import pxToVw from "@/lib/dpi-converter";
import styled from "styled-components";
import { useAuthStore } from "@/stores/auth-store";
import { useResumeListStore } from "@/stores/resume-list-store";
import { useSearchParams } from "next/navigation";

const Container = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  padding-bottom: ${pxToVw(100)};

  @media (min-width: 600px) {
    border: 1px solid grey;
  }
`;

const ContentContainer = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  padding-top: ${pxToVw(24)};
  padding-left: ${pxToVw(24)};
  padding-right: ${pxToVw(24)};
`;

export default function PageContent({
  initialResume,
}: {
  initialResume: ResumeType;
}) {
  const [resume, setResume] = useState<ResumeType>(initialResume);
  const searchParams = useSearchParams();
  const source = searchParams.get("source") || "app";

  const { userId } = useAuthStore((state) => ({
    userId: state.userId,
  }));

  const { getResume, addResumeViewCount } = useResumeListStore((state) => ({
    getResume: state.getResume,
    addResumeViewCount: state.addResumeViewCount,
  }));

  const authorId = resume?.User?.id;
  const isMine = resume?.userId?.toString() === userId;

  const noButton = searchParams.get("noButton") || undefined; // 앱 채팅에서 하단 버튼 없이 view만 보여줄때

  // 이력서 조회수 증가
  // session당 1번만 증가
  useEffect(() => {
    const handleResumeView = async () => {
      await addResumeViewCount(initialResume.id);
      // const sessionKey = `resumeView_${initialResume.id}`;
      // const timestampKey = `resumeViewTimestamp_${initialResume.id}`;

      // const hasIncremented = sessionStorage.getItem(sessionKey);
      // const lastViewTimestamp = sessionStorage.getItem(timestampKey);
      // const currentTime = new Date().getTime();
      // const oneHour = 60 * 60 * 1000; // 1시간을 밀리초로 변환

      // // 마지막 조회 시간이 1시간 이상 지났거나, 처음 조회하는 경우
      // if (
      //   !lastViewTimestamp ||
      //   currentTime - Number(lastViewTimestamp) >= oneHour
      // ) {
      //   if (!hasIncremented) {
      //     sessionStorage.setItem(sessionKey, "true");
      //   }
      //   sessionStorage.setItem(timestampKey, currentTime.toString());
      //   await addResumeViewCount(initialResume.id);
      // }
    };

    handleResumeView();
  }, [initialResume.id]);

  useEffect(() => {
    window.scrollTo(0, 0); // 페이지 로드 시 스크롤을 최상단으로 이동
  }, []);

  useEffect(() => {
    const _fetch = async () => {
      const { data } = await getResume(initialResume.id);

      if (data) {
        setResume(data as ResumeType);
      }
    };
    _fetch();
  }, [initialResume?.id]);

  if (!resume) {
    return <div>이력서 불러오기 실패</div>;
  }

  return (
    <Container>
      <ResumeHeader
        title="이력서"
        resumeId={resume.id}
        isMine={isMine}
        isEnableButton={!!userId}
        appliedRole={resume.appliedRole}
      />
      <ProfileSection resume={resume} />
      <ContentContainer>
        <UserProfile
          userImage={
            resume.User?.profileUrl || "/images/resume_profile_default.svg"
          }
          userName={resume.User?.displayName || resume.userName}
        />
        <Divider />
        <TitleSection title={resume.shortDescription} />
        <Divider />
        <RequiredInfoSection resume={resume} />
        <Divider />
        <OptionalInfoSection resume={resume} />
        <Divider />
        <SelfIntroductionSection description={resume.description} />
      </ContentContainer>
      {userId && !isMine && !noButton && authorId != null && (
        <BottomButtonSection
          postUserId={authorId.toString()}
          postId={resume.id}
          source={source}
        />
      )}
      {!userId && !noButton && (
        <StoreFloatingButton title={"어플 다운 후 채팅하기"} />
      )}
    </Container>
  );
}
