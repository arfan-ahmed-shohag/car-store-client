import { Link } from "react-router";
import { Plus } from "lucide-react";
import { Sk } from "../../../../components/skeleton/Sk";
import { PageHeading } from "../../components/DashboardUi";
import { TableSkeleton } from "../../components/DashboardSkeletons";

function PanelHeading({ title, text }: { title: string; text: string }) {
  return <div className="admin-panel__heading"><div><h3>{title}</h3><p>{text}</p></div></div>;
}

function ListRows({ rows, media = "circle" }: { rows: number; media?: "circle" | "image" }) {
  return (
    <div style={{ display: "grid", gap: 18, padding: "4px 24px 24px" }} aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Sk w={media === "circle" ? 34 : 56} h={media === "circle" ? 34 : 42} className={media === "circle" ? "sk-circle" : undefined} />
          <div style={{ flex: 1, display: "grid", gap: 7 }}><Sk w={`${70 - index * 8}%`} h={13} /><Sk w="40%" h={11} /></div>
        </div>
      ))}
    </div>
  );
}

/** The admin overview while GET /admin/dashboard loads: same headings, placeholder figures. */
export default function OverviewSkeleton() {
  return (
    <div className="admin-workspace admin-overview" aria-busy="true">
      <p className="sr-only" role="status">Loading your store overview…</p>
      <PageHeading eyebrow="Your store at a glance" title="Let's make it a great day." description="A clear view of your sales, customers and collection.">
        <Link className="admin-button admin-button--primary" to="/admin/create-product"><Plus aria-hidden="true" />Add product</Link>
      </PageHeading>
      <div className="admin-overview__toolbar" aria-hidden="true">
        <Sk w={260} h={16} />
        <div className="admin-toolbar__actions"><Sk w={150} h={40} /><Sk w={130} h={40} /></div>
      </div>

      <div className="admin-metrics" aria-hidden="true">
        {Array.from({ length: 4 }, (_, index) => (
          <article className="admin-metric" key={index}>
            <div className="admin-metric__top"><Sk w="45%" h={13} /><Sk w={36} h={36} /></div>
            <div className="admin-metric__value"><Sk w="60%" h={32} style={{ margin: "6px 0" }} /></div>
            <Sk w="75%" h={12} />
          </article>
        ))}
      </div>

      <div className="admin-overview__charts" aria-hidden="true">
        <section className="admin-panel admin-revenue">
          <PanelHeading title="Sales overview" text="Paid orders by day." />
          <div className="admin-chart" style={{ display: "flex", alignItems: "flex-end", gap: "2%", height: 260, paddingBottom: 24 }}>
            {[38, 52, 44, 66, 58, 72, 61, 80, 70, 88, 76, 92].map((height, index) => <Sk key={index} w="6.5%" h={`${height}%`} />)}
          </div>
        </section>
        <section className="admin-panel admin-inventory">
          <PanelHeading title="Your collection" text="Vehicles in stock by body type." />
          <Sk w={168} h={168} className="sk-circle sk-center" style={{ margin: "2px auto 24px" }} />
          <ListRows rows={3} />
        </section>
      </div>

      <section className="admin-panel">
        <PanelHeading title="Recent orders" text="The latest activity from your customers." />
        <TableSkeleton rows={5} label="Loading recent orders…" columns={["Order", "Customer", "Payment", "Status", { label: "Total", right: true }]} />
      </section>

      <div className="admin-overview__lower" aria-hidden="true">
        <section className="admin-panel"><PanelHeading title="Bestsellers" text="The vehicles your customers buy most." /><ListRows rows={4} media="image" /></section>
        <section className="admin-panel"><PanelHeading title="Recent activity" text="Updates from around your store." /><ListRows rows={4} /></section>
      </div>
    </div>
  );
}
