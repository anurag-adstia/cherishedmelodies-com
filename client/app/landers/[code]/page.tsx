import { notFound } from "next/navigation";
import LanderPage from "../../components/LanderPage";
import { funnelByCode, funnelParams } from "../../lib/funnels";

export const dynamicParams = false;
export const generateStaticParams = funnelParams;

export default async function Lander({ params }: { params: Promise<{ code: string }> }) {
  const funnel = funnelByCode((await params).code);
  if (!funnel) notFound();
  return <LanderPage funnel={funnel} />;
}
