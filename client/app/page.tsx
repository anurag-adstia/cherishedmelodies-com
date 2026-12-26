import LanderPage from "./components/LanderPage";
import GiftGuide from "./gift-guide/page";
import { DEFAULT_FUNNEL } from "./lib/funnels";

const KNOWN_VLSID = process.env.NEXT_PUBLIC_KNOWN_VLSID?.trim();

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ vlsid?: string | string[] }>;
}) {
  const query = await searchParams;
  const rawVlsid = Array.isArray(query.vlsid) ? query.vlsid[0] : query.vlsid;
  const urlVlsid = rawVlsid?.trim();
  const isValidVlsid =
    Boolean(urlVlsid) &&
    Boolean(KNOWN_VLSID) &&
    urlVlsid === KNOWN_VLSID;

  if (isValidVlsid) {
    return <LanderPage funnel={DEFAULT_FUNNEL} />;
  }

  return <GiftGuide />;
}
