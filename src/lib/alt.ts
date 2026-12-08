const IMAGE_FILE_EXTENSION =
  /\.(?:jpe?g|png|webp|gif|avif|bmp|svg|tiff?|heic|heif)$/i;
const FILE_NAME_STEM =
  /^(?:img|image|photo|pic|picture|dsc|dscn|screenshot|snapshot|scan|untitled)[\s_\d-]*$/i;
const GENERIC_ALT =
  /^(?:фото|фотография|изображение|картинка|image|photo|picture|img)$/i;
const NUMERIC_NAME = /^\d{4,}$/;

export function resolvePhotoAlt(
  alt: string | null | undefined,
  fallback: string
): string {
  const value = alt?.trim() ?? "";
  if (!value) return fallback;
  if (IMAGE_FILE_EXTENSION.test(value)) return fallback;
  if (FILE_NAME_STEM.test(value)) return fallback;
  if (GENERIC_ALT.test(value)) return fallback;
  if (NUMERIC_NAME.test(value)) return fallback;
  return value;
}
