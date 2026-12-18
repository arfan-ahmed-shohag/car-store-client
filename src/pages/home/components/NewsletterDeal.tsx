import { useState, type FormEvent } from "react";
import DailyDealCard, { type DailyDeal } from "./DailyDealCard";
import { demoNewsletter, type NewsletterContent } from "../data/newsletterDeal";
import { useSubscribeNewsletterMutation } from "../../../redux/fetchers/products/productApi";
import { apiErrorMessage } from "../../../redux/api/baseApi";
import "./NewsletterDeal.css";

interface NewsletterDealProps {
  newsletter?: NewsletterContent | null;
  deal?: DailyDeal | null;
}

export default function NewsletterDeal({ newsletter, deal }: NewsletterDealProps) {
  const content = newsletter ?? demoNewsletter;
  const [subscriptionMessage, setSubscriptionMessage] = useState("");
  const [subscribe, { isLoading }] = useSubscribeNewsletterMutation();

  const handleSubscribe = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const email = String(new FormData(form).get("email") ?? "").trim();
    try {
      await subscribe({ email }).unwrap();
      setSubscriptionMessage("Thanks for subscribing! Watch your inbox for our latest offers.");
      form.reset();
    } catch (error) {
      setSubscriptionMessage(apiErrorMessage(error, "We couldn't subscribe you right now. Please try again."));
    }
  };

  return (
    <section className="home-section newsletter-deal" aria-labelledby="newsletter-title">
      <div className="newsletter-deal__panel">
        <div className="newsletter-deal__background" aria-hidden="true">
          <img src={content.backgroundImage} alt="" loading="lazy" decoding="async" />
        </div>
        <div className="home-container">
          <div className="newsletter-deal__intro">
            <h2 id="newsletter-title">{content.title}</h2>
            <p className="newsletter-deal__description">{content.description}</p>
            <form className="newsletter-deal__form" onSubmit={handleSubscribe} aria-busy={isLoading}>
              <label htmlFor="newsletter-email" className="sr-only">Your email address</label>
              <input id="newsletter-email" type="email" name="email" autoComplete="email" placeholder="Your email address" maxLength={254} required />
              <button type="submit" disabled={isLoading}>{content.buttonLabel}</button>
              <p className="newsletter-deal__status" role="status">{subscriptionMessage}</p>
            </form>
          </div>
          {deal && <DailyDealCard deal={deal} />}
        </div>
      </div>
    </section>
  );
}
