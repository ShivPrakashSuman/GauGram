import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { getCmsSection } from "@/lib/services/cms";

interface CmsPageContentProps {
  title: string;
  section: string;
  fallback: React.ReactNode;
}

export async function CmsPageContent({ title, section, fallback }: CmsPageContentProps) {
  let content: Record<string, unknown> | null = null;
  try {
    const data = await getCmsSection(section);
    content = (data as Record<string, unknown>) ?? null;
  } catch {
    content = null;
  }

  const html =
    (content?.html as string) ||
    (content?.body as string) ||
    (content?.content as string);

  return (
    <>
      <Breadcrumb title={title} />
      <section className="bd-py-default">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-lg-10">
              {html ? (
                <div
                  className="cms-page-content"
                  dangerouslySetInnerHTML={{ __html: html }}
                />
              ) : (
                fallback
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
