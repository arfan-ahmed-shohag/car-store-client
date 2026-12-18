import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { ArrowLeft, ArrowRight, Mail, MailCheck } from "lucide-react";
import { Button } from "../../components/ui/button";
import { useForgotPasswordMutation } from "../../redux/fetchers/auth/authApi";
import { apiErrorMessage } from "../../redux/api/baseApi";
import AuthShell from "./AuthShell";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [error, setError] = useState("");
  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(value)) return setError("Enter the email you use to sign in.");
    setError("");
    try {
      await forgotPassword({ email: value }).unwrap();
      setSentTo(value);
    } catch (err) {
      setError(apiErrorMessage(err, "We couldn't send the reset link. Please try again."));
    }
  };

  return (
    <AuthShell titleId="forgot-title" eyebrow="Forgot password" title="Reset your password" description="Enter your account email and we'll send you a link to choose a new password.">
      {sentTo ? (
        <div className="login-form">
          <div className="reset-notice" role="status">
            <MailCheck aria-hidden="true" />
            <p>If an account exists for <strong>{sentTo}</strong>, a reset link is on its way. It works once and expires in 30 minutes. Check your spam folder if you don't see it.</p>
          </div>
          <Button type="button" variant="outline" className="login-form__submit" onClick={() => setSentTo("")}>Use a different email</Button>
          <p className="login-form__signup"><Link to="/login"><ArrowLeft aria-hidden="true" style={{ display: "inline", width: 14 }} /> Back to sign in</Link></p>
        </div>
      ) : (
        <form className="login-form" onSubmit={submit} aria-busy={isLoading} noValidate>
          <div className="login-form__field">
            <label htmlFor="reset-email">Your email</label>
            <div className="login-form__input-wrap">
              <Mail aria-hidden="true" />
              <input type="email" id="reset-email" className="login-form__input" placeholder="name@company.com" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} required />
            </div>
          </div>
          {error && <p className="reset-error" role="alert">{error}</p>}
          <Button type="submit" className="login-form__submit" disabled={isLoading}>{isLoading ? "Sending…" : <>Send reset link <ArrowRight aria-hidden="true" /></>}</Button>
          <p className="login-form__signup">Remembered it? <Link to="/login">Back to sign in</Link></p>
        </form>
      )}
    </AuthShell>
  );
}
