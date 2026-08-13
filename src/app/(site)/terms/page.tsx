import { CmsPageContent } from "@/components/cms/CmsPageContent";


// Reads live CMS/catalogue data from the API at request time, so it must not be prerendered at build.
export const dynamic = "force-dynamic";

export const metadata = { title: "Terms & Conditions" };

export default function TermsPage() {
  return (
    <CmsPageContent
      title="Terms & Conditions"
      section="terms"
      fallback={
        <>
          <h2>Terms & Conditions</h2>
          <p>By using GauGram services you agree to our delivery terms, 2KM radius policy, and payment conditions.</p>
        </>
      }
    />
  );
}
