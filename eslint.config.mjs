import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  globalIgnores([".firebase/**", "dist/**", ".coverage/**", "coverage/**", "**/*.d.ts"]),
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
    },
  },
  // The Next.js 16 preset enables these checks on existing components.
  // Keep them visible while avoiding behavior changes in the dependency update.
  {
    files: [
      "app/components/TelegramChatButton.tsx",
      "app/components/common/TaskInfo.tsx",
      "app/components/payment/PaymentInvoice.tsx",
      "app/components/sections/FAQSection.tsx",
      "app/contexts/LanguageContext.tsx",
    ],
    rules: { "react-hooks/set-state-in-effect": "warn" },
  },
  {
    files: ["app/components/common/ServiceItem.tsx"],
    rules: { "react-hooks/static-components": "warn" },
  },
  {
    files: ["app/components/common/comparer.tsx"],
    rules: { "react-hooks/refs": "warn" },
  },
]);
