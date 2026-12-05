import { Suspense } from "react";
import { AffiliatePopup } from "@/components/affiliate-popup";
import { Analytics } from "@/components/analytics";
import { HeaderAuthButton, HeaderAuthFallback, MobileAuthButton, MobileAuthFallback } from "@/components/header-auth";
import { Motion } from "@/components/motion";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

// Layout halaman publik. Dashboard admin punya layout sendiri di /admin.
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <a className="skip" href="#main">Langsung ke konten</a>
      <SiteHeader
        authSlot={<Suspense fallback={<HeaderAuthFallback />}><HeaderAuthButton /></Suspense>}
        mobileAuthSlot={<Suspense fallback={<MobileAuthFallback />}><MobileAuthButton /></Suspense>}
      />
      <main id="main">{children}</main>
      <SiteFooter />
      <Suspense fallback={null}><Motion /></Suspense>
      <Suspense fallback={null}><Analytics /></Suspense>
      <Suspense fallback={null}><AffiliatePopup /></Suspense>
    </>
  );
}
