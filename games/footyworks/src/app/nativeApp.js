import { AppShell } from "../../../../core/AppShell.js";
import { AdMobProvider } from "../../../../core/AdMobProvider.js";
import { PlayBillingProvider } from "../../../../core/PlayBillingProvider.js";
import { GoogleConsent } from "../../../../core/GoogleConsent.js";
import { PRODUCTS, AD_IDS } from "../../data/monetisation.js";
import { APP_TEXT, CONSENT_TEST } from "../../data/app.js";
function nativeProviders({ bridge, consent }) {
  if (!bridge?.isNative) return null;
  const ads = new AdMobProvider({ bridge, consent: () => consent.value, ids: AD_IDS, testing: AD_IDS.test });
  const store = new PlayBillingProvider({ bridge, products: PRODUCTS });
  const adProvider = {
    id: ads.id,
    available: (kind) => !consent.answered || !!consent.value.given && (ads.ready || !!ads.plugin),
    show: async (kind, id) => {
      if (!ads.ready) await ads.init();
      return ads.show(kind, id);
    }
  };
  return { ads, store, adProvider, storeProvider: store };
}
function setupNativeApp({ bridge, providers, consent, dialog, onBack, onBackground = () => {
}, onResume = () => {
}, isRunning = () => false }) {
  if (!bridge?.isNative) return null;
  const google = new GoogleConsent({ bridge, test: CONSENT_TEST.on && AD_IDS.test ? CONSENT_TEST : null });
  const shell = new AppShell({
    bridge,
    onBack: () => providers?.ads?.showing ? true : onBack(),
    confirmQuit: (quit) => {
      if (dialog.active) return;
      dialog.confirm({ title: APP_TEXT.quitTitle, body: APP_TEXT.quitBody, yes: APP_TEXT.quitYes, no: APP_TEXT.quitNo, onYes: quit });
    },
    onBackground,
    onResume: () => {
      onResume();
      if (!google.last) askGoogle();
    },
    isRunning
  });
  let busy = null;
  async function ask(force) {
    const info = await google.check();
    if (!info || !google.applies(info)) return;
    let now = info;
    if (force && info.status === "OBTAINED") now = await google.showPrivacyOptions() ?? info;
    else if (info.status === "REQUIRED") now = await google.showForm() ?? info;
    if (now.status !== "REQUIRED") consent.set({ source: "google", given: !!now.canRequestAds, personalised: true });
  }
  function askGoogle(force = false) {
    if (!busy) busy = ask(force).finally(() => busy = null);
    return busy;
  }
  askGoogle();
  return { shell, google, askGoogle };
}
export {
  nativeProviders,
  setupNativeApp
};
