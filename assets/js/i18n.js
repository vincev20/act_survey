const DEFAULT_LOCALE = "en";

async function fetchJson(path) {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Failed to load ${path}`);
  }

  return response.json();
}

export async function loadLanguages() {
  return fetchJson("./translations/languages.json");
}

export async function loadTranslations(locale) {
  try {
    return await fetchJson(`./translations/${locale}.json`);
  } catch (error) {
    if (locale !== DEFAULT_LOCALE) {
      console.warn(`Missing translation for locale "${locale}". Falling back to "${DEFAULT_LOCALE}".`);
      return fetchJson(`./translations/${DEFAULT_LOCALE}.json`);
    }

    throw error;
  }
}

export function translate(strings, key, replacements = {}) {
  const template = strings[key] ?? key;

  return Object.entries(replacements).reduce((message, [token, value]) => {
    return message.replace(new RegExp(`{${token}}`, "g"), String(value));
  }, template);
}

export { DEFAULT_LOCALE };
