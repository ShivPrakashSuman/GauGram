import { CmsPageContent } from "@/components/cms/CmsPageContent";


// Reads live CMS/catalogue data from the API at request time, so it must not be prerendered at build.
export const dynamic = "force-dynamic";

export const metadata = { title: "Press" };

export default function PressPage() {
  return (
    <CmsPageContent
      title="Press"
      section="press"
      fallback={
        <>
          <h2>Press & Media</h2>
          <p>For media inquiries contact info@gaugram.com or call +91-9057760469.</p>
        </>
      }
    />
  );
}
