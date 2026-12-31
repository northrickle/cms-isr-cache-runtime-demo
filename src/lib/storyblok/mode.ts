const preview = process.env.STORYBLOK_IS_PREVIEW;

if (preview !== "true" && preview !== "false") {
  throw new Error('STORYBLOK_IS_PREVIEW must be "true" or "false".');
}

export const storyblokIsPreview = preview === "true";
