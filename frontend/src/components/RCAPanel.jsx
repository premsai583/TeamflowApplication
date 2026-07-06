import React, { useEffect, useState } from 'react';
import { api } from '../api.js';

const SECTION_LABELS = {
  timeline: 'Timeline',
  contributing_factors: 'Contributing Factors',
  corrective_actions: 'Corrective Actions',
  preventive_measures: 'Preventive Measures',
};

export default function RCAPanel({ projectId, currentUser }) {
  const [rcas, setRcas] = useState([]);
  const [selected, setSelected] = useState(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  async function loadList() {
    try {
      const data = await api.listRCAs(projectId);
      setRcas(data.rcas || []);
    } catch (err) {
      setError(err.message);
      setRcas([]);
    }
  }

  useEffect(() => {
    if (projectId) loadList();
  }, [projectId]);

  async function openRCA(id) {
    try {
      const data = await api.getRCA(id);
      setSelected({
        ...data.rca,
        sections: data.sections || [],
        reviewers: data.reviewers || [],
        reviews: data.reviews || [],
      });
      setCreating(false);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }

  async function saveSection(sectionType, content) {
    try {
      const data = await api.updateRCASection(selected.id, sectionType, content);
      setSelected({
        ...data.rca,
        sections: data.sections || selected.sections || [],
        reviewers: data.reviewers || selected.reviewers || [],
        reviews: data.reviews || selected.reviews || [],
      });
    } catch (err) {
      setError(err.message);
    }
  }

  async function submit() {
    try {
      const data = await api.submitRCA(selected.id);
      setSelected({
        ...data.rca,
        sections: data.sections || selected.sections || [],
        reviewers: data.reviewers || selected.reviewers || [],
        reviews: data.reviews || selected.reviews || [],
      });
      loadList();
    } catch (err) {
      setError(err.message);
    }
  }

  async function decide(decision) {
    const comment = prompt(`Comment for your ${decision} decision (required):`);
    if (!comment || !comment.trim()) return;

    try {
      const data = await api.submitReview(selected.id, decision, comment);
      setSelected({
        ...data.rca,
        sections: data.sections || selected.sections || [],
        reviewers: data.reviewers || selected.reviewers || [],
        reviews: data.reviews || selected.reviews || [],
      });
      loadList();
    } catch (err) {
      setError(err.message);
    }
  }

  const sections = selected?.sections || [];
  const reviewers = selected?.reviewers || [];
  const reviews = selected?.reviews || [];

  return (
    <div style={{ display: 'flex', gap: 20 }}>
      <div style={{ width: 260, flexShrink: 0 }}>
        <button style={{ marginBottom: 12, width: '100%' }} onClick={() => setCreating(true)}>
          + New RCA
        </button>

        {error && <div className="warning-banner" style={{ borderColor: 'var(--danger)' }}>{error}</div>}

        {rcas.map((r) => (
          <div key={r.id} className="card" style={{ marginBottom: 8, cursor: 'pointer' }} onClick={() => openRCA(r.id)}>
            <strong style={{ fontSize: 14 }}>{r.title}</strong>
            <div style={{ marginTop: 6 }}>
              <span className={`status-pill status-${r.status}`}>{r.status?.replace('_', ' ')}</span>
            </div>
          </div>
        ))}

        {rcas.length === 0 && <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No investigations yet.</p>}
      </div>

      <div style={{ flex: 1 }}>
        {creating && (
          <NewRCAForm
            projectId={projectId}
            onClose={() => setCreating(false)}
            onCreated={() => {
              setCreating(false);
              loadList();
            }}
          />
        )}

        {selected && !creating && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>{selected.title}</h3>
              <span className={`status-pill status-${selected.status}`}>{selected.status?.replace('_', ' ')}</span>
            </div>

            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Severity: {selected.severity}</p>

            {sections.map((s) => (
              <div className="rca-section" key={s.sectionType || s.section_type}>
                <label>{SECTION_LABELS[s.sectionType || s.section_type]}</label>
                <textarea
                  defaultValue={s.content}
                  disabled={selected.status === 'closed' || selected.status === 'in_review'}
                  onBlur={(e) => saveSection(s.sectionType || s.section_type, e.target.value)}
                />
              </div>
            ))}

            <div style={{ marginBottom: 14 }}>
              <strong style={{ fontSize: 13 }}>Reviewers</strong>

              {reviewers.length === 0 && (
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No reviewers assigned.</p>
              )}

              <ul style={{ fontSize: 13 }}>
                {reviewers.map((r) => {
                  const review = reviews.find((rv) => (rv.reviewerId || rv.reviewer_id) === r.id);
                  return (
                    <li key={r.id}>
                      {r.name} — {review ? <strong>{review.decision}</strong> : 'pending'}
                    </li>
                  );
                })}
              </ul>
            </div>

            {(selected.status === 'draft' || selected.status === 'changes_requested') && (
              <button onClick={submit}>Submit for review</button>
            )}

            {selected.status === 'in_review' &&
              currentUser &&
              reviewers.some((r) => r.id === currentUser.id) &&
              !reviews.some((rv) => (rv.reviewerId || rv.reviewer_id) === currentUser.id) && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => decide('approved')}>Approve</button>
                  <button className="danger" onClick={() => decide('rejected')}>Reject</button>
                </div>
              )}
          </div>
        )}

        {!selected && !creating && <p style={{ color: 'var(--text-muted)' }}>Select an investigation to view details.</p>}
      </div>
    </div>
  );
}

function NewRCAForm({ projectId, onClose, onCreated }) {
  const [title, setTitle] = useState('');
  const [severity, setSeverity] = useState('medium');
  const [members, setMembers] = useState([]);
  const [reviewerIds, setReviewerIds] = useState([]);
  const [loadingMembers, setLoadingMembers] = useState(true);

  useEffect(() => {
    async function loadMembers() {
      try {
        setLoadingMembers(true);
        const data = await api.listUsersForReview();
        setMembers(data.users || []);
      } catch (err) {
        console.log(err);
        setMembers([]);
      } finally {
        setLoadingMembers(false);
      }
    }

    loadMembers();
  }, []);

  function toggleReviewer(id) {
    setReviewerIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function submit(e) {
    e.preventDefault();

    if (!title.trim()) {
      alert('Enter RCA title');
      return;
    }

    if (reviewerIds.length === 0) {
      alert('Select at least one reviewer');
      return;
    }

    try {
      await api.createRCA(projectId, {
        title,
        severity,
        reviewerIds,
      });

      onCreated();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h3>New RCA</h3>

      <input
        placeholder="RCA Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        style={{ width: '100%', marginBottom: 15 }}
      />

      <select
        value={severity}
        onChange={(e) => setSeverity(e.target.value)}
        style={{ marginBottom: 20 }}
      >
        <option value="low">Low</option>
        <option value="medium">Medium</option>
        <option value="high">High</option>
        <option value="critical">Critical</option>
      </select>

      <h4>Select Reviewers</h4>

      {loadingMembers && <p>Loading reviewers...</p>}

      {!loadingMembers && members.length === 0 && (
        <p>No users found. Make sure backend is running and users exist.</p>
      )}

      {members.map((member) => (
        <div key={member.id} style={{ marginBottom: 8 }}>
          <label>
            <input
              type="checkbox"
              checked={reviewerIds.includes(member.id)}
              onChange={() => toggleReviewer(member.id)}
            />{' '}
            {member.name || member.email}
          </label>
        </div>
      ))}

      <div style={{ marginTop: 20 }}>
        <button type="button" className="secondary" onClick={onClose}>
          Cancel
        </button>

        <button type="submit" style={{ marginLeft: 10 }}>
          Create RCA
        </button>
      </div>
    </form>
  );
}