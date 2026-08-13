import { CmsPageContent } from "@/components/cms/CmsPageContent";


// Reads live CMS/catalogue data from the API at request time, so it must not be prerendered at build.
export const dynamic = "force-dynamic";

export const metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <CmsPageContent
      title="Privacy Policy"
      section="privacy_policy"
      fallback={
        <>
          <h2>Privacy Policy</h2>
          <p>GauGram respects your privacy. We collect only information necessary to process orders and improve our services.</p>
          <p>Contact us at info@gaugram.com for data requests.</p>
        </>
      }
    />
  );
}
