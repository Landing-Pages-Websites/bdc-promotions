import type { Metadata } from "next";
import Link from "next/link";
import type { ReactElement } from "react";

import { JsonLd } from "@/components/schema/JsonLd";
import { absoluteUrl, buildMetadata } from "@/lib/seo";
import { InteriorChapter, InteriorLinks, InteriorPage } from "@/components/signal-lane/InteriorPage";
import shared from "@/components/signal-lane/interior-page.module.css";
import homeContent from "@/content/pages/home.json";
import styles from "./about.module.css";
import { siteConfig } from "@/site.config";

const pageTitle = "About BDC Promotions | Automotive Marketing Specialists";
const pageDescription =
  "Learn how BDC Promotions helps dealerships create more conversations, appointments, and sales opportunities through focused automotive marketing.";
const organizationId = "https://bdcpromotions.com/#organization";
const aboutPageUrl = "https://bdcpromotions.com/about/";
const aboutPageId = "https://bdcpromotions.com/about/#about";
const publicPhone = "352-207-1074";

export const metadata: Metadata = {
  ...buildMetadata({
    title: pageTitle,
    description: pageDescription,
    siteName: siteConfig.businessName,
    path: "/about/",
    robots: {
      index: true,
      follow: true,
    },
  }),
  title: { absolute: pageTitle },
};

const aboutSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "AboutPage",
      "@id": aboutPageId,
      url: aboutPageUrl,
      name: "About BDC Promotions",
      description: pageDescription,
      mainEntity: { "@id": organizationId },
    },
    {
      "@type": "Organization",
      "@id": organizationId,
      name: "BDC Promotions",
      legalName: "BDC Promotions, Inc.",
      description:
        "Automotive marketing services designed to help dealerships generate more conversations, more appointments, and more sales opportunities.",
      url: absoluteUrl("/"),
      telephone: publicPhone,
      sameAs: ["https://www.linkedin.com/company/bdcpromotions"],
    },
  ],
};

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    {
      "@type": "ListItem",
      position: 1,
      name: "BDC Promotions",
      item: "https://bdcpromotions.com/",
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "About",
      item: "https://bdcpromotions.com/about/",
    },
  ],
};

export default function AboutPage(): ReactElement {
  return <div className={styles.surface}><InteriorPage path="/about" title="About BDC Promotions"
    intro="Automotive marketing focused on the path to the showroom. We help dealerships connect advertising, shopper conversations and appointment opportunities."
    chapters={[{ href: "#dealership-focus", label: "Who we serve" }, { href: "#working-principles", label: "Our principles" }, { href: "#connected-support", label: "How the work connects" }]}
    contactTitle="Let’s talk about your dealership"
    contactCopy="Bring your store’s priorities and the parts of your marketing or follow-up process that need support. Start a conversation about the right service mix."
    contactLabel="Contact BDC Promotions">
    <JsonLd data={aboutSchema} />
    <JsonLd data={breadcrumbSchema} />
    <InteriorChapter id="dealership-focus" title="Built around dealership conversations">
      <div className={styles.identity}>
        <div><p>BDC Promotions, Inc. provides automotive marketing and customer engagement services for franchise and established independent dealerships.</p><a className={shared.textLink} href="https://www.linkedin.com/company/bdcpromotions">BDC Promotions on LinkedIn ↗</a></div>
        <div><p>We work with dealership owners, sales teams, marketing managers and BDC teams. The engagement starts with the store’s priorities: what it wants to promote, who it needs to reach, and where the handoff to the sales team needs support.</p><p>The objective is practical: help an interested shopper move from a response to a clear next step, including a scheduled appointment the dealership can act on. The right service mix can include creative, paid social campaigns, lead generation, or appointment setting, depending on what the store needs help with.</p></div>
      </div>
    </InteriorChapter>
    <InteriorChapter id="working-principles" title="Fast. Focused. Social. Results.">
      <p className={shared.chapterIntro}>Four principles keep the work tied to the dealership and the shopper.</p>
      <dl className={styles.principles}>
        {homeContent.values.items.map(item => <div key={item.id}><dt>{item.title}</dt><dd>{item.description}.</dd></div>)}
      </dl>
    </InteriorChapter>
    <InteriorChapter id="connected-support" title="From creative to the next conversation" dark>
      <div className={shared.split}>
        <div className={shared.stack}><h3>A message built for automotive</h3><p><Link href="/services/automotive-ad-creative">Static and video creative</Link> give your vehicles, offers and events a clear message. Paid social campaigns and ad optimization connect that message with shoppers and their response.</p><p>The work starts with your store: what you want to promote, who you want to reach and what your team needs from the campaign.</p><Link className={shared.textLink} href="/work">Inspect automotive advertising examples<span aria-hidden="true">→</span></Link></div>
        <div className={shared.stack}><h3>Support while interest is fresh</h3><p>Speed-to-lead matters because a shopper’s response is a live sales opportunity. BDC Promotions supports Facebook Messenger response and <Link href="/services/lead-nurturing-appointment-setting">appointment setting</Link> to keep the conversation moving, answer the next question, and work toward a scheduled day and time.</p><p>The service mix is chosen with the dealership team. A store can use individual services, including <Link href="/services/lead-generation">lead generation</Link> and appointment setting, or connect support around its current process. Responsibilities and how appointment details reach the dealership are agreed during the process discussion.</p><Link className={shared.textLink} href="/process">See how the process works<span aria-hidden="true">→</span></Link></div>
      </div>
    </InteriorChapter>
    <InteriorLinks title="Get to know the work" links={[{ href: "/services", label: "Explore the services" }, { href: "/blog", label: "Read automotive insights" }]} />
  </InteriorPage></div>;
}
