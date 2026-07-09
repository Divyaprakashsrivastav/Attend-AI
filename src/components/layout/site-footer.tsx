import { siteConfig } from "@/config";
import { PageContainer } from "@/components/common/page-container";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-border/40 py-8">
      <PageContainer>
        <p className="text-center text-sm text-muted-foreground">
          &copy; {year} {siteConfig.name}. All rights reserved.
        </p>
      </PageContainer>
    </footer>
  );
}
