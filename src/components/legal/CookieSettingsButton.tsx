"use client";

import Button from "@/components/ui/Button";
import { openConsent } from "@/lib/consent";

export default function CookieSettingsButton() {
  return (
    <Button
      variant="primary"
      size="sm"
      aria-haspopup="dialog"
      onClick={() => openConsent()}
    >
      Изменить настройки cookie
    </Button>
  );
}
