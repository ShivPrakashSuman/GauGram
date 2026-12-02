import { BrandMark } from "@/components/ui/BrandMark";

export function splitAccentTitle(text: string, accentWords = 2) {
  const words = text.trim().split(/\s+/);
  if (words.length <= accentWords) {
    if (words.length <= 1) return { lead: "", accent: text };
    return {
      lead: words.slice(0, -1).join(" ") + " ",
      accent: words[words.length - 1],
    };
  }
  return {
    lead: words.slice(0, -accentWords).join(" ") + " ",
    accent: words.slice(-accentWords).join(" "),
  };
}

export function SectionEyebrow({
  label,
  align = "center",
  className = "",
}: {
  label: string;
  align?: "center" | "start";
  className?: string;
}) {
  return (
    <div
      className={`gg-app-eyebrow ${align === "start" ? "gg-app-eyebrow--start justify-content-start" : "justify-content-center"} ${className}`.trim()}
    >
      {align !== "start" && <span className="gg-app-eyebrow__line" aria-hidden="true" />}
      <span className="gg-app-eyebrow__pill">
        <BrandMark className="gg-app-eyebrow__mark" />
        <span>{label}</span>
      </span>
      <span className="gg-app-eyebrow__line" aria-hidden="true" />
    </div>
  );
}

export function AccentUnderlineSvg() {
  return (
    <svg
      viewBox="0 0 180 14"
      fill="none"
      className="gg-app-title__underline"
      aria-hidden="true"
    >
      <path
        d="M3 10C48 3 122 2 177 8"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface SectionHeadingProps {
  subTitle: string;
  title: string;
  description?: string;
  as?: "h1" | "h2";
  align?: "center" | "start";
  accentWords?: number;
  className?: string;
}

export function SectionHeading({
  subTitle,
  title,
  description,
  as = "h2",
  align = "center",
  accentWords = 2,
  className = "",
}: SectionHeadingProps) {
  const { lead, accent } = splitAccentTitle(title, accentWords);
  const Tag = as;

  return (
    <div
      className={`gg-section-head ${align === "start" ? "gg-section-head--start text-start" : "text-center"} ${className}`.trim()}
    >
      <SectionEyebrow label={subTitle} align={align} />
      <Tag className={`gg-section-title ${align === "start" ? "text-start" : "text-center"}`}>
        {lead}
        <span className="gg-app-title__accent">
          {accent}
          <AccentUnderlineSvg />
        </span>
      </Tag>
      {description && <p className="gg-section-desc">{description}</p>}
    </div>
  );
}
