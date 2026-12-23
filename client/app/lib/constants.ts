// Branding and tracking config, same env vars as the other Adstia sites.
export const WEBSITE_CONFIG = {
  NAME: process.env.NEXT_PUBLIC_WEBSITE_NAME || "Cherished Melodies",
  DOMAIN_HOST: (process.env.NEXT_PUBLIC_DOMAIN_HOST || "cherishedmelodies.com").toLowerCase(),
  DEFAULT_META_TITLE: process.env.NEXT_PUBLIC_DEFAULT_META_TITLE || "Cherished Melodies",
  DEFAULT_META_DESCRIPTION:
    "A unique song, written and produced from your story, not a template. Hear it first, pay only if you love it.",
};

export const LOCAL_STORAGE_SESSION_ID = "session_id";
export const LOCAL_STORAGE_USER_ID = "user_id";
