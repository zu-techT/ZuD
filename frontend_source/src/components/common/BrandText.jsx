import React from 'react';

export default function BrandText({ name = 'Dramora', className = '' }) {
  const brand = (name && typeof name === 'string' && name.trim()) ? name.trim() : 'Dramora';

  if (brand.includes(' ')) {
    const parts = brand.split(/\s+/);
    const first = parts.slice(0, -1).join(' ');
    const last = parts[parts.length - 1];
    return (
      <span className={className}>
        {first} <span className="text-brand-primary bg-gradient-to-r from-sky-400 to-amber-400 bg-clip-text text-transparent font-extrabold">{last}</span>
      </span>
    );
  }

  const match = brand.match(/^([A-Z][a-z0-9]+)([A-Z].*)$/);
  if (match) {
    return (
      <span className={className}>
        {match[1]}<span className="text-brand-primary bg-gradient-to-r from-sky-400 to-amber-400 bg-clip-text text-transparent font-extrabold">{match[2]}</span>
      </span>
    );
  }

  if (brand.toLowerCase() === 'dramora') {
    return (
      <span className={className}>
        {brand.slice(0, 4)}<span className="text-brand-primary bg-gradient-to-r from-sky-400 to-amber-400 bg-clip-text text-transparent font-extrabold">{brand.slice(4)}</span>
      </span>
    );
  }

  return <span className={className}>{brand}</span>;
}
