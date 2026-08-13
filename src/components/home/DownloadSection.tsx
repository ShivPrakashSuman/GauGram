import { getHomepageSettings, parseAppDownload } from "@/lib/services/cms";

export async function DownloadSection() {
  const app = parseAppDownload((await getHomepageSettings()) as Record<string, unknown>);

  // The store links shipped pointing at the Play Store and App Store front
  // pages, which sends people nowhere useful. The block now only appears once
  // there is a real app link to send them to.
  const playStoreUrl = app.playStoreUrl?.trim();
  const appStoreUrl = app.appStoreUrl?.trim();
  if (app.enabled === false || (!playStoreUrl && !appStoreUrl)) return null;

  return (
    <section className="download-section bd-py-default">
      <div className="container">
        <div className="download-wrapper">
          <h2 className="title">{app.title || "Download our app and order today"}</h2>
          <div className="download-btn-wrap">
            {playStoreUrl && (
              <a
                href={playStoreUrl}
                className="btn btn-primary rounded-2 download-btn"
                target="_blank"
                rel="noreferrer"
              >
                <i className="fa-brands fa-google-play" />
                <div className="text-group">
                  <span className="small-text">Download From</span>
                  <h6 className="big-text">Google Play</h6>
                </div>
              </a>
            )}
            {appStoreUrl && (
              <a
                href={appStoreUrl}
                className="btn text-primary rounded-2 download-btn"
                target="_blank"
                rel="noreferrer"
              >
                <i className="fa-brands fa-apple" />
                <div className="text-group">
                  <span className="small-text">Download From</span>
                  <h6 className="big-text">App Store</h6>
                </div>
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
