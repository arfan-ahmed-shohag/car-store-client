/** Default text for search results and link previews (also written in index.html). */
export const DEFAULT_DESCRIPTION =
  "Shop new and used cars from trusted brands at AutoSphere. Compare models, check full specs, and pay securely online in USD or BDT.";

interface PageMeta {
  title: string;
  description?: string;
  image?: string;
}

const tag = (attribute: "name" | "property", key: string) => {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  return element;
};

const clip = (text: string, max = 160) => {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}\u2026` : clean;
};

/**
 * Sets the tab title plus the description and link-preview tags (Open Graph / Twitter) for a page.
 * Returns a function that puts the previous values back, for use as an effect cleanup.
 */
export function setPageMeta({ title, description, image: imagePath }: PageMeta): () => void {
  // Link previews need a full URL, so site-relative images get the current origin.
  const image = imagePath?.startsWith("/") ? `${window.location.origin}${imagePath}` : imagePath;
  const entries: [HTMLMetaElement, string | undefined][] = [
    [tag("name", "description"), description && clip(description)],
    [tag("property", "og:title"), title],
    [tag("property", "og:description"), description && clip(description)],
    [tag("property", "og:image"), image],
    [tag("name", "twitter:title"), title],
    [tag("name", "twitter:description"), description && clip(description)],
    [tag("name", "twitter:image"), image],
  ];
  const previousTitle = document.title;
  const previous = entries.map(([element]) => element.getAttribute("content"));

  document.title = title;
  for (const [element, value] of entries) if (value) element.setAttribute("content", value);

  return () => {
    document.title = previousTitle;
    entries.forEach(([element], index) => {
      const value = previous[index];
      if (value === null) element.removeAttribute("content");
      else element.setAttribute("content", value);
    });
  };
}
