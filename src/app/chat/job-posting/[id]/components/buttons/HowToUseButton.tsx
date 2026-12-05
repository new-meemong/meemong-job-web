import { ChatActionButton } from "./ChatActionButton";
import { useRouter } from "next/navigation";


const HowToUseButton = () => {
  const router = useRouter();
  const handleClick = () => {
    router.push("/chat/job-posting/how-to-use");
  };
  return (
    <ChatActionButton onClick={handleClick}>이용방법</ChatActionButton>
  );
};

export default HowToUseButton;
