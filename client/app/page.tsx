import LanderPage from "./components/LanderPage";
import { DEFAULT_FUNNEL } from "./lib/funnels";

export default function Home() {
  return <LanderPage funnel={DEFAULT_FUNNEL} />;
}
