import type { Metadata } from "next";
import Link from "next/link";
import type { ReactElement } from "react";

import { JsonLd } from "@/components/schema/JsonLd";
import { Chapter, Plate, RelatedLinks, ServicePage } from "@/components/signal-lane/ServicePage";
import styles from "@/components/signal-lane/service-page.module.css";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Automotive Dealership Lead Generation",
  description: "Connect dealership inventory and offers with paid social campaigns, static and video creative, ad optimization and a clear handoff to shopper follow-up.",
  path: "/services/lead-generation",
});

const serviceSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Service",
      "@id": "https://bdcpromotions.com/services/lead-generation#service",
      url: "https://bdcpromotions.com/services/lead-generation",
      name: "Lead generation focused on dealership opportunities",
      description: "Connect automotive creative with campaign optimization. BDC Promotions builds social campaigns and promotions designed to increase visibility, generate traffic and encourage shoppers to respond.",
      serviceType: "Automotive Dealership Lead Generation",
      provider: {
        "@id": "https://bdcpromotions.com/#organization",
      },
    },
    {
      "@type": "Organization",
      "@id": "https://bdcpromotions.com/#organization",
      name: "BDC Promotions",
      url: "https://bdcpromotions.com/",
      telephone: "(352) 207-1074",
    },
  ],
};

export default function LeadGenerationPage(): ReactElement {
  return (
    <>
      <JsonLd data={serviceSchema} />
      <ServicePage
      visual={<Plate file="growth-repo-sale" width={1080} height={1080} alt="Historical repossession-sale static ad with three vehicles and original offer copy" max={420} eager />}
      title="Lead generation focused on dealership opportunities"
      intro="Connect automotive creative with campaign optimization. BDC Promotions builds social campaigns and promotions designed to increase visibility, generate traffic and encourage shoppers to respond."
      chapters={[
        { href: "#campaign-inputs", label: "Build around your store" },
        { href: "#response-handoff", label: "Plan the handoff" },
        { href: "#campaign-fit", label: "Assess campaign fit" },
      ]}
      contactTitle="Start with your dealership’s priorities"
      contactCopy="Tell us about your inventory, current offers and how shopper responses are handled today. Define the campaign and follow-up support your store needs."
      contactLabel="Discuss lead generation"
    >
      <Chapter id="campaign-inputs" title="What an automotive lead generation company does for your dealership">
        <div className={styles.split}>
          <div className={styles.stack}>
            <p>For a dealership, lead generation starts with the vehicles you want to promote, the offer you can make and the shoppers you want to engage. BDC Promotions uses those priorities to shape the creative, campaign audience and response path.</p>
            <p>The goal is to turn campaign engagement into a lead your team can act on. When a shopper responds, the agreed lead-routing and follow-up process sends that opportunity to the right person, helping your team qualify interest and work toward an appointment. A lead is an opportunity to follow up, not a promise of a sale.</p>
            <h3>From campaign to appointment opportunity</h3>
            <ol className={styles.steps}>
              <li><strong>Campaign setup:</strong> Connect inventory, offers and audience priorities to a clear campaign message.</li>
              <li><strong>Lead generation:</strong> Give relevant shoppers a reason to respond and make the next step clear.</li>
              <li><strong>Lead routing and follow-up:</strong> Send responses into the agreed handoff so your team can continue the conversation and work toward a scheduled appointment.</li>
            </ol>
            <Link className={styles.textLink} href="/services/automotive-ad-creative">Compare creative formats <span aria-hidden="true">→</span></Link>
          </div>
          <dl className={styles.definitions}>
            <div><dt>Consultation</dt><dd>Shape the campaign around your store, inventory, market and sales priorities.</dd></div>
            <div><dt>Static & video creative</dt><dd>Static ad creation and video creation or editing give your campaign automotive-specific content.</dd></div>
            <div><dt>Ad optimization</dt><dd>Launch and refine paid campaigns around dealership opportunities.</dd></div>
          </dl>
        </div>
      </Chapter>

      <Chapter id="response-handoff" title="Plan for what happens after the ad" dark>
        <ol className={styles.steps}>
          <li><h3>Ads & engagement</h3><p>Use your inventory and offers to give shoppers a relevant reason to engage with the dealership.</p></li>
          <li><h3>Shopper response</h3><p>A response starts a conversation. It still needs follow-up to understand the shopper’s interest and next step.</p></li>
          <li><h3>Nurturing handoff</h3><p>Depending on your service mix, BDC staff and AI-supported tools can continue the conversation toward a scheduled appointment.</p></li>
        </ol>
        <p className={styles.stepsNote}>Campaign support and BDC follow-up have different roles. Agree who owns the response before the campaign runs; a lead alone is not a scheduled visit or a sale.</p>
      </Chapter>

      <Chapter id="campaign-fit" title="Is your dealership a fit?">
        <div className={styles.split}>
          <div className={styles.stack}>
            <p>This service is aimed at franchise and established independent dealerships with a physical storefront and meaningful inventory, typically 50 or more vehicles.</p>
            <p>It is a conversation for stores looking to improve lead opportunities, creative quality or the connection between advertising and follow-up.</p>
          </div>
          <div className={styles.stack}>
            <h3>Questions to bring</h3>
            <ul className={styles.list}>
              <li>Which inventory and offers need campaign support?</li>
              <li>Who handles shopper responses today?</li>
              <li>What campaign scope and reporting do you need to evaluate the work?</li>
            </ul>
            <Link className={styles.textLink} href="/blog/car-dealership-marketing-agency">Read the agency selection guide <span aria-hidden="true">→</span></Link>
          </div>
        </div>
      </Chapter>

      <RelatedLinks title="Connect the next step" links={[
        { href: "/services/lead-nurturing-appointment-setting", label: "Lead nurturing & appointment setting" },
        { href: "/services/inventory-advertising", label: "Inventory advertising" },
        { href: "/process", label: "Process" },
        { href: "/pricing", label: "Service Options" },
      ]} />
      </ServicePage>
    </>
  );
}
