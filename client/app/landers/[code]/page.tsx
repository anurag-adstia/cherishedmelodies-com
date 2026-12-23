import { notFound } from "next/navigation";
import GiftGuide from "../../gift-guide/page";
import Website from "./website";
import { DEFAULT_FUNNEL, funnelByCode, landerParams } from "../../lib/funnels";

export const dynamicParams = false;
export const generateStaticParams = landerParams;

const KNOWN_VLSID = process.env.NEXT_PUBLIC_KNOWN_VLSID?.trim();

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ vlsid?: string | string[] }>;
}) {
  const { code } = await params;
  const funnel = funnelByCode(code);

  if (!funnel || funnel.code === DEFAULT_FUNNEL.code) {
    notFound();
  }

  const query = await searchParams;
  const rawVlsid = Array.isArray(query.vlsid) ? query.vlsid[0] : query.vlsid;
  const urlVlsid = rawVlsid?.trim();
  const isValidVlsid =
    Boolean(urlVlsid) &&
    Boolean(KNOWN_VLSID) &&
    urlVlsid === KNOWN_VLSID;

  if (isValidVlsid) {
    return <Website params={params} />;
  }

  return <GiftGuide />;
}
