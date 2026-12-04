import type { FaqItem } from "@/components/schema/builders";

const customerRetentionFaq: readonly FaqItem[] = [
  {
    question: "What is the first step to improve customer retention at a dealership?",
    answer:
      "Start by defining what a returning customer means for your store, then establish a reliable baseline. Separate service visits from repeat vehicle purchases, and make sure customer and vehicle records can be matched accurately. With that foundation, teams can identify where handoffs, unanswered questions, or missed follow-up interrupt the relationship.",
  },
  {
    question: "How can a CRM support dealership customer retention?",
    answer:
      "A CRM can help staff keep customer and vehicle details, contact preferences, prior conversations, and next actions in one usable record. Its value depends on accurate updates and clear ownership, not simply having software. Dealerships should also respect channel preferences and promptly apply opt-out requests according to applicable requirements.",
  },
  {
    question: "How often should a dealership follow up after a vehicle sale?",
    answer:
      "There is no universal schedule that fits every customer or store. Plan communication around a useful reason, such as confirming the delivery experience, answering an open question, or sharing a relevant service reminder. Consider the customer's preferred channel and the dealership's consent records. Stop or adjust outreach when a customer asks, and avoid sending repeated messages that add no value.",
  },
  {
    question: "Which metrics help measure customer retention?",
    answer:
      "Choose a defined customer cohort and observation window. For service, report the share of that cohort with a completed return visit by the chosen date; for repeat vehicle purchases, use a separate cohort and definition. Pair each outcome with process measures such as completed promised follow-up, appointment set and attended, unresolved inquiries, record match rate, and correctly applied opt-outs. Always publish the numerator, denominator, period, and exclusions so data cleanup or different observation windows do not look like a retention change.",
  },
  {
    question: "Can dealerships use recall notices as marketing messages?",
    answer:
      "Recall communication should be handled as a safety and service matter, not disguised as a sales promotion. Check vehicle-specific information through NHTSA's recall resources, follow manufacturer guidance, and direct customers to the appropriate dealership service contact. Keep the message clear about the safety-related next step.",
  },
];

const marketingAgencyEvaluationFaq: readonly FaqItem[] = [
  {
    question: "What should an automotive marketing agency be responsible for?",
    answer:
      "A strong partner should make the path from campaign activity to dealership action clear. That may include paid social strategy and creative, lead response, systematic follow-up, appointment generation, and reporting that shows where prospects moved forward or stalled. Confirm which work the agency owns and which handoffs remain with your team.",
  },
  {
    question: "How can a dealership tell whether paid social is producing useful leads?",
    answer:
      "Do not stop at impressions or lead volume. Review lead quality, response speed, conversations, qualified opportunities, appointments, and the follow-up status of each lead. This separates attention from actions that your sales or BDC team can actually work.",
  },
  {
    question: "Why does speed-to-lead matter when evaluating an agency?",
    answer:
      "Interest can fade when a shopper does not receive a timely response. Ask how inquiries are routed, who replies, what happens when a lead is not reached, and how follow-up is documented. Messenger response and a defined follow-up process can help keep shoppers engaged and move them toward the next buying step.",
  },
  {
    question: "How much does dealership marketing agency support cost?",
    answer:
      "There is no responsible one-size-fits-all answer because scope depends on the channels, creative requirements, response workflow, reporting, and level of support involved. Request a written agreement that defines deliverables, ownership, approvals, data access, and measurement before comparing proposals. BDC Promotions lists campaigns starting at just $2,500 and recommends $100 per day in ad spend; other support depends on scope, and engagement terms are set by written agreement.",
  },
];

const dealershipMessengerLeadWorkflowFaq: readonly FaqItem[] = [
  {
    question: "What is included in a dealership Messenger lead workflow?",
    answer:
      "A practical workflow covers more than sending a first reply. It identifies new Messenger inquiries, captures conversation context, assigns ownership, provides a helpful response, qualifies the shopper, supports an appropriate next step, and records the outcome. The exact process depends on dealership staffing, systems, and agreed service scope.",
  },
  {
    question: "Who should own an inbound Messenger lead?",
    answer:
      "Ownership should be clear as soon as the inquiry arrives. Depending on the dealership, that may be a BDC representative, sales team member, or another assigned responder. The workflow should define who monitors the channel, who handles questions, when a lead is handed off. And how context is preserved so the shopper does not need to repeat information.",
  },
  {
    question: "How should a dealership qualify a Messenger conversation?",
    answer:
      "Start with the shopper's stated intent, then ask only the questions needed to guide the next step. Useful context may include the vehicle or offer of interest, purchase timing, and the shopper's preferred way to continue. Qualification should support a relevant response and a possible appointment, not turn the opening exchange into a rigid form.",
  },
  {
    question: "What should happen if a Messenger lead does not reply?",
    answer:
      "Use a dealership-approved follow-up plan that is respectful and appropriate to the conversation. Record the attempted contact, stop when the shopper asks not to be contacted. And escalate to a human when the question is sensitive, complex, or ready for direct sales assistance. There is no universal cadence that fits every dealership or shopper.",
  },
  {
    question: "How is a dealership Messenger workflow measured?",
    answer:
      "Review both process coverage and business outcomes. Useful checks include whether inquiries received an owner, whether conversations became two-way exchanges, whether qualification and handoff context were captured, and whether appointments and later outcomes were visible to the team. Compare results against a consistent dealership baseline rather than relying on lead volume alone.",
  },
];

const messengerVsEmailFaq: readonly FaqItem[] = [
  {
    question: "Is Messenger better than email for car dealership leads?",
    answer:
      "Not in every case. Messenger is well suited to quick, conversational exchanges, while email works well for detailed information and written follow-up. The better choice depends on the shopper's entry point, preference, inquiry, and the dealership's ability to respond.",
  },
  {
    question: "Does Messenger always get a higher response rate?",
    answer:
      "No. Do not assume a universal response-rate advantage. Compare your own inquiries using consistent definitions, similar lead sources, and a clear time window. Staffing and message quality can affect results as much as channel selection.",
  },
  {
    question: "Should a dealership follow up by email after a Messenger conversation?",
    answer:
      "Only when email adds value and the shopper has provided or requested that contact method. It may be helpful for requested details or confirmation, but avoid duplicating messages or making the shopper repeat information.",
  },
  {
    question: "What should a dealership measure first?",
    answer:
      "Start with time to first meaningful response, meaningful shopper replies, conversation progression, and appointments that are actually agreed and recorded. Define each measure before comparing channels.",
  },
];

const facebookAdvertisingFaq: readonly FaqItem[] = [
  {
    question: "What should a dealership decide before launching Facebook advertising?",
    answer:
      "Start with the business action you need to improve, then choose the audience, creative, destination, and follow-up process that support that action. Define who owns new inquiries and how results will be recorded before increasing campaign activity.",
  },
  {
    question: "Which Facebook ad types can dealerships use?",
    answer:
      "Common options include Automotive Inventory Ads, lead ads and instant forms, Click-to-Messenger or conversation campaigns, and traffic or landing-page campaigns. The right choice depends on the dealership's objective, inventory data, audience, destination, and ability to respond to new interest.",
  },
  {
    question: "What should dealerships measure besides clicks and impressions?",
    answer:
      "Track the action tied to the campaign objective, such as leads, meaningful conversations, requests for information, calls, or appointments. Pair those results with cost, lead quality, response status, and follow-up outcome so the team can distinguish attention from useful sales opportunities.",
  },
  {
    question: "How does Facebook advertising connect to dealership lead follow-up?",
    answer:
      "The campaign should define where each inquiry goes, who owns the reply, what response is expected, and how the conversation outcome is recorded. BDC Promotions focuses on professional Messenger response and appointment generation, while the exact handoff depends on the dealership's agreed workflow and systems.",
  },
  {
    question: "Is managed Meta advertising right for every dealership?",
    answer:
      "Not automatically. A dealership should consider inventory accuracy, creative resources, response capacity, measurement, and the outcomes it wants to improve. Managed support may make sense when a team wants help with strategy, creative, campaign setup, and lead engagement.",
  },
];

const carDealershipMarketingAgencyFaq: readonly FaqItem[] = [
  {
    question: "What does a car dealership marketing agency do?",
    answer:
      "A car dealership marketing agency helps a store plan and execute marketing that reaches vehicle shoppers, creates conversations, supports lead engagement, and measures progress toward dealership opportunities. Services vary, so confirm the exact scope, channels, handoffs, reporting, and approvals in writing.",
  },
  {
    question: "How is a dealership marketing agency different from a general agency?",
    answer:
      "A dealership specialist should understand automotive shoppers, inventory and offer changes, BDC handoffs, sales-team workflows, and appointment-focused measurement. A general agency may still be capable, but it should demonstrate how it will learn and adapt to dealership-specific operations.",
  },
  {
    question: "What should I ask about Facebook and Messenger campaigns?",
    answer:
      "Ask which campaign objectives and placements the agency recommends, who manages responses, how quickly shoppers are engaged, how questions are escalated, and how Messenger conversations are connected to appointment reporting. The ad and the follow-up workflow should be evaluated together.",
  },
  {
    question: "Should an agency guarantee appointments or sales?",
    answer:
      "Be cautious with guarantees that lack a baseline, defined scope, and measurement method. A responsible agency should explain what it controls, what the dealership controls, how outcomes will be tracked, and what will be tested when performance does not meet the agreed objective.",
  },
  {
    question: "How often should a dealership review marketing performance?",
    answer:
      "Set a review cadence that matches campaign activity and dealership decision-making. Every review should cover what ran, what shoppers did, how responses were handled, what appointments or opportunities progressed, what the data cannot prove, and what will change next.",
  },
];

const automotiveDealershipCrmFaq: readonly FaqItem[] = [
  {
    question: "What should an automotive dealership CRM actually manage?",
    answer:
      "An automotive dealership CRM should give sales and BDC teams one dependable view of each shopper and the work still required. It is not simply a list of names or a place to store email addresses. The useful test is whether a team member can open a record and understand who the shopper is, what they asked about, how the dealership responded, who owns the opportunity, and what should happen next.",
  },
  {
    question: "How should a CRM support lead routing and follow-up?",
    answer:
      "Lead routing is the bridge between capturing an inquiry and assigning responsibility for the next step. A CRM should make the path visible and repeatable, whether the lead arrives from a dealership website, a third-party listing, paid social campaign, phone call, text, or another source.",
  },
  {
    question: "What appointment features should dealerships evaluate?",
    answer:
      "Appointments are an important stage between a conversation and a potential showroom opportunity. A CRM should let the team distinguish a general inquiry from a requested appointment, a scheduled appointment, a confirmed appointment, a show, a no-show, and a rescheduled or canceled visit. These labels should be visible enough for staff and managers to act on them.",
  },
  {
    question: "How should a dealership CRM connect marketing activity to outcomes?",
    answer:
      "Marketing attribution is useful when it helps a dealership compare sources and make better decisions. It becomes misleading when the system assigns every outcome to the last click or treats incomplete source data as certainty.",
  },
  {
    question: "Which integrations matter in an automotive dealership CRM?",
    answer:
      "Integration lists can be impressive, but the practical question is how information moves through the dealership. A connection should reduce duplicate entry, preserve important fields, and make ownership clear when a workflow crosses systems.",
  },
];

export const blogFaqBySlug: Readonly<Record<string, readonly FaqItem[]>> = {
  "automotive-dealership-customer-retention": customerRetentionFaq,
  "car-dealership-marketing-agency": carDealershipMarketingAgencyFaq,
  "automotive-marketing-agency-evaluation": marketingAgencyEvaluationFaq,
  "messenger-vs-email-for-car-dealership-leads": messengerVsEmailFaq,
  "dealership-messenger-lead-workflow": dealershipMessengerLeadWorkflowFaq,
  "facebook-advertising-for-car-dealerships": facebookAdvertisingFaq,
  "automotive-dealership-crm-buyer-guide": automotiveDealershipCrmFaq,
};
