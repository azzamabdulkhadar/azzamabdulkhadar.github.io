import i18next from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";

import en from "./locales/en.json";

const RTL_LANGUAGES = ["ur", "ar"];

// English ships in the main bundle; the other locales are separate chunks
// fetched only when a visitor picks (or is detected as using) that language.
const LOADERS = {
  hi: () => import("./locales/hi.json"),
  kn: () => import("./locales/kn.json"),
  ur: () => import("./locales/ur.json"),
};

const lazyLocales = {
  type: "backend",
  read(lng, ns, callback) {
    const load = LOADERS[lng];
    if (!load) return callback(null, {});
    load().then((m) => callback(null, m.default), (err) => callback(err, null));
  },
};

// Handle RTL and lang attribute on language change
const applyDir = (lng) => {
  document.documentElement.lang = lng;
  document.documentElement.dir = RTL_LANGUAGES.includes(lng) ? "rtl" : "ltr";
};
i18next.on("languageChanged", applyDir);

/** Resolves once the detected language's strings are available. */
export const i18nReady = i18next
  .use(lazyLocales)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    debug: false,
    fallbackLng: "en",
    supportedLngs: ["en", "hi", "kn", "ur"],
    partialBundledLanguages: true,
    resources: { en: { translation: en } },
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ["localStorage", "navigator"],
      lookupLocalStorage: "language",
      caches: ["localStorage"],
    },
  })
  .then(() => {
    if (i18next.resolvedLanguage) applyDir(i18next.resolvedLanguage);
  });

export default i18next;
