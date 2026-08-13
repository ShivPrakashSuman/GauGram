import { CmsPageContent } from "@/components/cms/CmsPageContent";


// Reads live CMS/catalogue data from the API at request time, so it must not be prerendered at build.
export const dynamic = "force-dynamic";

export const metadata = { title: "Careers", description: "Join the GauGram team" };

export default function CareersPage() {
  return (
    <CmsPageContent
      title="Careers"
      section="careers"
      fallback={
        <>
          <h2>Careers at GauGram</h2>
          <p>
            We are always looking for passionate people in dairy operations, bakery, delivery,
            and customer service. Send your resume to info@gaugram.com.
          </p>
        </>
      }
    />
  );
}
