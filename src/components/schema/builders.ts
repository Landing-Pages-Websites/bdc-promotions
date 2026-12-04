import { siteConfig } from "@/site.config";
import { absoluteUrl, siteOrigin } from "@/lib/seo";

export type SchemaObject = Record<string, unknown>;

export interface BreadcrumbItem {
  name: string;
  /** Site-relative path, e.g. "/services/roof-repair". Omit when no canonical URL is established. */
  path?: string;
}

export interface FaqItem {
  readonly question: string;
  readonly answer: string;
}

export interface BusinessSchemaIdentity {
  readonly displayName: string;
  readonly legalName: string;
  readonly description: string;
  readonly email: string;
  readonly telephone: string;
  readonly postalAddress: {
    readonly streetAddress: string;
    readonly addressLocality: string;
    readonly addressRegion: string;
    readonly postalCode: string;
    readonly addressCountry: string;
  };
  readonly sameAs: readonly string[];
}

export interface BlogIndexPostInput {
  readonly title: string;
  /** Site-relative path of the article page. */
  readonly path: string;
}

export interface ArticleInput {
  headline: string;
  description: string;
  /** Site-relative path of the article page. */
  path: string;
  /** ISO 8601 date, e.g. "2026-07-03". */
  datePublished: string;
  dateModified?: string;
  /** Image path under /public. Defaults to siteConfig.ogImagePath. */
  imagePath?: string;
}

export interface WebPageInput {
  readonly name: string;
  readonly description: string;
  /** Site-relative path of the page. */
  readonly path: string;
  readonly inLanguage: string;
}

export interface ServiceInput {
  readonly name: string;
  readonly description: string;
  /** Site-relative path of the service page. */
  readonly path: string;
  readonly serviceType: string;
  readonly providerName: string;
  /** Site-relative path of the provider's homepage. */
  readonly providerPath: string;
  readonly areaServedName: string;
  readonly audienceType: string;
}

function businessSchemaBase(identity?: BusinessSchemaIdentity): SchemaObject {
  const { contact } = siteConfig;
  const address = identity?.postalAddress ?? {
    streetAddress: contact.address.street,
    addressLocality: contact.address.city,
    addressRegion: contact.address.region,
    postalCode: contact.address.postalCode,
    addressCountry: contact.address.country,
  };
  return {
    "@context": "https://schema.org",
    "@type": siteConfig.schemaType,
    "@id": absoluteUrl("/#organization"),
    name: identity?.displayName ?? siteConfig.businessName,
    legalName: identity?.legalName ?? siteConfig.legalName,
    description: identity?.description ?? siteConfig.description,
    url: siteOrigin(),
    logo: absoluteUrl(siteConfig.logoPath),
    email: identity?.email ?? contact.email,
    telephone: identity?.telephone ?? contact.phone,
    address: { "@type": "PostalAddress", ...address },
    sameAs: identity?.sameAs ?? siteConfig.socialLinks.map((link) => link.url),
    foundingDate: siteConfig.foundingDate,
    contactPoint: {
      "@type": "ContactPoint",
      ...siteConfig.contactPoint,
    },
  };
}

/**
 * Organization or LocalBusiness schema (switches on siteConfig.schemaType),
 * with NAP (name/address/phone) supplied by structured managed content when
 * available and legacy config as a compatibility fallback. Render once in the
 * primary layout (brief 923608 seo.json-ld).
 */
export function buildBusinessSchema(
  identity?: BusinessSchemaIdentity,
): SchemaObject {
  const base = businessSchemaBase(identity);

  if (siteConfig.schemaType === "LocalBusiness") {
    base.areaServed = siteConfig.serviceAreas.map((area) => ({
      "@type": "Place",
      name: area,
    }));
  }

  return base;
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[], id?: string): SchemaObject {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    ...(id ? { "@id": absoluteUrl(id) } : {}),
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      ...(item.path ? { item: absoluteUrl(item.path) } : {}),
    })),
  };
}

export function buildBlogIndexSchema(
  posts: readonly BlogIndexPostInput[],
): SchemaObject {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        url: absoluteUrl("/blog"),
        name: "Blog",
        description: `Articles and updates from ${siteConfig.businessName}.`,
        mainEntity: {
          "@type": "ItemList",
          itemListOrder: "https://schema.org/ItemListOrderDescending",
          numberOfItems: posts.length,
          itemListElement: posts.map((post, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: post.title,
            item: absoluteUrl(post.path),
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: absoluteUrl("/"),
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Blog",
            item: absoluteUrl("/blog"),
          },
        ],
      },
    ],
  };
}

export function buildFaqSchema(items: readonly FaqItem[]): SchemaObject {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

export function buildWebPageSchema(input: WebPageInput): SchemaObject {
  const pageUrl = absoluteUrl(input.path);

  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${pageUrl}#webpage`,
    url: pageUrl,
    name: input.name,
    description: input.description,
    inLanguage: input.inLanguage,
    isPartOf: {
      "@type": "WebSite",
      name: siteConfig.businessName,
      url: absoluteUrl("/"),
    },
  };
}

export function buildServiceSchema(input: ServiceInput): SchemaObject {
  const serviceUrl = absoluteUrl(input.path);

  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${serviceUrl}#service`,
    name: input.name,
    description: input.description,
    url: serviceUrl,
    serviceType: input.serviceType,
    provider: {
      "@type": "Organization",
      name: input.providerName,
      url: absoluteUrl(input.providerPath),
    },
    areaServed: {
      "@type": "Country",
      name: input.areaServedName,
    },
    audience: {
      "@type": "Audience",
      audienceType: input.audienceType,
    },
  };
}

export function buildArticleSchema(input: ArticleInput): SchemaObject {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: input.headline,
    description: input.description,
    url: absoluteUrl(input.path),
    image: absoluteUrl(input.imagePath ?? siteConfig.ogImagePath),
    datePublished: input.datePublished,
    dateModified: input.dateModified ?? input.datePublished,
    author: {
      "@type": "Organization",
      name: siteConfig.businessName,
      url: siteOrigin(),
    },
    publisher: {
      "@type": "Organization",
      name: siteConfig.businessName,
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl(siteConfig.logoPath),
      },
    },
  };
}
