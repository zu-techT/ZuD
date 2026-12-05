import React, { useState } from 'react';
import { X, Copy, Check, Share2, MessageCircle, Send } from 'lucide-react';
import toast from 'react-hot-toast';

function FacebookIcon({ className = 'w-4 h-4' }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

function TwitterIcon({ className = 'w-4 h-4' }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 23.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export default function ShareModal({ isOpen, onClose, title, mediaType = 'Movie', posterUrl }) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;
  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';

  const shareText = `Watch "${title}" in 4K Ultra HD on Dramora! 🍿🎬`;

  const handleCopy = () => {
    navigator.clipboard.writeText(currentUrl);
    setCopied(true);
    toast.success('Link copied to clipboard!');
    setTimeout(() => setCopied(false), 2500);
  };

  const shareLinks = [
    {
      name: 'WhatsApp',
      color: 'bg-emerald-600 hover:bg-emerald-500',
      icon: MessageCircle,
      url: `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText + '\n' + currentUrl)}`,
    },
    {
      name: 'Telegram',
      color: 'bg-sky-500 hover:bg-sky-400',
      icon: Send,
      url: `https://t.me/share/url?url=${encodeURIComponent(currentUrl)}&text=${encodeURIComponent(shareText)}`,
    },
    {
      name: 'Facebook',
      color: 'bg-blue-600 hover:bg-blue-500',
      icon: FacebookIcon,
      url: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(currentUrl)}`,
    },
    {
      name: 'X (Twitter)',
      color: 'bg-zinc-800 hover:bg-zinc-700',
      icon: TwitterIcon,
      url: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(currentUrl)}`,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-cine-surface border border-cine-border rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-6 relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-cine-muted hover:text-white p-2 rounded-xl hover:bg-white/5 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="space-y-1 pr-8">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-cine-red uppercase tracking-wider">
            <Share2 className="w-3.5 h-3.5" />
            <span>Share {mediaType}</span>
          </div>
          <h3 className="text-xl font-black text-white tracking-tight">
            Share with Friends
          </h3>
          <p className="text-xs text-cine-muted truncate max-w-xs">
            {title}
          </p>
        </div>

        {/* Mini Preview Card */}
        <div className="flex items-center gap-3.5 bg-black/40 border border-white/5 p-3 rounded-2xl">
          {posterUrl && (
            <img
              src={posterUrl}
              alt={title}
              className="w-12 h-16 object-cover rounded-xl shadow-md shrink-0 border border-white/10"
            />
          )}
          <div className="min-w-0 flex-1">
            <h4 className="text-xs font-bold text-white truncate">{title}</h4>
            <span className="text-[11px] text-cine-accent font-semibold block">{mediaType} • 4K UHD</span>
            <span className="text-[10px] text-cine-muted truncate block">{currentUrl}</span>
          </div>
        </div>

        {/* Social Share Buttons */}
        <div className="grid grid-cols-2 gap-2.5">
          {shareLinks.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.name}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl text-white font-bold text-xs transition-all shadow-md ${item.color}`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.name}</span>
              </a>
            );
          })}
        </div>

        {/* Direct Link Copy Box */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-300">Direct Link</label>
          <div className="flex items-center gap-2 bg-black/60 border border-cine-border rounded-xl p-1.5 pl-3.5">
            <input
              type="text"
              readOnly
              value={currentUrl}
              className="bg-transparent text-xs text-slate-300 w-full focus:outline-none truncate"
            />
            <button
              type="button"
              onClick={handleCopy}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer ${
                copied
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
