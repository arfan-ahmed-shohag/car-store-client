import { useState, type FormEvent } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { FormPanelSkeleton } from "../../components/DashboardSkeletons";
import ImageUploadField from "../../components/ImageUploadField";
import { useGetContentSettingQuery, useSaveContentSettingMutation, type CtaSetting, type NewsletterSetting } from "../../../../redux/fetchers/admin/contentApi";
import { apiErrorMessage } from "../../../../redux/api/baseApi";

const INTERNAL_HREF = /^\/[A-Za-z0-9\-._~/?=&%]*$/;
const EMPTY_NEWSLETTER: NewsletterSetting = { title: "", description: "", backgroundImage: "", buttonLabel: "Subscribe" };
const EMPTY_CTA: CtaSetting = { title: "", description: "", image: "", buttonLabel: "Contact us", href: "/contact" };

function NewsletterForm({ initial }: { initial: NewsletterSetting }) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState("");
  const [save, { isLoading }] = useSaveContentSettingMutation();
  const update = (key: keyof NewsletterSetting, next: string) => setValue((current) => ({ ...current, [key]: next }));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (value.title.trim().length < 2 || !value.buttonLabel.trim()) return setError("Enter a title and a button label.");
    if (!value.backgroundImage) return setError("Upload a background image.");
    setError("");
    try {
      await save({ key: "newsletter", body: value }).unwrap();
      toast.success("Newsletter section saved.");
    } catch (err) {
      setError(apiErrorMessage(err, "We couldn't save the newsletter section."));
    }
  };

  return (
    <form className="admin-panel admin-form-panel" onSubmit={submit}>
      <div className="admin-panel__heading"><div><h3>Newsletter section</h3><p>The sign-up banner near the bottom of the home page.</p></div></div>
      <div className="admin-form-panel__body admin-form">
        <label className="admin-field"><span>Title *</span><input value={value.title} onChange={(event) => update("title", event.target.value)} maxLength={120} required /></label>
        <label className="admin-field"><span>Description</span><textarea rows={3} value={value.description} onChange={(event) => update("description", event.target.value)} maxLength={400} /><small>Line breaks are kept.</small></label>
        <label className="admin-field"><span>Button label *</span><input value={value.buttonLabel} onChange={(event) => update("buttonLabel", event.target.value)} maxLength={40} required /></label>
        <ImageUploadField label="Background image" value={value.backgroundImage} onChange={(url) => update("backgroundImage", url)} required />
        {error && <p className="admin-form-error" role="alert">{error}</p>}
        <div className="admin-account-save"><span /><button type="submit" className="admin-button admin-button--primary" disabled={isLoading}><Save aria-hidden="true" />{isLoading ? "Saving…" : "Save newsletter"}</button></div>
      </div>
    </form>
  );
}

function CtaForm({ initial }: { initial: CtaSetting }) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState("");
  const [save, { isLoading }] = useSaveContentSettingMutation();
  const update = (key: keyof CtaSetting, next: string) => setValue((current) => ({ ...current, [key]: next }));

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (value.title.trim().length < 2 || !value.buttonLabel.trim()) return setError("Enter a title and a button label.");
    if (!INTERNAL_HREF.test(value.href)) return setError("The link must be a storefront path such as /contact.");
    if (!value.image) return setError("Upload an image.");
    setError("");
    try {
      await save({ key: "cta", body: value }).unwrap();
      toast.success("Call to action saved.");
    } catch (err) {
      setError(apiErrorMessage(err, "We couldn't save the call to action."));
    }
  };

  return (
    <form className="admin-panel admin-form-panel" onSubmit={submit}>
      <div className="admin-panel__heading"><div><h3>Call to action</h3><p>The closing invitation at the end of the home page.</p></div></div>
      <div className="admin-form-panel__body admin-form">
        <label className="admin-field"><span>Title *</span><input value={value.title} onChange={(event) => update("title", event.target.value)} maxLength={120} required /></label>
        <label className="admin-field"><span>Description</span><textarea rows={4} value={value.description} onChange={(event) => update("description", event.target.value)} maxLength={600} /></label>
        <div className="admin-field-grid">
          <label className="admin-field"><span>Button label *</span><input value={value.buttonLabel} onChange={(event) => update("buttonLabel", event.target.value)} maxLength={40} required /></label>
          <label className="admin-field"><span>Button link *</span><input value={value.href} onChange={(event) => update("href", event.target.value)} placeholder="/contact" maxLength={300} required /></label>
        </div>
        <ImageUploadField label="Image" value={value.image} onChange={(url) => update("image", url)} required />
        {error && <p className="admin-form-error" role="alert">{error}</p>}
        <div className="admin-account-save"><span /><button type="submit" className="admin-button admin-button--primary" disabled={isLoading}><Save aria-hidden="true" />{isLoading ? "Saving…" : "Save call to action"}</button></div>
      </div>
    </form>
  );
}

export default function SettingsPanel() {
  // A setting that was never saved returns 404; start from an empty form in that case.
  const newsletter = useGetContentSettingQuery("newsletter");
  const cta = useGetContentSettingQuery("cta");
  if (newsletter.isLoading || cta.isLoading) return <div style={{ display: "grid", gap: 24, padding: 24 }}><FormPanelSkeleton fields={4} /><FormPanelSkeleton fields={4} /></div>;
  return (
    <div style={{ display: "grid", gap: 24, padding: 24 }}>
      <NewsletterForm key={newsletter.fulfilledTimeStamp ?? "new"} initial={{ ...EMPTY_NEWSLETTER, ...(newsletter.data as NewsletterSetting | null | undefined) }} />
      <CtaForm key={cta.fulfilledTimeStamp ?? "new"} initial={{ ...EMPTY_CTA, ...(cta.data as CtaSetting | null | undefined) }} />
    </div>
  );
}
