'use client';

export function BreakdownDetailDialog({ breakdown, onClose }: any) {
  if (!breakdown) return null;

  return (
    <div>
      <h2>{breakdown.issue.jiraId}: {breakdown.issue.title}</h2>
      <button onClick={onClose}>Close</button>
    </div>
  );
}