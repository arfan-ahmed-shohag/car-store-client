import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { Check, Eye, EyeOff, ShieldCheck, UserPlus } from "lucide-react";
import AccountProfile from "../../components/AccountProfile";
import { PageHeading } from "../../components/DashboardUi";
import { useCreateAdminMutation } from "../../../../redux/fetchers/admin/adminApi";
import { apiErrorMessage } from "../../../../redux/api/baseApi";

const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

export function AdminProfile() {
  return <AccountProfile eyebrow="Your workspace, your details" description="Keep your admin account details and password up to date." />;
}

export function AdminCreateAccount() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState("");
  const [createAdmin, { isLoading }] = useCreateAdminMutation();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const value = (key: string) => String(data.get(key) ?? "").trim();
    const password = String(data.get("password") ?? "");
    setCreated("");
    if (!PASSWORD_RULE.test(password)) return setError("Use at least 8 characters with at least one letter and one number.");
    if (password !== data.get("confirmPassword")) return setError("Password and confirm password must match.");
    setError("");
    try {
      const admin = await createAdmin({
        firstName: value("firstName"),
        lastName: value("lastName"),
        email: value("email"),
        ...(value("phoneNumber") ? { phoneNumber: value("phoneNumber") } : {}),
        password,
      }).unwrap();
      setCreated(`${admin.fullName} can now sign in as an admin with ${admin.email}.`);
      form.reset();
    } catch (err) {
      setError(apiErrorMessage(err, "We couldn't create this admin."));
    }
  };

  const passwordFields = [
    { name: "password", label: "Password", visible: showPassword, toggle: () => setShowPassword((current) => !current) },
    { name: "confirmPassword", label: "Confirm password", visible: showConfirm, toggle: () => setShowConfirm((current) => !current) },
  ];

  return (
    <div className="admin-workspace">
      <PageHeading eyebrow="A little help running your store" title="Create an admin" description="Give a trusted team member access to manage the store." />
      <div className="admin-account-layout admin-account-layout--form">
        <form className="admin-panel admin-form-panel" onSubmit={submit}>
          <div className="admin-panel__heading"><div><h3>Admin details</h3><p>The information for their new account.</p></div><span className="admin-settings-icon"><UserPlus aria-hidden="true" /></span></div>
          <div className="admin-form-panel__body admin-form">
            <div className="admin-field-grid">
              <label className="admin-field"><span>First name *</span><input name="firstName" placeholder="First name" autoComplete="off" minLength={2} maxLength={50} required /></label>
              <label className="admin-field"><span>Last name *</span><input name="lastName" placeholder="Last name" autoComplete="off" maxLength={50} required /></label>
            </div>
            <label className="admin-field"><span>Email address *</span><input type="email" name="email" placeholder="name@company.com" autoComplete="off" maxLength={254} required /></label>
            <label className="admin-field"><span>Phone number</span><input type="tel" name="phoneNumber" placeholder="e.g. 01712345678" maxLength={20} /></label>
            <div className="admin-field-grid">
              {passwordFields.map((field) => (
                <label className="admin-field" key={field.name}>
                  <span>{field.label} *</span>
                  <span className="admin-password">
                    <input name={field.name} type={field.visible ? "text" : "password"} autoComplete="new-password" minLength={8} maxLength={128} placeholder="At least 8 characters" required />
                    <button type="button" aria-label={`${field.visible ? "Hide" : "Show"} ${field.label.toLowerCase()}`} onClick={field.toggle}>{field.visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}</button>
                  </span>
                </label>
              ))}
            </div>
            {error && <p className="admin-form-error" role="alert">{error}</p>}
            {created && <p className="admin-inline-notice" role="status"><Check aria-hidden="true" />{created}</p>}
            <div className="admin-account-save">
              <Link className="admin-button admin-button--secondary" to="/admin/get-all-user">Cancel</Link>
              <button type="submit" className="admin-button admin-button--primary" disabled={isLoading}><UserPlus aria-hidden="true" />{isLoading ? "Creating…" : "Create admin"}</button>
            </div>
          </div>
        </form>
        <aside className="admin-panel admin-access-note">
          <span className="admin-settings-icon"><ShieldCheck aria-hidden="true" /></span>
          <h3>Admin access</h3>
          <p>Admins have full access to your store. Keep your team small and add only people you trust.</p>
          <ul>
            <li>Manage products, colours, stock and catalog options</li>
            <li>See customer details and orders, and issue refunds</li>
            <li>Block accounts and add other admins</li>
          </ul>
          <p className="admin-form-note">Share the password privately and ask them to change it from their profile after the first sign-in.</p>
        </aside>
      </div>
    </div>
  );
}
