import React, { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState('');

  async function load() {
    try {
      const data = await api.listNotifications();
      setNotifications(data.notifications || []);
      setError('');
    } catch (err) {
      setError(err.message);
      setNotifications([]);
    }
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 15000);
    return () => clearInterval(interval);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  async function openPanel() {
    setOpen((o) => !o);
    await load();
  }

  async function markRead(id) {
    try {
      await api.markNotificationRead(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div style={{ position: 'relative' }}>
      <button className="secondary" onClick={openPanel} style={{ position: 'relative' }}>
        🔔 {unreadCount > 0 && <span className="badge-dot">{unreadCount}</span>}
      </button>

      {open && (
        <div className="notif-panel card">
          {error && <p style={{ color: 'red', fontSize: 13 }}>{error}</p>}

          {notifications.length === 0 && !error && (
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              No notifications yet.
            </p>
          )}

          {notifications.map((n) => (
            <div
              key={n.id}
              className={`notif-item ${n.read ? '' : 'unread'}`}
              onClick={() => markRead(n.id)}
              style={{ cursor: 'pointer' }}
            >
              <strong>{n.title}</strong>
              <div>{n.message}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {n.channel} · {n.status} · {n.created_at ? new Date(n.created_at).toLocaleString() : ''}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}