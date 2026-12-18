import { useState } from "react";
import { SummaryNoteSkeleton, SummaryValueSkeleton, TableSkeleton } from "../../components/DashboardSkeletons";
import { Link } from "react-router";
import { useSelector } from "react-redux";
import { ArrowUpRight, Ban, CalendarClock, Mail, MapPin, Phone, ShieldCheck, ShieldPlus, Trash2, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { AdminSelect } from "../../components/AdminControls";
import { Avatar, Badge, EmptyState, Modal, PageHeading, SearchField } from "../../components/DashboardUi";
import DashboardPagination from "../../components/DashboardPagination";
import { formatDate } from "../../components/dashboardFormat";
import { useDebouncedValue } from "../../components/useDebouncedValue";
import { useDeleteUserMutation, useGetAdminUserSummaryQuery, useGetCustomerLocationsQuery, useGetAdminUsersQuery, useSetUserStatusMutation } from "../../../../redux/fetchers/admin/adminApi";
import { apiErrorMessage } from "../../../../redux/api/baseApi";
import { user as selectUser } from "../../../../redux/fetchers/auth/authSlice";
import { formatPrice, selectCurrency } from "../../../../redux/fetchers/currency/currencySlice";
import { formatAddress } from "../../../../components/address/addressFormat";
import type { AdminCustomer } from "../../../../types/api";

const PAGE_SIZE = 10;
type RoleFilter = "USER" | "ADMIN" | "";
type StatusFilter = "ACTIVE" | "BLOCKED" | "";
type SortOrder = "newest" | "oldest" | "name";
type MarketingFilter = "true" | "false" | "";

export default function AdminCustomers() {
  const currency = useSelector(selectCurrency);
  const me = useSelector(selectUser);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<RoleFilter>("USER");
  const [status, setStatus] = useState<StatusFilter>("");
  const [sort, setSort] = useState<SortOrder>("newest");
  const [country, setCountry] = useState("");
  const [region, setRegion] = useState("");
  const [city, setCity] = useState("");
  const [marketing, setMarketing] = useState<MarketingFilter>("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<AdminCustomer | null>(null);
  const debouncedSearch = useDebouncedValue(search.trim());
  const { data: summary, isError: summaryFailed } = useGetAdminUserSummaryQuery();
  const { data, isLoading, isFetching, isError, refetch } = useGetAdminUsersQuery({
    page, limit: PAGE_SIZE, search: debouncedSearch || undefined, role: role || undefined, status: status || undefined, sort,
    country: country || undefined, region: region || undefined, city: city || undefined, marketing: marketing || undefined,
  });
  // Each list holds only places where customers live, with how many.
  const { data: countries = [] } = useGetCustomerLocationsQuery({});
  const { data: regions = [] } = useGetCustomerLocationsQuery({ country }, { skip: !country });
  const { data: cities = [] } = useGetCustomerLocationsQuery({ country, region }, { skip: !region });
  const locationFiltered = Boolean(country || marketing);
  const chooseCountry = (value: string) => { setCountry(value); setRegion(""); setCity(""); setPage(1); };
  const chooseRegion = (value: string) => { setRegion(value); setCity(""); setPage(1); };
  const clearFilters = () => { chooseCountry(""); setMarketing(""); };
  const [setUserStatus, { isLoading: savingStatus }] = useSetUserStatusMutation();
  const [deleteUser, { isLoading: removing }] = useDeleteUserMutation();
  const people = data?.items ?? [];
  const selected = people.find((person) => person.id === selectedId) ?? null;
  const resetPage = <T,>(setter: (value: T) => void) => (value: T) => { setter(value); setPage(1); };

  const toggleBlocked = async (person: AdminCustomer) => {
    const next = person.status === "blocked" ? "ACTIVE" : "BLOCKED";
    try {
      await setUserStatus({ id: person.id, status: next }).unwrap();
      toast.success(next === "BLOCKED" ? `${person.fullName} is blocked and signed out everywhere.` : `${person.fullName} can sign in again.`);
    } catch (err) {
      toast.error(apiErrorMessage(err, "We couldn't change this account."));
    }
  };

  const remove = async () => {
    if (!deleting) return;
    try {
      await deleteUser(deleting.id).unwrap();
      toast.success(`${deleting.fullName}'s account was deleted.`);
      if (selectedId === deleting.id) setSelectedId(null);
      setDeleting(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, "We couldn't delete this account."));
    }
  };

  const cards = [
    { title: "Total accounts", count: summary?.total, note: `${summary?.admins ?? 0} admins` },
    { title: "Active", count: summary?.active, note: `${summary?.blocked ?? 0} blocked` },
    { title: "Returning customers", count: summary?.returning, note: "More than one paid order" },
  ];

  return (
    <div className="admin-workspace">
      <PageHeading eyebrow="The people behind every journey" title="Customers" description="Get to know your community and keep accounts safe.">
        <Link className="admin-button admin-button--secondary" to="/admin/create-admin"><ShieldPlus aria-hidden="true" />Add admin</Link>
      </PageHeading>
      <div className="admin-summary-cards admin-summary-cards--three">
        {cards.map((item) => <article key={item.title}><p>{item.title}</p><strong>{summary || summaryFailed ? item.count ?? "—" : <SummaryValueSkeleton />}</strong><span>{summary || summaryFailed ? item.note : <SummaryNoteSkeleton />}</span></article>)}
      </div>
      <section className="admin-panel" aria-label="Customer list" aria-busy={isFetching}>
        <div className="admin-tabs" aria-label="Filter by role">
          {([["USER", "Customers"], ["ADMIN", "Admins"], ["", "Everyone"]] as const).map(([value, label]) => (
            <button key={label} type="button" aria-pressed={role === value} onClick={() => resetPage(setRole)(value)}>{label}</button>
          ))}
        </div>
        <div className="admin-table-toolbar">
          <SearchField value={search} onChange={resetPage(setSearch)} placeholder="Search name, email or phone…" />
          <div className="admin-toolbar__actions">
            <label className="admin-select"><span className="sr-only">Account status</span>
              <AdminSelect value={status} onChange={(event) => resetPage(setStatus)(event.target.value as StatusFilter)}>
                <option value="">All statuses</option><option value="ACTIVE">Active</option><option value="BLOCKED">Blocked</option>
              </AdminSelect>
            </label>
            <label className="admin-select"><span className="sr-only">Email marketing</span>
              <AdminSelect value={marketing} onChange={(event) => resetPage(setMarketing)(event.target.value as MarketingFilter)}>
                <option value="">Any marketing consent</option><option value="true">Subscribed to offers</option><option value="false">Not subscribed</option>
              </AdminSelect>
            </label>
            <label className="admin-select"><span className="sr-only">Sort</span>
              <AdminSelect value={sort} onChange={(event) => resetPage(setSort)(event.target.value as SortOrder)}>
                <option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="name">Name A–Z</option>
              </AdminSelect>
            </label>
          </div>
        </div>
        <div className="admin-table-toolbar admin-location-filters" aria-label="Filter by location">
          <MapPin aria-hidden="true" />
          <label className="admin-select"><span className="sr-only">Country</span>
            <AdminSelect value={country} onChange={(event) => chooseCountry(event.target.value)}>
              <option value="">All countries</option>
              {countries.map((item) => <option key={item.code} value={item.code}>{item.name} ({item.customers})</option>)}
            </AdminSelect>
          </label>
          <label className="admin-select"><span className="sr-only">{country === "BD" ? "Division" : "State or province"}</span>
            <AdminSelect value={region} onChange={(event) => chooseRegion(event.target.value)} disabled={!country}>
              <option value="">{country === "BD" ? "All divisions" : "All states / provinces"}</option>
              {regions.map((item) => <option key={item.code} value={item.code}>{item.name} ({item.customers})</option>)}
            </AdminSelect>
          </label>
          <label className="admin-select"><span className="sr-only">{country === "BD" ? "District" : "City"}</span>
            <AdminSelect value={city} onChange={(event) => resetPage(setCity)(event.target.value)} disabled={!region}>
              <option value="">{country === "BD" ? "All districts" : "All cities"}</option>
              {cities.map((item) => <option key={item.code} value={item.code}>{item.name} ({item.customers})</option>)}
            </AdminSelect>
          </label>
          {locationFiltered && <button type="button" className="admin-text-link" onClick={clearFilters}>Clear filters</button>}
          <span className="admin-cell-note">Based on each customer's default address.</span>
        </div>
        {isLoading ? <TableSkeleton lead="avatar" label="Loading customers…" columns={["Name", "Location", "Orders", "Total spent", "Status", "Joined", { label: "View", srOnly: true }]} /> : isError ? (
          <EmptyState title="We couldn't load accounts" description="Please try again."><button type="button" className="admin-button admin-button--secondary" onClick={() => refetch()}>Try again</button></EmptyState>
        ) : people.length ? (
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead><tr><th>Name</th><th>Location</th><th>Orders</th><th>Total spent</th><th>Status</th><th>Joined</th><th><span className="sr-only">View</span></th></tr></thead>
              <tbody>
                {people.map((person) => (
                  <tr key={person.id}>
                    <td>
                      <div className="admin-person">
                        <Avatar name={person.fullName} imageUrl={person.avatarUrl} seed={person.id} />
                        <div><strong>{person.fullName}</strong>{person.role === "admin" && <span className="admin-cell-note"><ShieldCheck aria-hidden="true" style={{ width: 11, height: 11, display: "inline" }} /> Admin</span>}<span className="admin-cell-note">{person.email}</span></div>
                      </div>
                    </td>
                    <td>{person.defaultAddress ? <>{[person.defaultAddress.areaName, person.defaultAddress.cityName].filter(Boolean).join(", ")}<span className="admin-cell-note">{[person.defaultAddress.regionName, person.defaultAddress.countryCode].filter(Boolean).join(", ")}</span></> : "—"}</td>
                    <td>{person.orderCount}</td>
                    <td className="admin-table__amount">{formatPrice(person.totalSpent, currency)}</td>
                    <td><Badge tone={person.status === "blocked" ? "cancelled" : "active"}>{person.status === "blocked" ? "Blocked" : "Active"}</Badge></td>
                    <td>{formatDate(person.createdAt)}</td>
                    <td><button type="button" className="admin-icon-button" aria-label={`View ${person.fullName}`} onClick={() => setSelectedId(person.id)}><ArrowUpRight aria-hidden="true" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState />}
        <div className="admin-table-pagination"><DashboardPagination current={page} pageSize={PAGE_SIZE} total={data?.meta.total ?? 0} onChange={setPage} /></div>
      </section>

      <Modal open={selected !== null} onOpenChange={(open) => { if (!open) setSelectedId(null); }} title={selected?.role === "admin" ? "Admin profile" : "Customer profile"} description="Account details and activity.">
        {selected && (
          <div className="admin-modal__body">
            <div className="admin-customer-profile">
              <Avatar name={selected.fullName} imageUrl={selected.avatarUrl} seed={selected.id} />
              <h3>{selected.fullName}</h3>
              <Badge tone={selected.status === "blocked" ? "cancelled" : "active"}>{selected.status === "blocked" ? "Blocked" : "Active"}</Badge>
            </div>
            <dl className="admin-detail-list">
              <div><dt><Mail aria-hidden="true" />Email</dt><dd>{selected.email}</dd></div>
              <div><dt><Phone aria-hidden="true" />Phone</dt><dd>{selected.phoneNumber || "—"}</dd></div>
              <div><dt><MapPin aria-hidden="true" />Address</dt><dd>{selected.defaultAddress ? formatAddress(selected.defaultAddress) : "No saved address"}</dd></div>
              <div><dt>Email offers</dt><dd>{selected.marketingOptIn ? "Subscribed" : "Not subscribed"}</dd></div>
              <div><dt>Currency</dt><dd>{selected.preferredCurrency ?? "No preference"}</dd></div>
              <div><dt>Orders</dt><dd>{selected.orderCount}</dd></div>
              <div><dt>Total spent</dt><dd>{formatPrice(selected.totalSpent, "USD")} · {formatPrice(selected.totalSpent, "BDT")}</dd></div>
              <div><dt>Member since</dt><dd>{formatDate(selected.createdAt)}</dd></div>
              <div><dt><CalendarClock aria-hidden="true" />Last sign-in</dt><dd>{selected.lastLoginAt ? new Date(selected.lastLoginAt).toLocaleString() : "Never"}</dd></div>
            </dl>
            {selected.id === me?.id ? <p className="admin-form-note">This is your account. Manage it from your profile.</p> : (
              <div className="admin-modal__actions">
                <button type="button" className="admin-button admin-button--secondary" onClick={() => setDeleting(selected)}><Trash2 aria-hidden="true" />Delete account</button>
                <button type="button" className="admin-button admin-button--primary" disabled={savingStatus} onClick={() => toggleBlocked(selected)}>
                  {selected.status === "blocked" ? <><UserCheck aria-hidden="true" />Unblock</> : <><Ban aria-hidden="true" />Block account</>}
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal open={deleting !== null} onOpenChange={(open) => { if (!open) setDeleting(null); }} title={`Delete ${deleting?.fullName ?? "account"}?`} description="They are signed out and can no longer sign in. Their orders and reviews stay in your records.">
        <div className="admin-modal__body"><div className="admin-modal__actions">
          <button type="button" className="admin-button admin-button--secondary" onClick={() => setDeleting(null)}>Keep account</button>
          <button type="button" className="admin-button admin-button--primary" onClick={remove} disabled={removing}>{removing ? "Deleting…" : "Delete account"}</button>
        </div></div>
      </Modal>
    </div>
  );
}
