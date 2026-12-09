import { AD_IDS } from "./monetisation.js";
const PRIVACY_URL = "https://banx985-gif.github.io/footyworks/games/footyworks/privacy.html";
const CONSENT_TEST = {
  on: AD_IDS.test,
  // ⚠ TEST: follows AD_IDS.test; never on in a real release
  geography: "EEA",
  // ⚠ TEST
  devices: []
  // ⚠ TEST: hashed phone ids for the pretend-Europe form (empty = emulators only)
};
const APP_TEXT = {
  quitTitle: "Quit FOOTYWORKS?",
  quitBody: "Your club is saved. You can carry on where you left off next time.",
  quitYes: "Quit",
  quitNo: "Stay",
  privacyPage: "Privacy policy"
};
export {
  APP_TEXT,
  CONSENT_TEST,
  PRIVACY_URL
};
