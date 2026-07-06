
import React, { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function Reports({ projectId }) {
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  async function loadReport() {
    try {
      const data = await api.getReport(projectId);
      setReport(data);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    if (projectId) loadReport();
  }, [projectId]);

  if (error) {
    return <div className="warning-banner">{error}</div>;
  }

  if (!report) {
    return <p>Loading reports...</p>;
  }

  return (
    <div>
      <h2>Project Reports</h2>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        <div className="card">
          <h3>Total Tasks</h3>
          <h2>{report.totalTasks}</h2>
        </div>

        <div className="card">
          <h3>Completed</h3>
          <h2>{report.completedTasks}</h2>
        </div>

        <div className="card">
          <h3>Pending</h3>
          <h2>{report.pendingTasks}</h2>
        </div>

        <div className="card">
          <h3>Overdue</h3>
          <h2>{report.overdueTasks}</h2>
        </div>
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        <h3>Completion Rate</h3>
        <h1>{report.completionRate}%</h1>
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        <h3>Priority Report</h3>

        <table>
          <thead>
            <tr>
              <th>Priority</th>
              <th>Count</th>
            </tr>
          </thead>

          <tbody>
            <tr>
              <td>Low</td>
              <td>{report.priority.low}</td>
            </tr>
            <tr>
              <td>Medium</td>
              <td>{report.priority.medium}</td>
            </tr>
            <tr>
              <td>High</td>
              <td>{report.priority.high}</td>
            </tr>
            <tr>
              <td>Urgent</td>
              <td>{report.priority.urgent}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="card" style={{ marginTop: 20 }}>
        <h3>Simple Summary</h3>

        <p>Total tasks in this project: <strong>{report.totalTasks}</strong></p>
        <p>Completed tasks: <strong>{report.completedTasks}</strong></p>
        <p>Pending tasks: <strong>{report.pendingTasks}</strong></p>
        <p>Overdue tasks: <strong>{report.overdueTasks}</strong></p>
      </div>
    </div>
  );
}

