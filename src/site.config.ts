import siteContent from "./content/site.json";

/**
 * Layer 2 — site configuration.
 *
 * Operational deployment and lead settings for a customer site. Authored page
 * content and protected SEO fields live under src/content/. Every `TODO_`
 * sentinel is enforced by `npm run check-config` and the prebuild hook.
 *
 * Tracking IDs (GA4, PostHog, etc.) do NOT live here — they are env
 * vars minted later by the provisioning bot. See .env.example.
 */

export interface SiteAddress {
  street: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
}

export interface SiteContact {
  phone: string;
  email: string;
  address: SiteAddress;
}

export interface SchemaContactPoint {
  telephone: string;
  email: string;
  contactType: string;
  areaServed: string;
  availableLanguage: string;
}

export interface SocialLink {
  label: string;
  url: string;
}

export type SchemaType = "LocalBusiness" | "Organization";

export interface BudgetQualifier {
  /** Price-anchoring statement, e.g. "Our kitchen remodels start at $25,000." */
  priceAnchor: string;
  /** The yes/no question shown after the anchor, e.g. "Is this within your budget?" */
  question: string;
}

export interface SiteConfig {
  /** Public-facing brand name, e.g. "Acme Plumbing". */
  businessName: string;
  /** Registered legal entity name, e.g. "Acme Plumbing LLC". */
  legalName: string;
  /** Bare production domain, no protocol or trailing slash, e.g. "example.com". */
  domain: string;
  /** One-to-two sentence description used for SEO meta + llms.txt. */
  description: string;
  contact: SiteContact;
  /** Verified company founding date emitted in Organization schema. */
  foundingDate: string;
  /** Verified sales contact details emitted in Organization schema. */
  contactPoint: SchemaContactPoint;
  /** LocalBusiness for physical/service-area businesses; Organization otherwise. */
  schemaType: SchemaType;
  /** Cities/regions served, e.g. ["Austin, TX", "Round Rock, TX"]. */
  serviceAreas: string[];
  socialLinks: SocialLink[];
  /** Path under /public, e.g. "/logo.png". */
  logoPath: string;
  /** Approved testimonial video assets, in playback order. */
  // homePoster: the homepage card has no caption explaining a non-Curt frame,
  // so it may show a different frame than /testimonials (which says who is shown).
  testimonialVideos: readonly { src: string; poster: string; homePoster?: string }[];
  /** Path under /public, 1200x630, e.g. "/og-image.png". */
  ogImagePath: string;
  /** Customer UUID from MEGA Admin. */
  megaCustomerId: string;
  /** Site UUID from MEGA Admin Conversions tab. */
  megaSiteId: string;
  /** MegaTag site key (sk_…) from MEGA Admin Conversions tab — required for the optimizer to function. */
  megaSiteKey: string;
  /**
   * Lead source identifier sent with every submission. The `website-` prefix
   * distinguishes website leads from ad/LP leads in Keystone.
   */
  sourceProvider: string;
  /** Primary rendered form identities, shared by Home and /contact. */
  formKeys: readonly string[];
  /**
   * Whether the lead form offers file attachments.
   *
   * Off unless a site deliberately turns it on. Attachments depend on MEGA's
   * scanned upload storage, and a visitor who attaches a document expects it to
   * reach someone — better to not offer the field than to offer one that
   * silently drops files.
   */
  uploadsEnabled?: boolean;
  /**
   * Budget qualifying question rendered as yes/no toggles in the lead form.
   * Set to null to hide the budget toggles for sites where it doesn't fit.
   */
  budgetQualifier: BudgetQualifier | null;
  /** Where the lead form redirects after a successful submit. */
  thankYouPath: string;
  /** BCP 47 locale, drives <html lang> and OG locale. */
  locale: string;
  /**
   * Cookie-consent behavior.
   * - "us-default": analytics load immediately; the banner is informational
   *   ("Got it" / "Decline") and Decline is an opt-out. The norm for US
   *   clients (CCPA is opt-out-based) — no data loss from banner-ignorers.
   * - "strict": nothing loads until the visitor clicks Accept (GDPR-style
   *   opt-in). Use for customers with meaningful EU traffic.
   */
  consentMode: "us-default" | "strict";
}

export const siteConfig: SiteConfig = {
  businessName: siteContent.identity.displayName,
  legalName: siteContent.identity.legalName,
  domain: "bdcpromotions.com",
  description: siteContent.identity.description,
  contact: {
    phone: siteContent.identity.telephone,
    email: siteContent.identity.email,
    address: {
      street: siteContent.identity.postalAddress.streetAddress,
      city: siteContent.identity.postalAddress.addressLocality,
      region: siteContent.identity.postalAddress.addressRegion,
      postalCode: siteContent.identity.postalAddress.postalCode,
      country: siteContent.identity.postalAddress.addressCountry,
    },
  },
  foundingDate: "2011-03-25",
  contactPoint: {
    telephone: siteContent.identity.telephone,
    email: siteContent.identity.email,
    contactType: "sales",
    areaServed: "United States",
    availableLanguage: "English",
  },
  schemaType: "Organization",
  serviceAreas: ["United States"],
  socialLinks: siteContent.identity.sameAs.map((url, index) => ({
    label: `Profile ${index + 1}`,
    url,
  })),
  logoPath: "/logo.png",
  testimonialVideos: [
    {
      src: "/videos/curt-testimonial-part-1.mp4",
      poster: "/videos/curt-testimonial-part-1.jpg",
    },
    {
      src: "/videos/curt-testimonial-part-2.mp4",
      poster: "/videos/curt-testimonial-part-2.jpg",
      homePoster: "/videos/curt-testimonial-part-2-home.jpg",
    },
  ],
  ogImagePath: "/og-image.png",
  megaCustomerId: "9951b3b9-96d6-4185-a938-f509cd50ae67",
  megaSiteId: "9cff942f-798a-445d-a7d0-5b6430258ed3",
  megaSiteKey: "n6m963a6p4t51lia",
  sourceProvider: "website-bdc-promotions",
  formKeys: ["contact-form"],
  uploadsEnabled: false,
  budgetQualifier: null,
  thankYouPath: "/thank-you",
  locale: "en-US",
  consentMode: "us-default",
};
