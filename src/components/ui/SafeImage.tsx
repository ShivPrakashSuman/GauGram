import Image, { type ImageProps } from "next/image";

type SafeImageProps = ImageProps & {
  width: number;
  height: number;
};

/** Next/Image with explicit dimensions + CSS-friendly sizing (fixes aspect-ratio warnings). */
export function SafeImage({ style, className, alt, ...props }: SafeImageProps) {
  return (
    <Image
      alt={alt}
      className={className}
      style={{ maxWidth: "100%", height: "auto", ...style }}
      {...props}
    />
  );
}
