import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import axios from "axios";
import { formatTimestamp } from "../utils/jobs";
import "./Notifications.css";

function Notifications() {
  const location = useLocation();
  const panelId = useId();
  const rootRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [openPath, setOpenPath] = useState(location.pathname);
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    axios.get("/api/notifications/unread-count").then(
      ({ data }) => {
        if (!cancelled) setUnreadCount(Number(data.unreadCount) || 0);
      },
      () => {},
    );
    return () => {
      cancelled = true;
    };
  }, [location.pathname]);

  if (openPath !== location.pathname) {
    setOpenPath(location.pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return undefined;

    function onPointerDown(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    }

    function onKeyDown(event) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function loadPage(nextPage, replace) {
    setLoading(true);
    setErrorMessage("");
    try {
      const { data } = await axios.get("/api/notifications", {
        params: { page: nextPage, limit: 10 },
      });
      const notifications = Array.isArray(data.notifications) ? data.notifications : [];
      setItems((current) => (replace ? notifications : [...current, ...notifications]));
      setHasMore(Boolean(data.hasMore));
      setUnreadCount(Number(data.unreadCount) || 0);
      setPage(nextPage);
    } catch (error) {
      setErrorMessage(error.response?.data?.message || "Could not load notifications.");
    } finally {
      setLoading(false);
    }
  }

  function togglePanel() {
    setOpen((current) => {
      const next = !current;
      if (next) void loadPage(1, true);
      return next;
    });
  }

  async function markRead(item) {
    if (Number(item.is_read) === 1) return;
    try {
      await axios.patch(`/api/notifications/${item.id}/read`);
      setItems((current) =>
        current.map((entry) => (entry.id === item.id ? { ...entry, is_read: 1 } : entry)),
      );
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (error) {
      setErrorMessage(error.response?.data?.message || "Could not mark this notification as read.");
    }
  }

  async function markAllRead() {
    setErrorMessage("");
    try {
      await axios.patch("/api/notifications/read-all");
      setItems((current) => current.map((entry) => ({ ...entry, is_read: 1 })));
      setUnreadCount(0);
    } catch (error) {
      setErrorMessage(error.response?.data?.message || "Could not mark notifications as read.");
    }
  }

  const buttonLabel = unreadCount > 0
    ? `Notifications, ${unreadCount} unread`
    : "Notifications";

  return (
    <div className="notifications" ref={rootRef}>
      <button
        type="button"
        className="notifications-button"
        aria-label={buttonLabel}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={togglePanel}
      >
        <span aria-hidden="true">Notifications</span>
        {unreadCount > 0 && (
          <span className="notifications-count" aria-hidden="true">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <section className="notifications-panel" id={panelId} aria-label="Notifications">
          <div className="notifications-panel-header">
            <h2>Notifications</h2>
            <button
              type="button"
              className="notifications-mark-all"
              onClick={markAllRead}
              disabled={unreadCount === 0}
            >
              Mark all read
            </button>
          </div>

          {errorMessage && <p className="notifications-error" role="alert">{errorMessage}</p>}
          {loading && items.length === 0 && <p className="notifications-empty">Loading notifications...</p>}
          {!loading && items.length === 0 && !errorMessage && (
            <p className="notifications-empty">You have no notifications.</p>
          )}

          {items.length > 0 && (
            <ul className="notifications-list">
              {items.map((item) => {
                const unread = Number(item.is_read) !== 1;
                const className = unread ? "notification-item unread" : "notification-item";
                const body = (
                  <>
                    {unread ? <strong>{item.title}</strong> : <span className="notification-title">{item.title}</span>}
                    <span>{item.message}</span>
                    <time dateTime={item.created_at}>{formatTimestamp(item.created_at)}</time>
                  </>
                );

                return (
                  <li key={item.id}>
                    {item.link ? (
                      <Link to={item.link} className={className} onClick={() => { void markRead(item); }}>
                        {body}
                      </Link>
                    ) : (
                      <button type="button" className={className} onClick={() => { void markRead(item); }}>
                        {body}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {hasMore && (
            <button
              type="button"
              className="notifications-more"
              onClick={() => { void loadPage(page + 1, false); }}
              disabled={loading}
            >
              {loading ? "Loading..." : "Load more"}
            </button>
          )}
        </section>
      )}
    </div>
  );
}

export default Notifications;
