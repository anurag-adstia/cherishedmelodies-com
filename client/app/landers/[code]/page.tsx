import { notFound } from "next/navigation";
import LanderPage from "../../components/LanderPage";
import { DEFAULT_FUNNEL, funnelByCode, landerParams } from "../../lib/funnels";

export const dynamicParams = false;
export const generateStaticParams = landerParams;

export default async function Lander({ params }: { params: Promise<{ code: string }> }) {
  const funnel = funnelByCode((await params).code);
  if (!funnel || funnel.code === DEFAULT_FUNNEL.code) notFound();
  return <LanderPage funnel={funnel} />;
}
