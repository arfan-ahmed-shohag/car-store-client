import { useSearchParams } from "react-router";
import { ExternalLink } from "lucide-react";
import { PageHeading } from "../../components/DashboardUi";
import { HeroSlidesPanel, PromotionsPanel } from "./BannerPanel";
import DealsPanel from "./DealsPanel";
import SettingsPanel from "./SettingsPanel";

const TABS = [
  { id: "slides", label: "Hero slides", Panel: HeroSlidesPanel },
  { id: "promotions", label: "Promotions", Panel: PromotionsPanel },
  { id: "deals", label: "Deals", Panel: DealsPanel },
  { id: "sections", label: "Newsletter & call to action", Panel: SettingsPanel },
] as const;

export default function StorefrontContent() {
  const [params, setParams] = useSearchParams();
  const active = TABS.find((tab) => tab.id === params.get("tab")) ?? TABS[0];
  const { Panel } = active;

  return (
    <div className="admin-workspace">
      <PageHeading eyebrow="Your shop window" title="Storefront" description="Edit the banners, deals and sections customers see on the home page.">
        <a className="admin-button admin-button--secondary" href="/" target="_blank" rel="noreferrer"><ExternalLink aria-hidden="true" />View home page</a>
      </PageHeading>
      <section className="admin-panel" aria-label="Storefront content">
        <div className="admin-tabs" aria-label="Content type">
          {TABS.map((tab) => <button key={tab.id} type="button" aria-pressed={tab.id === active.id} onClick={() => setParams({ tab: tab.id })}>{tab.label}</button>)}
        </div>
        <Panel />
      </section>
    </div>
  );
}
