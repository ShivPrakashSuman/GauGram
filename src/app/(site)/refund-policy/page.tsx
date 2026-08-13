import { CmsPageContent } from "@/components/cms/CmsPageContent";


// Reads live CMS/catalogue data from the API at request time, so it must not be prerendered at build.
export const dynamic = "force-dynamic";

export const metadata = { title: "Refund Policy" };

export default function RefundPage() {
  return (
    <CmsPageContent
      title="Refund Policy"
      section="refund_policy"
      fallback={
        <>
          <h2>Refund Policy</h2>
          <p>
            Approved refunds are processed within 5–7 business days to the original payment
            method. COD refunds are issued as store credit or bank transfer.
          </p>
        </>
      }
    />
  );
}
