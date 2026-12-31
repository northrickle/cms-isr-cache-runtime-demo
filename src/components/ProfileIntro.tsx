import { storyblokEditable } from "@storyblok/react";
import type { BlokProps, ProfileIntroBlok } from "@/types/storyblok";

export default function ProfileIntro({ block }: BlokProps<ProfileIntroBlok>) {
  const nameParts = block.name?.trim().split(/\s+/) ?? [];
  const [givenName, ...surname] = nameParts;

  return (
    <header {...storyblokEditable(block)} className="mb-hero">
      <h1
        className="
          text-[40px]/[0.92] font-bold tracking-[-0.03em]
          sm:text-5xl
          md:text-[64px]/[0.92]
          lg:text-[68px]/[0.92]
        "
      >
        {givenName}
        {surname.length > 0 && <span className="block">{surname.join(" ")}</span>}
      </h1>
      <p className="mt-6 text-[13px]/5 font-medium tracking-[0.06em] text-ink-muted uppercase">
        {[block.role, block.location].filter(Boolean).join(" · ")}
      </p>
      <p className="mt-8 max-w-[40ch] text-lg/7 tracking-[-0.01em] md:mt-10 md:text-xl/normal">
        {block.description}
      </p>
    </header>
  );
}
