import type { ReactNode } from "react";
import { CarFront } from "lucide-react";
import "../login/Login.css";
import "./PasswordReset.css";

/** The login page's two-column layout, shared by the password reset screens. */
export default function AuthShell({ eyebrow, title, description, titleId, children }: { eyebrow: string; title: string; description: string; titleId: string; children: ReactNode }) {
  return (
    <section className="login-page" aria-labelledby={titleId}>
      <div className="login-page__container">
        <div className="login-page__layout">
          <aside className="login-story" aria-hidden="true">
            <img className="login-story__image" src="/images/hero/drive-your-dream.jpg" alt="" />
            <div className="login-story__shade" />
            <div className="login-story__copy">
              <p className="login-story__eyebrow">AutoSphere account</p>
              <h2>Back on the road<br /><span>in a minute.</span></h2>
              <p className="login-story__description">Reset your password securely and pick up right where you left off.</p>
            </div>
            <div className="login-story__footer"><CarFront /><p>Your account stays protected.</p></div>
          </aside>
          <div className="login-panel">
            <div className="login-panel__content">
              <div className="login-panel__heading">
                <p className="login-panel__eyebrow">{eyebrow}</p>
                <h1 id={titleId}>{title}</h1>
                <p>{description}</p>
              </div>
              {children}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
