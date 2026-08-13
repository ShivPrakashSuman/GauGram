import { Breadcrumb } from "@/components/layout/Breadcrumb";

interface LegalPageProps {
  title: string;
  children: React.ReactNode;
}

export function LegalPage({ title, children }: LegalPageProps) {
  return (
    <>
      <Breadcrumb title={title} />
      <section className="bd-py-default">
        <div className="container">
          <div className="max-w-3xl mx-auto prose">{children}</div>
        </div>
      </section>
    </>
  );
}
