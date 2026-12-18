export interface NewsletterContent {
  title: string;
  description: string;
  backgroundImage: string;
  buttonLabel: string;
}

// Fallback copy used until the API's "newsletter" site setting loads (admins can edit it).
export const demoNewsletter: NewsletterContent = {
  title: "Subscribe to Our Newsletter!",
  description: "Be the first to hear about new arrivals, exclusive car offers and the latest updates.\nJoin our mailing list today!",
  backgroundImage: "/images/promotions/bmw-city.webp",
  buttonLabel: "Subscribe now!",
};
