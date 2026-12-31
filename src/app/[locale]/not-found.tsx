import { getTranslations } from "next-intl/server";
import ErrorMessage from "@/components/ErrorMessage";

export default async function NotFound() {
  const t = await getTranslations("Site");
  return <ErrorMessage title={t("notFound")} />;
}
