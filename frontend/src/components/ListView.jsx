import React, { useState, useMemo } from 'react';
import { getToken } from '../api.js';

export default function ListView({ tasks, projectId, onOpenTask, filters, setFilters }) {
  const [sortKey, setSortKey] = useState('due_date');

  const filteredAndSorted = useMemo(() => {
    let copy = [...tasks];

    if (filters.status) {
      copy = copy.filter((t) => t.status === filters.status);
    }

    if (filters.priority) {
      copy = copy.filter((t) => t.priority === filters.priority);
    }

    copy.sort((a, b) => {
      const av = a[sortKey] || '';
      const bv = b[sortKey] || '';
      return av < bv ? -1 : av > bv ? 1 : 0;
    });

    return copy;
  }, [tasks, filters, sortKey]);

  async function exportCSV() {
    const qs = new URLSearchParams(filters).toString();

    const res = await fetch(`/api/export/project/${projectId}/tasks.csv${qs ? `?${qs}` : ''}`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = 'tasks_export.csv';
    a.click();

    URL.revokeObjectURL(url);
  }

  const badgeStyle = (priority) => {
    const styles = {
      low: { background: '#dcfce7', color: '#166534' },
      medium: { background: '#fef3c7', color: '#92400e' },
      high: { background: '#fee2e2', color: '#991b1b' },
      urgent: { background: '#ede9fe', color: '#5b21b6' },
    };

    return {
      ...styles[priority],
      padding: '7px 14px',
      borderRadius: 999,
      fontSize: 12,
      fontWeight: 800,
      textTransform: 'capitalize',
    };
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <select
          value={filters.status || ''}
          onChange={(e) =>
            setFilters({ ...filters, status: e.target.value || undefined })
          }
          style={selectStyle}
        >
          <option value="">All statuses</option>
          <option value="todo">To Do</option>
          <option value="in_progress">In Progress</option>
          <option value="in_review">In Review</option>
          <option value="blocked">Blocked</option>
          <option value="done">Done</option>
        </select>

        <select
          value={filters.priority || ''}
          onChange={(e) =>
            setFilters({ ...filters, priority: e.target.value || undefined })
          }
          style={selectStyle}
        >
          <option value="">All priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>

        <select value={sortKey} onChange={(e) => setSortKey(e.target.value)} style={selectStyle}>
          <option value="due_date">Sort by due date</option>
          <option value="priority">Sort by priority</option>
          <option value="title">Sort by title</option>
          <option value="status">Sort by status</option>
        </select>

        <button onClick={exportCSV}>Export CSV</button>
      </div>

      <div style={tableBoxStyle}>
        <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0 12px' }}>
          <thead>
            <tr>
              <th style={thStyle}>Title</th>
              <th style={thStyle}>Status</th>
              <th style={thStyle}>Priority</th>
              <th style={thStyle}>Due date</th>
            </tr>
          </thead>

          <tbody>
            {filteredAndSorted.map((t) => (
              <tr
                key={t.id}
                onClick={() => onOpenTask(t.id)}
                style={rowStyle}
              >
                <td style={tdFirstStyle}>{t.title}</td>
                <td style={tdStyle}>{t.status?.replace('_', ' ')}</td>
                <td style={tdStyle}>
                  <span style={badgeStyle(t.priority)}>{t.priority}</span>
                </td>
                <td style={tdLastStyle}>{t.due_date || t.dueDate || '—'}</td>
              </tr>
            ))}

            {filteredAndSorted.length === 0 && (
              <tr>
                <td colSpan={4} style={{ textAlign: 'center', padding: 25, color: '#6b7280' }}>
                  No tasks match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const selectStyle = {
  border: '1px solid #e5e7eb',
  background: '#ffffff',
  color: '#111827',
  borderRadius: 14,
  padding: '12px 16px',
  fontWeight: 600,
  boxShadow: '0 6px 16px rgba(15, 23, 42, 0.08)',
};

const tableBoxStyle = {
  background: 'rgba(255,255,255,0.9)',
  borderRadius: 24,
  padding: 20,
  boxShadow: '0 18px 45px rgba(15, 23, 42, 0.12)',
  border: '1px solid #eef2ff',
};

const thStyle = {
  background: 'linear-gradient(135deg, #2563eb, #4f46e5)',
  color: 'white',
  padding: '16px 20px',
  fontSize: 15,
  fontWeight: 800,
  textAlign: 'left',
};

const rowStyle = {
  background: '#ffffff',
  boxShadow: '0 8px 22px rgba(15, 23, 42, 0.08)',
  cursor: 'pointer',
};

const tdStyle = {
  padding: '18px 20px',
  fontSize: 15,
  color: '#1f2937',
};

const tdFirstStyle = {
  ...tdStyle,
  fontWeight: 700,
  borderRadius: '16px 0 0 16px',
};

const tdLastStyle = {
  ...tdStyle,
  borderRadius: '0 16px 16px 0',
};