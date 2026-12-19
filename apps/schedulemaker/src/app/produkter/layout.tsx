import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { accountsEnabled } from "@/lib/auth";

export default function ProductLayout({ children }: { children: React.ReactNode }) {
  return <>
    <SiteHeader current="products" />
    <main className="app shop">{children}</main>
    <SiteFooter accounts={accountsEnabled} />
  </>;
}
