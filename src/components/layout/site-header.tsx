import { Logo } from "@/components/common/logo";
import { PageContainer } from "@/components/common/page-container";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-md">
      <PageContainer>
        <div className="flex h-14 items-center">
          <Logo />
        </div>
      </PageContainer>
    </header>
  );
}
