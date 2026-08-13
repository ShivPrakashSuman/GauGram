import { CmsPageContent } from "@/components/cms/CmsPageContent";


// Reads live CMS/catalogue data from the API at request time, so it must not be prerendered at build.
export const dynamic = "force-dynamic";

export const metadata = { title: "Cookies Policy" };

export default function CookiesPage() {
  return (
    <CmsPageContent
      title="Cookies Policy"
      section="cookies"
      fallback={
        <>
          <h2>Cookies Policy</h2>
          <p>
            GauGram uses cookies to keep you signed in, remember cart items, and improve site
            performance. You can disable cookies in your browser settings.
          </p>
        </>
      }
    />
  );
}
