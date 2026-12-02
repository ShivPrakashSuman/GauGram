import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { FaqAccordion } from "@/components/ui/FaqAccordion";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getCmsSection } from "@/lib/services/cms";


// Reads live CMS/catalogue data from the API at request time, so it must not be prerendered at build.
export const dynamic = "force-dynamic";

export const metadata = { title: "FAQ" };

const DEFAULT_FAQS = [
  { q: "What is the delivery radius?", a: "We deliver within 2KM of our store in Kaithoon, Kota." },
  { q: "Do you offer COD?", a: "Yes, Cash on Delivery and Razorpay online payments are supported." },
  { q: "What products do you sell?", a: "Fresh dairy, bakery items, sweets, and select groceries." },
];

export default async function FaqPage() {
  let faqs = DEFAULT_FAQS;
  try {
    const cms = await getCmsSection("faq");
    const items = cms?.items as { q?: string; a?: string; question?: string; answer?: string }[] | undefined;
    if (Array.isArray(items) && items.length) {
      faqs = items.map((f) => ({
        q: String(f.q || f.question || ""),
        a: String(f.a || f.answer || ""),
      })).filter((f) => f.q && f.a);
    }
  } catch {
    faqs = DEFAULT_FAQS;
  }

  return (
    <>
      <Breadcrumb title="FAQ" />
      <section className="bd-py-default">
        <div className="container">
          <SectionHeading
            subTitle="Help Center"
            title="Frequently Asked Questions"
            as="h1"
            accentWords={2}
            className="mb-5"
          />
          <div className="row justify-content-center">
            <div className="col-lg-8">
              <FaqAccordion items={faqs} />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
