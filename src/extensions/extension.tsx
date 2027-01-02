import { toggleIsGuessing, toggleIsOnApp } from '../logic';

import { t } from 'i18next';

import initI18n from '../i18n';

(async () => {
  while (
    !(
      Spicetify?.Platform &&
      Spicetify?.ContextMenu &&
      Spicetify?.URI &&
      Spicetify?.Locale &&
      Spicetify?.showNotification
    )
  ) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  // Only after the poll above — initI18n reads Spicetify.Locale.
  initI18n();

  console.log('running name-that-tune extension');

  const syncBodyClasses = (data: { pathname?: string } | undefined) => {
    const onApp = Boolean(data?.pathname?.includes('name-that-tune'));

    // Add class to main container to indicate that the app is open
    toggleIsOnApp(onApp);

    // When app is first launched, it starts in guessing mode
    toggleIsGuessing(onApp);
  };

  // Sync immediately in case Spotify opened directly on /name-that-tune
  syncBodyClasses(Spicetify.Platform.History.location);

  // Show/hide the now playing info on navigation
  Spicetify.Platform.History.listen((data) => {
    console.log('History changed', data);
    syncBodyClasses(data);
  });

  function sendToApp(URIs: string[]) {
    Spicetify.showNotification(t('sendingURIs', { count: URIs.length }));
    console.log('Sending URIs:', URIs);
    // example artist: spotify:artist:5k979N1TnPncUyqlXlaRSv
    // example playlist: spotify:playlist:37i9dQZF1DZ06evO38b2WA

    URIs.forEach((uri) => {
      const uriObj = Spicetify.URI.fromString(uri);
      console.log('uriObj:', uriObj);
    });

    Spicetify.Platform.History.push({
      pathname: '/name-that-tune',
      // Pushing an identical location is a no-op, so without something unique
      // here you can't start a new game while already on the game page
      search: `?t=${Date.now()}`,
      state: {
        URIs,
      },
    });
  }

  function shouldDisplayContextMenu(URIs: string[]) {
    if (URIs.length === 1) {
      const uriObj = Spicetify.URI.fromString(URIs[0]);
      switch (uriObj.type) {
      case Spicetify.URI.Type.PLAYLIST:
      case Spicetify.URI.Type.PLAYLIST_V2:
      case Spicetify.URI.Type.FOLDER:
      case Spicetify.URI.Type.ALBUM:
      case Spicetify.URI.Type.COLLECTION:
      case Spicetify.URI.Type.ARTIST:
        return true;
      }
      return false;
    }
    // User selects multiple tracks in a list.
    return true;
  }

  const contextMenuItem = new Spicetify.ContextMenu.Item(
    t('menuEntry'),
    sendToApp,
    shouldDisplayContextMenu,
    'gamepad',
    // 'chevron-right',
    // 'play',
  );

  contextMenuItem.register();
})();
