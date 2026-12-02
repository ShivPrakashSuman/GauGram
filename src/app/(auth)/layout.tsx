import { TemplateStyles } from "@/components/layout/TemplateStyles";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <TemplateStyles />
      {children}
    </>
  );
}
