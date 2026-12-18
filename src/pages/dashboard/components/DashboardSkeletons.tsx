import { Sk } from "../../../components/skeleton/Sk";

type Column = string | { label: string; right?: boolean; srOnly?: boolean };
type Lead = "media" | "avatar" | "text";

const WIDTHS = [72, 54, 64, 48, 80, 58];

/**
 * A table while its rows load. The header is the real one, so only the rows shimmer and
 * the columns keep the widths they will have once the data arrives.
 */
export function TableSkeleton({ columns, rows = 6, lead = "text", label = "Loading…" }: { columns: Column[]; rows?: number; lead?: Lead; label?: string }) {
  const cols = columns.map((column) => (typeof column === "string" ? { label: column } : column));
  return (
    <div className="admin-table-scroll" aria-busy="true">
      <p className="sr-only" role="status">{label}</p>
      <table className="admin-table" aria-hidden="true">
        <thead><tr>{cols.map((column, index) => <th key={index} className={column.right ? "admin-table__right" : undefined}>{column.srOnly ? <span className="sr-only">{column.label}</span> : column.label}</th>)}</tr></thead>
        <tbody>
          {Array.from({ length: rows }, (_, row) => (
            <tr key={row}>
              {cols.map((column, index) => (
                <td key={index}>
                  {index === 0 && lead !== "text" ? (
                    <div className="admin-product-cell">
                      <Sk w={lead === "avatar" ? 36 : 56} h={lead === "avatar" ? 36 : 42} className={lead === "avatar" ? "sk-circle" : undefined} />
                      <div style={{ display: "grid", gap: 6, flex: 1 }}><Sk w={`${WIDTHS[row % 6]}%`} h={13} /><Sk w="46%" h={11} /></div>
                    </div>
                  ) : index === 0 ? (
                    <div style={{ display: "grid", gap: 6 }}><Sk w={`${WIDTHS[row % 6]}%`} h={13} style={{ minWidth: 70 }} /><Sk w="40%" h={11} style={{ minWidth: 44 }} /></div>
                  ) : column.srOnly || index === cols.length - 1 && column.right && column.label === "Actions" ? (
                    <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}><Sk w={32} h={32} /><Sk w={32} h={32} /></div>
                  ) : (
                    <Sk w={`${WIDTHS[(row + index) % 6]}%`} h={13} style={{ minWidth: 40, marginLeft: column.right ? "auto" : undefined }} />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The big number in a summary card while it loads. */
export function SummaryValueSkeleton() {
  return <Sk w={64} h={30} style={{ margin: "4px 0" }} />;
}

/** The small note under a summary card's number while it loads. */
export function SummaryNoteSkeleton() {
  return <Sk w="62%" h={11} style={{ margin: "3px 0" }} />;
}

/** Summary cards whose labels are not known until the data loads. */
export function SummaryCardsSkeleton({ count = 4, className = "admin-summary-cards" }: { count?: number; className?: string }) {
  return (
    <div className={className} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <article key={index}><Sk w="50%" h={12} /><strong><SummaryValueSkeleton /></strong><Sk w="70%" h={11} /></article>
      ))}
    </div>
  );
}

/** A panel of labelled fields (forms and settings) while their values load. */
export function FormPanelSkeleton({ fields = 4, title = true }: { fields?: number; title?: boolean }) {
  return (
    <section className="admin-panel admin-form-panel" aria-busy="true">
      <p className="sr-only" role="status">Loading…</p>
      {title && <div className="admin-panel__heading" aria-hidden="true"><div style={{ display: "grid", gap: 8 }}><Sk w={160} h={16} /><Sk w={260} h={12} /></div></div>}
      <div className="admin-form-panel__body" aria-hidden="true">
        {Array.from({ length: fields }, (_, index) => (
          <div className="admin-field" key={index}><Sk w={`${20 + ((index * 13) % 20)}%`} h={12} /><Sk h={42} /></div>
        ))}
      </div>
    </section>
  );
}

/** The product editor while its options or product load: main form panels and the side column. */
export function EditorSkeleton({ title }: { title: string }) {
  return (
    <div className="admin-workspace" aria-busy="true">
      <p className="sr-only" role="status">{title}</p>
      <div className="admin-page-heading" aria-hidden="true" style={{ display: "grid", gap: 10, marginBottom: 24 }}><Sk w={160} h={12} /><Sk w={300} h={32} /><Sk w={420} h={14} /></div>
      <div className="admin-form admin-product-form" aria-hidden="true">
        <div className="admin-product-form__main">
          <FormPanelSkeleton fields={5} />
          <FormPanelSkeleton fields={3} />
        </div>
        <div className="admin-product-form__side">
          <FormPanelSkeleton fields={3} />
          <FormPanelSkeleton fields={5} />
        </div>
      </div>
    </div>
  );
}

/** A dashboard page while its code loads (lazy routes): heading, summary cards and a list panel. */
export function PageSkeleton() {
  return (
    <div className="admin-workspace" aria-busy="true">
      <p className="sr-only" role="status">Loading…</p>
      <div aria-hidden="true" style={{ display: "grid", gap: 10, marginBottom: 24 }}><Sk w={140} h={12} /><Sk w={240} h={32} /><Sk w={380} h={14} /></div>
      <SummaryCardsSkeleton />
      <section className="admin-panel" aria-hidden="true">
        <div style={{ display: "grid", gap: 18, padding: 24 }}>
          {Array.from({ length: 6 }, (_, index) => <Sk key={index} w={`${92 - (index % 3) * 9}%`} h={14} />)}
        </div>
      </section>
    </div>
  );
}
