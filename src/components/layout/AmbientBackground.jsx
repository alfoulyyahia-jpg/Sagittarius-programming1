import React from 'react';

const TOKENS = ['{ }', '</>', '=>', '01', '##', '::', '[]', '( )'];

export default function AmbientBackground() {
  return (
    <div className="ambient-layer" aria-hidden="true">
      <span className="ambient-aurora" />
      <span className="ambient-grid" />
      <span className="ambient-blob ambient-blob--1" />
      <span className="ambient-blob ambient-blob--2" />
      <span className="ambient-blob ambient-blob--3" />
      <span className="ambient-blob ambient-blob--4" />
      <span className="ambient-ring ambient-ring--1" />
      <span className="ambient-ring ambient-ring--2" />
      <span className="ambient-ring ambient-ring--3" />
      {TOKENS.map((token, i) => (
        <span key={token} className={`ambient-token ambient-token--${i + 1}`}>
          {token}
        </span>
      ))}
    </div>
  );
}