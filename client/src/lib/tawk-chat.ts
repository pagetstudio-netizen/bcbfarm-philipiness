type TawkApi = {
  maximize?: () => void;
  showWidget?: () => void;
  onLoad?: () => void;
};

declare global {
  interface Window {
    Tawk_API?: TawkApi;
  }
}

let openPending = false;

export function openTawkChat() {
  if (typeof window === "undefined") return;

  const api = window.Tawk_API ?? (window.Tawk_API = {});
  const openWidget = () => {
    const currentApi = window.Tawk_API;
    currentApi?.showWidget?.();
    currentApi?.maximize?.();
  };

  if (typeof api.maximize === "function") {
    openWidget();
    return;
  }

  if (openPending) return;
  openPending = true;
  const previousOnLoad = api.onLoad;
  api.onLoad = () => {
    previousOnLoad?.();
    if (!openPending) return;
    openPending = false;
    openWidget();
  };
}
