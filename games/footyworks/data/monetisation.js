const SERVICES = { enabled: true };
const STORE_MODE = { test: true };
const AD_IDS = {
  test: STORE_MODE.test,
  appId: "ca-app-pub-3940256099942544~3347511713",
  // ⚠ TEST
  rewarded: "ca-app-pub-3940256099942544/5224354917"
  // ⚠ TEST
};
const TEST_AD_PREFIX = "ca-app-pub-3940256099942544";
const PRODUCTS = {
  footyworks_remove_ads: { kind: "nonConsumable", entitlement: "removeAds", name: "Remove Ads", line: "Rewards without the videos, for good. The same rewards and limits: nothing extra." },
  footyworks_supporter_pack: { kind: "nonConsumable", supporter: true, name: "Supporter Pack", line: "Bought once, yours for good: Remove Ads, a Supporter plaque for your club and a one-off free guernsey change. Thank you!" }
};
const FAKE_PRICES = { footyworks_remove_ads: "A$4.49", footyworks_supporter_pack: "A$7.99" };
const SUPPORTER = {
  key: "footyworks_supporter_pack",
  gives: ["Rewards without the videos, for good (Remove Ads)", "A Supporter plaque for your club", "A one-off free guernsey change"],
  plaque: "SUPPORTER · Thank you for backing Banx Games"
};
const TOKEN_SINKS = {
  freeAgents: { cost: 10, name: "New free agents", line: "A fresh list of ordinary free agents (named players stay as they are). While contracts are open." },
  sponsorGoals: { cost: 8, name: "New sponsor goals", line: "This year’s open sponsor offers pick their goals again: maybe easier, maybe harder." },
  accent: { cost: 15, name: "New club colours (screens)", line: "Change the colour of your club’s screens. Cosmetic only." },
  guernsey: { cost: 25, name: "New guernsey pattern", line: "Change the guernsey pattern. Cosmetic only." }
};
const NEVER_FOR_TOKENS = ["playerStats", "draftPick", "salaryCap", "legendary", "secret", "divine", "cureInjury", "cureSuspension", "win", "goals", "award", "secretCompletion", "speedUp", "prestigeTokens"];
const NEVER_WORDS = "Footy Tokens can’t buy that: it is earned on the field.";
const EARN = { rankUp: 5 };
const REWARDED = [
  { id: "tokens", label: "Watch an ad: +5 Footy Tokens", reward: { tokens: 5 }, limit: { per: "realHours", count: 3, hours: 24 } },
  { id: "freeAgents", label: "Watch an ad: new free agents", reward: { sink: "freeAgents" }, limit: { per: "year", count: 1 } }
];
const AD_CAPS = { firstInstallQuietMin: 0, minGapMin: 0, maxPerHour: 0, afterResumeQuietSec: 0, afterPurchaseQuietMin: 0, breakPoints: [] };
const STORE_MESSAGES = {
  unavailable: "The store isn’t available right now.",
  offline: "You’re offline. Nothing was charged.",
  cancelled: "Cancelled. Nothing was charged.",
  failed: "That didn’t go through. Nothing was charged.",
  purchased: "Thank you!",
  duplicate: "Already added.",
  busy: "One moment…"
};
const AD_CONSENT_KEY = "footyworks:adConsent";
const STORE_TEXT = {
  title: "Footy Store",
  help: "Footy Tokens are earned in play (a Club Rank rise, or an optional ad) and buy only small conveniences and looks: a fresh free-agent list, new sponsor goals, new colours or a new guernsey. They never buy players, stats, picks, wins, awards or secrets. Remove Ads and the Supporter Pack are one-time purchases with no power in them. The game is complete without any of it.",
  off: "The store and ads are switched off on this device. Everything else in the game works as normal.",
  noStore: "Purchases come with the phone app. Footy Tokens still work here.",
  adsLater: "Optional ads open after your first win.",
  consentTitle: "Ads and your privacy",
  consentBody: `The ads in FOOTYWORKS are only ever ones you choose to watch for a small reward. They come from Google, which may use your phone’s advertising ID to pick them.${AD_IDS.test ? " This version shows test ads only." : ""} You can change this in the Footy Store any time.`,
  consentPersonal: "OK: ads may be picked for me",
  consentGeneral: "OK: general ads only"
};
export {
  AD_CAPS,
  AD_CONSENT_KEY,
  AD_IDS,
  EARN,
  FAKE_PRICES,
  NEVER_FOR_TOKENS,
  NEVER_WORDS,
  PRODUCTS,
  REWARDED,
  SERVICES,
  STORE_MESSAGES,
  STORE_MODE,
  STORE_TEXT,
  SUPPORTER,
  TEST_AD_PREFIX,
  TOKEN_SINKS
};
