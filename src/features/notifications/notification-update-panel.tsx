import type { ReactNode } from "react";
import {
  CloudDownload,
  Check,
  ChevronDown,
  RefreshCcw,
  Database,
  ShieldCheck,
} from "lucide-react";

const preflight = [
  {
    id: "files",
    Icon: RefreshCcw,
    title: "App Files",
    copy: "The new interface is downloaded to this device.",
    status: "Ready",
    detail: "On device",
  },
  {
    id: "journal",
    Icon: Database,
    title: "Your Journal",
    copy: "Saved entries stay put. Your history isn’t replaced.",
    status: "Unchanged",
    detail: "Saved records",
  },
  {
    id: "drafts",
    Icon: ShieldCheck,
    title: "Open Drafts",
    copy: "Finish and save any open entry before you reload.",
    status: "Save First",
    detail: "Before Apply",
  },
];

/** Update instructions share the notification's disclosure state so dismissing or
 * collapsing the notification also resets its nested details.
 */
export function NotificationUpdatePanel({
  extraDetailsOpen,
  extraDetailsId,
  onToggle,
  children,
}: {
  extraDetailsOpen: boolean;
  extraDetailsId: string;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <section className="journal-update-section" aria-label="Update Details">
      <div className="journal-update-panel">
        <div className="journal-update-intro">
          <CloudDownload aria-hidden="true" />
          <div>
            <div className="journal-update-intro-heading">
              <h4>New Version. Same Journal.</h4>
              <span
                className="journal-update-availability"
                title="The update files are downloaded to this device"
              >
                <Check aria-hidden="true" />
                On device
              </span>
            </div>
            <p>
              The new app files are downloaded and ready. Your entries stay
              right where you left them; this is a refresh for the app, not a
              rewrite of your history. Save any open entry before switching.
            </p>
          </div>
        </div>
      </div>
      <section className="journal-update-handoff" aria-label="Update Timing">
        <header className="journal-update-panel-header">
          <span className="journal-update-panel-title">
            <strong>Ready To Switch</strong>
            <span aria-hidden="true">·</span>
            <span>Draft-Safe</span>
          </span>
          <span
            className="journal-update-stats"
            aria-label="One build, zero records changed"
          >
            <span>
              <strong>1</strong> Build
            </span>
            <span aria-hidden="true">/</span>
            <span>
              <strong>0</strong> Records
            </span>
          </span>
        </header>
        <p className="journal-update-handoff-description">
          All saved up? Apply Now reloads into the new version. Your current
          page will refresh, so finish the thought before freshening the app.
        </p>
        <div
          className="journal-update-choices"
          role="group"
          aria-label="Update Timing"
        >
          {children}
        </div>
        <p className="journal-update-handoff-note">
          <strong>Later</strong> keeps this version open. The update takes over
          when you next close or reload the app—no mid-sentence plot twist.
        </p>
        <div className="journal-update-disclosure">
          <button
            type="button"
            className="journal-update-disclosure-toggle"
            aria-expanded={extraDetailsOpen}
            aria-controls={extraDetailsId}
            onClick={onToggle}
          >
            <span>
              {extraDetailsOpen ? "Hide update details" : "Show update details"}
              <ChevronDown size={13} strokeWidth={2.25} aria-hidden="true" />
            </span>
          </button>
          <div
            id={extraDetailsId}
            className="journal-update-extra"
            hidden={!extraDetailsOpen}
          >
            <section
              className="journal-update-notes"
              aria-label="Update Preflight"
            >
              <header>
                <h5>The Handoff, Unpacked</h5>
                <span>Three things to know</span>
              </header>
              <div className="journal-update-note-list">
                {preflight.map(({ id, Icon, title, copy, status, detail }) => (
                  <article
                    key={id}
                    className="journal-update-note"
                    data-update-note={id}
                  >
                    <span
                      className="journal-update-note-icon"
                      aria-hidden="true"
                    >
                      <Icon />
                    </span>
                    <div className="journal-update-note-copy">
                      <h6>{title}</h6>
                      <p>{copy}</p>
                    </div>
                    <span className="journal-update-note-status">
                      <span>{status}</span>
                      <small>{detail}</small>
                    </span>
                  </article>
                ))}
              </div>
            </section>
            <p className="journal-update-fine-print">
              Saved entries stay put. Save your draft, then Apply—or choose
              Later to keep writing.
            </p>
          </div>
        </div>
      </section>
    </section>
  );
}
