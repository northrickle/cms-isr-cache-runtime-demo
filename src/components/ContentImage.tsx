import Image from "next/image";
import { assetDimensions } from "@/lib/storyblok/content";
import type { Asset } from "@/types/storyblok";

const imageSizes = "min(68ch, calc(100vw - 2rem))";

export default function ContentImage({ asset }: { asset?: Asset }) {
  if (!asset?.filename) return null;

  const dimensions = assetDimensions(asset);
  const alt = asset.alt || "";
  const props = { src: asset.filename, sizes: imageSizes };

  if (dimensions) {
    return <Image {...props} alt={alt} {...dimensions} className="block h-auto w-full" />;
  }

  return (
    <div className="relative aspect-4/3 w-full overflow-hidden bg-neutral-100">
      <Image {...props} alt={alt} fill className="object-contain" />
    </div>
  );
}
