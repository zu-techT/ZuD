import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Save,
  Plus,
  Trash2,
  ExternalLink,
  Eye,
  FileCode,
  ShieldCheck,
  HelpCircle,
  Mail
} from 'lucide-react';
import { toast } from 'react-hot-toast';

const DEFAULT_PAGES = [
  {
    title: 'Terms of Service',
    slug: 'terms',
    status: 'published',
    content: 'Welcome to our platform. By accessing or using our streaming services, you agree to comply with our Terms of Service.'
  },
  {
    title: 'Privacy Policy',
    slug: 'privacy',
    status: 'published',
    content: 'We value your privacy and are committed to safeguarding your personal data in accordance with international standards.'
  },
  {
    title: 'DMCA Copyright Policy',
    slug: 'dmca',
    status: 'published',
    content: 'We respect intellectual property rights and respond promptly to verified DMCA takedown requests.'
  },
  {
    title: 'About Us',
    slug: 'about',
    status: 'published',
    content: 'Dramora is a next-generation high definition video streaming platform designed for movie and series enthusiasts.'
  },
  {
    title: 'Contact Us',
    slug: 'contact',
    status: 'published',
    content: 'Need assistance or have feedback? Reach out to our dedicated 24/7 support team.'
  }
];

export default function PagesTab({ settings, setSettings, handleSaveSettings }) {
  const pages = (settings?.customPages && settings.customPages.length > 0)
    ? settings.customPages
    : DEFAULT_PAGES;

  const [activePageIndex, setActivePageIndex] = useState(0);
  const activePage = pages[activePageIndex] || pages[0];

  const handleUpdatePageField = (field, value) => {
    const updated = [...pages];
    updated[activePageIndex] = { ...updated[activePageIndex], [field]: value };
    setSettings({ ...settings, customPages: updated });
  };

  const handleCreateNewPage = () => {
    const newPage = {
      title: 'New Custom Page',
      slug: 'page-' + Date.now().toString().slice(-4),
      status: 'published',
      content: 'Write your page content here in standard markdown or text...'
    };
    const updated = [...pages, newPage];
    setSettings({ ...settings, customPages: updated });
    setActivePageIndex(updated.length - 1);
    toast.success('New page created! Edit title, slug, and content below.');
  };

  const handleDeletePage = (index) => {
    if (pages.length <= 1) {
      toast.error('You must keep at least one page');
      return;
    }
    const pageToDelete = pages[index];
    if (!window.confirm('Are you sure you want to delete page "' + pageToDelete.title + '"?')) {
      return;
    }

    const updated = pages.filter((_, i) => i !== index);
    setSettings({ ...settings, customPages: updated });
    setActivePageIndex(Math.max(0, index - 1));
    toast.success('Page "' + pageToDelete.title + '" deleted');
  };

  const getPageIcon = (slug) => {
    if (slug.includes('privacy')) return ShieldCheck;
    if (slug.includes('terms') || slug.includes('dmca')) return FileText;
    if (slug.includes('about')) return HelpCircle;
    if (slug.includes('contact')) return Mail;
    return FileCode;
  };

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-cine-surface border border-cine-border rounded-2xl p-6 shadow-xl">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <FileText className="w-5 h-5 text-cine-red" />
            <h2 className="text-xl font-black text-white">Custom Pages & Legal CMS</h2>
            <span className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
              {pages.length} Pages Configured
            </span>
          </div>
          <p className="text-xs text-cine-muted">
            Create, edit, and publish platform policies, terms of service, DMCA disclaimers, and custom pages.
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={handleCreateNewPage}
            className="p-2.5 bg-white/5 hover:bg-white/10 text-white border border-cine-border rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5 text-cine-red" />
            <span>New Page</span>
          </button>
          <button
            type="button"
            onClick={handleSaveSettings}
            className="flex items-center justify-center gap-2 bg-cine-red hover:bg-red-700 text-white font-bold px-6 py-2.5 rounded-xl text-xs transition-all shadow-lg glow-sapphire cursor-pointer flex-1 sm:flex-initial"
          >
            <Save className="w-4 h-4" /> Save All Pages
          </button>
        </div>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Sidebar: Pages List */}
        <div className="lg:col-span-4 space-y-2">
          <span className="text-[11px] font-extrabold uppercase text-cine-muted tracking-wider px-1">
            Site Pages ({pages.length})
          </span>
          <div className="bg-cine-surface border border-cine-border rounded-2xl p-2 space-y-1 shadow-lg">
            {pages.map((p, idx) => {
              const Icon = getPageIcon(p.slug || '');
              const isSelected = activePageIndex === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActivePageIndex(idx)}
                  className={'w-full flex items-center justify-between p-3 rounded-xl transition-all text-left cursor-pointer ' + (
                    isSelected
                      ? 'bg-cine-red text-white shadow-md glow-sapphire'
                      : 'hover:bg-white/5 text-slate-300 hover:text-white'
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon className={'w-4 h-4 shrink-0 ' + (isSelected ? 'text-white' : 'text-cine-muted')} />
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{p.title || 'Untitled Page'}</p>
                      <p className={'text-[10px] truncate font-mono ' + (isSelected ? 'text-white/80' : 'text-cine-muted')}>
                        /{p.slug}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 ml-2">
                    <span className={'text-[10px] font-bold px-2 py-0.5 rounded-full ' + (
                      p.status === 'draft'
                        ? 'bg-amber-500/20 text-amber-300'
                        : isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-emerald-500/15 text-emerald-400'
                    )}>
                      {p.status === 'draft' ? 'Draft' : 'Live'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Area: Page Editor */}
        <div className="lg:col-span-8 bg-cine-surface border border-cine-border rounded-2xl p-6 shadow-xl space-y-5">
          {activePage ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cine-border pb-4">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    Editing: <span className="text-cine-red font-black">{activePage.title}</span>
                  </h3>
                  <p className="text-xs text-cine-muted">
                    URL Slug: <code className="text-cyan-400 font-mono font-bold">/{activePage.slug}</code>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    to={'/' + activePage.slug}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-bold border border-cine-border transition-all"
                  >
                    <Eye className="w-3.5 h-3.5 text-cyan-400" /> Preview Page <ExternalLink className="w-3 h-3 text-cine-muted" />
                  </Link>

                  {pages.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeletePage(activePageIndex)}
                      className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white transition-all cursor-pointer"
                      title="Delete this page"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="block text-[11px] font-extrabold uppercase text-cine-muted tracking-wider">
                    Page Title *
                  </label>
                  <input
                    type="text"
                    value={activePage.title || ''}
                    onChange={(e) => handleUpdatePageField('title', e.target.value)}
                    className="w-full bg-black/40 border border-cine-border rounded-xl px-4 py-2.5 text-xs text-white outline-none focus:border-cine-red font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-extrabold uppercase text-cine-muted tracking-wider">
                    Publish Status
                  </label>
                  <select
                    value={activePage.status || 'published'}
                    onChange={(e) => handleUpdatePageField('status', e.target.value)}
                    className="w-full bg-black/40 border border-cine-border rounded-xl px-4 py-2.5 text-xs text-white outline-none focus:border-cine-red font-bold"
                  >
                    <option value="published">Published (Live)</option>
                    <option value="draft">Draft (Hidden)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-extrabold uppercase text-cine-muted tracking-wider">
                  Page URL Slug *
                </label>
                <div className="flex items-center gap-2">
                  <span className="bg-black/60 border border-cine-border rounded-xl px-3 py-2.5 text-xs text-cine-muted font-mono select-none">
                    {window.location.origin}/
                  </span>
                  <input
                    type="text"
                    value={activePage.slug || ''}
                    onChange={(e) => handleUpdatePageField('slug', e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
                    className="flex-1 bg-black/40 border border-cine-border rounded-xl px-4 py-2.5 text-xs text-cyan-300 font-mono outline-none focus:border-cyan-400 font-bold"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] font-extrabold uppercase text-cine-muted tracking-wider">
                    Page Body Content & Text
                  </label>
                  <span className="text-[10px] text-cine-muted">Supports Markdown & Plain Text</span>
                </div>
                <textarea
                  rows={14}
                  value={activePage.content || ''}
                  onChange={(e) => handleUpdatePageField('content', e.target.value)}
                  placeholder="Enter page content here..."
                  className="w-full bg-black/40 border border-cine-border rounded-xl p-4 text-xs text-slate-200 leading-relaxed outline-none focus:border-cine-red font-mono"
                />
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  className="flex items-center gap-2 bg-cine-red hover:bg-red-700 text-white font-bold px-6 py-2.5 rounded-xl text-xs transition-all shadow-lg glow-sapphire cursor-pointer"
                >
                  <Save className="w-4 h-4" /> Save Changes
                </button>
              </div>
            </>
          ) : (
            <div className="p-8 text-center text-cine-muted">
              Select or create a page to edit.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
