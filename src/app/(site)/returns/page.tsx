import { CmsPageContent } from "@/components/cms/CmsPageContent";


// Reads live CMS/catalogue data from the API at request time, so it must not be prerendered at build.
export const dynamic = "force-dynamic";

export const metadata = { title: "Returns Policy" };

export default function ReturnsPage() {
  return (
    <CmsPageContent
      title="Returns"
      section="returns"
      fallback={
        <>
          <h2>Returns Policy</h2>
          <p>
            Perishable dairy and bakery items may only be returned if damaged or incorrect at
            delivery. Contact us within 2 hours of delivery with photos.
          </p>
        </>
      }
    />
  );
}
