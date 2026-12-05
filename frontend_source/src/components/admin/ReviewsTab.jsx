import React from 'react';
import { Trash2 } from 'lucide-react';

export default function ReviewsTab({
  reviews,
  handleDeleteReview
}) {
  return (
          <div className="bg-cine-surface border border-cine-border rounded-2xl overflow-x-auto shadow-xl">
            <table className="w-full text-left text-xs md:text-sm">
              <thead className="bg-white/5 text-cine-muted uppercase text-[11px] font-bold border-b border-cine-border">
                <tr>
                  <th className="p-4">User</th>
                  <th className="p-4">Rating</th>
                  <th className="p-4">Comment</th>
                  <th className="p-4">Date</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cine-border/50 font-medium">
                {reviews.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="p-8 text-center text-cine-muted">No reviews submitted yet.</td>
                  </tr>
                ) : (
                  reviews.map((r) => (
                    <tr key={r._id} className="hover:bg-white/5 transition-colors">
                      <td className="p-4 font-bold text-white flex items-center gap-2">
                        <img src={r.user?.avatar || '/uploads/images/avatars/avatar-1.svg'} className="w-7 h-7 rounded-full" />
                        <span>{r.user?.name || 'Anonymous'}</span>
                      </td>
                      <td className="p-4 text-amber-400 font-bold">★ {r.rating}/10</td>
                      <td className="p-4 text-slate-300 max-w-md">{r.comment}</td>
                      <td className="p-4 text-cine-muted text-xs">{new Date(r.createdAt).toLocaleDateString()}</td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => handleDeleteReview(r._id)}
                          className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
  );
}
