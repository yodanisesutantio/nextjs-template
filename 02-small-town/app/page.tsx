import Invitation from "@/core/components/Invitation/Invitation";
import { LanguageProvider } from "@/core/components/Invitation/Language";
export default function Home() {
  return (
    <LanguageProvider>
      <Invitation />
    </LanguageProvider>
  );
}
