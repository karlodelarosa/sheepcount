"use client";

import { useState } from "react";

// Editors mount when opened, before the dialog moves focus into its form.
export function useReturnFocus() {
  const [trigger] = useState(() =>
    typeof document === "undefined" ? null : document.activeElement,
  );
  return () => {
    if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
  };
}
