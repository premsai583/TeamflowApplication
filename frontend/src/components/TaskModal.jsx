import React, { useEffect, useState } from 'react';
import { api } from '../api.js';

const NEXT_STATUSES = {
  todo: ['in_progress', 'blocked'],
  in_progress: ['in_review', 'blocked', 'todo'],
  in_review: ['done', 'in_progress', 'blocked'],
  blocked: ['todo', 'in_progress'],
  done: [],
};

export default function TaskModal({ taskId, onClose, onChanged }) {

  const [data, setData] = useState(null);
  const [warnings, setWarnings] = useState([]);
  const [commentBody, setCommentBody] = useState('');
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);

  const [editing, setEditing] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');

  const [reviewComment, setReviewComment] = useState('');

  async function load() {
    try {
      const result = await api.getTask(taskId);

      setData(result);

      setTitle(result.task.title || '');
      setDescription(result.task.description || '');
      setPriority(result.task.priority || 'medium');
      setDueDate(result.task.due_date || result.task.dueDate || '');

    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, [taskId]);

  async function saveTask() {

    if (!title.trim()) {
      setError("Title is required");
      return;
    }

    try {

      await api.updateTask(taskId,{
        title,
        description,
        priority,
        dueDate
      });

      setEditing(false);

      await load();

      onChanged?.();

    } catch(err){
      setError(err.message);
    }

  }

  async function uploadFile(e){

      const file=e.target.files[0];

      if(!file) return;

      try{

          setUploading(true);

          await api.uploadTaskFile(taskId,file);

          await load();

      }catch(err){

          setError(err.message);

      }finally{

          setUploading(false);

          e.target.value='';

      }

  }

  async function changeStatus(status){

      try{

          const result=await api.updateTaskStatus(taskId,status);

          setWarnings(result.warnings||[]);

          await load();

          onChanged?.();

      }catch(err){

          setError(err.message);

      }

  }

  async function postComment(){

      if(!commentBody.trim()) return;

      try{

          await api.addTaskComment(taskId,commentBody);

          setCommentBody('');

          await load();

      }catch(err){

          setError(err.message);

      }

  }

  async function approveTask(){

      if(!reviewComment.trim()){

          alert("Please enter review comment");

          return;

      }

      try{

          await api.reviewTask(
              taskId,
              "approved",
              reviewComment
          );

          setReviewComment('');

          await load();

          onChanged?.();

      }catch(err){

          setError(err.message);

      }

  }

  async function rejectTask(){

      if(!reviewComment.trim()){

          alert("Please enter review comment");

          return;

      }

      try{

          await api.reviewTask(
              taskId,
              "rejected",
              reviewComment
          );

          setReviewComment('');

          await load();

          onChanged?.();

      }catch(err){

          setError(err.message);

      }

  }

  async function deleteTask(){

      const ok=window.confirm("Delete this task?");

      if(!ok) return;

      try{

          await api.deleteTask(taskId);

          onChanged?.();

          onClose();

      }catch(err){

          setError(err.message);

      }

  }

  if(!data) return null;

  const {
      task,
      comments=[],
      relations=[],
      attachments=[],
      reviews=[]
  }=data;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
          {editing ? (
            <input
              style={{ flex: 1, fontSize: 20, fontWeight: 'bold' }}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Task title"
            />
          ) : (
            <h3 style={{ marginTop: 0 }}>{task.title}</h3>
          )}

          <div style={{ display: 'flex', gap: 8 }}>
            {!editing && (
              <button className="secondary" onClick={() => setEditing(true)}>
                Edit Task
              </button>
            )}

            <button className="danger" onClick={deleteTask}>
              Delete Task
            </button>

            <button className="secondary" onClick={onClose}>
              Close
            </button>
          </div>
        </div>

        {editing ? (
          <div style={{ marginBottom: 14 }}>
            <textarea
              style={{ width: '100%', minHeight: 80, marginBottom: 8 }}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description"
            />

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>

              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />

              <button onClick={saveTask}>Save Changes</button>

              <button className="secondary" onClick={() => setEditing(false)}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <p style={{ color: 'var(--text-muted)' }}>
            {task.description || 'No description.'}
          </p>
        )}

        <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
          <span className={`priority-badge priority-${task.priority}`}>
            {task.priority}
          </span>

          <span style={{ fontSize: 13 }}>
            Status: <strong>{task.status?.replace('_', ' ')}</strong>
          </span>

          {(task.due_date || task.dueDate) && (
            <span style={{ fontSize: 13 }}>
              Due: {task.due_date || task.dueDate}
            </span>
          )}
        </div>

        {warnings.map((w, i) => (
          <div key={i} className="warning-banner">
            ⚠ {w.message}
          </div>
        ))}

        {error && (
          <div className="warning-banner" style={{ borderColor: 'var(--danger)' }}>
            {error}
          </div>
        )}

        <div style={{ marginBottom: 14 }}>
          {(NEXT_STATUSES[task.status] || []).map((s) => (
            <button
              key={s}
              className="secondary"
              style={{ marginRight: 6 }}
              onClick={() => changeStatus(s)}
            >
              Move to {s.replace('_', ' ')}
            </button>
          ))}

          {(NEXT_STATUSES[task.status] || []).length === 0 && (
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Terminal status — no further transitions.
            </span>
          )}
        </div>

        {task.status === 'in_review' && (
          <div className="card" style={{ marginBottom: 14 }}>
            <h4 style={{ marginTop: 0 }}>Review Workflow</h4>

            <textarea
              style={{ width: '100%', minHeight: 70, marginBottom: 8 }}
              placeholder="Enter review comment"
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
            />

            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={approveTask}>
                Approve Task
              </button>

              <button className="danger" onClick={rejectTask}>
                Reject Task
              </button>
            </div>
          </div>
        )}

        <div style={{ marginBottom: 14 }}>
          <strong style={{ fontSize: 13 }}>Review History</strong>

          {reviews.length === 0 && (
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              No reviews yet.
            </p>
          )}

          {reviews.map((r) => (
            <div
              key={r.id}
              style={{
                fontSize: 13,
                marginTop: 6,
                borderBottom: '1px solid var(--border)',
                paddingBottom: 6,
              }}
            >
              <strong>{r.decision}</strong>
              <div>{r.comment}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>
                Reviewer ID: {r.reviewerId || r.reviewer_id}
              </div>
            </div>
          ))}
        </div>
        <div style={{ marginBottom: 14 }}>
          <strong style={{ fontSize: 13 }}>Attachments</strong>

          <div style={{ marginTop: 8 }}>
            <input type="file" onChange={uploadFile} />
            {uploading && (
              <span style={{ fontSize: 13, marginLeft: 8 }}>
                Uploading...
              </span>
            )}
          </div>

          {attachments.length === 0 && (
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              No files uploaded yet.
            </p>
          )}

          {attachments.map((a) => (
            <div key={a.id} style={{ fontSize: 13, marginTop: 6 }}>
              📎 {a.fileName}
            </div>
          ))}
        </div>

        {relations.length > 0 && (
          <div style={{ marginBottom: 14 }}>
            <strong style={{ fontSize: 13 }}>Dependencies</strong>

            <ul style={{ fontSize: 13 }}>
              {relations.map((r) => (
                <li key={r.id}>
                  {r.task_id === task.id
                    ? r.relation_type
                    : `depended on by (${r.relation_type})`}{' '}
                  — {r.related_task_id === task.id ? r.task_id : r.related_task_id}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <strong style={{ fontSize: 13 }}>Comments</strong>

          <div style={{ maxHeight: 160, overflowY: 'auto', margin: '8px 0' }}>
            {comments.length === 0 && (
              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                No comments yet.
              </p>
            )}

            {comments.map((c) => (
              <div
                key={c.id}
                style={{
                  fontSize: 13,
                  marginBottom: 6,
                  borderBottom: '1px solid var(--border)',
                  paddingBottom: 6,
                }}
              >
                {c.body}
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <input
              style={{ flex: 1 }}
              placeholder="Add a comment (@mention a teammate)"
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && postComment()}
            />

            <button onClick={postComment}>Post</button>
          </div>
        </div>

      </div>
    </div>
  );
}