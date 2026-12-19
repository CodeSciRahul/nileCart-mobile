import { LegalWebViewScreen } from "@/components/legal/LegalWebViewScreen";
import { LEGAL_URLS } from "@/constants/legal";

export default function TermsAndConditionsRoute() {
  return (
    <LegalWebViewScreen
      title="Terms & Conditions"
      url={LEGAL_URLS.termsAndConditions}
    />
  );
}
