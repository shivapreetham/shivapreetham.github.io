import type { Metadata } from "next";
import Vault from "./Vault";

export const metadata: Metadata = {
  title: "Private",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default function PersonalShivaPage() {
  return <Vault />;
}
