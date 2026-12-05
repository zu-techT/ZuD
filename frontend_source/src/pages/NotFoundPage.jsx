import React from 'react';
import { Link } from 'react-router-dom';
import { Home, AlertTriangle } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center text-center px-4">
      <div className="relative mb-8">
        <div className="absolute inset-0 bg-cine-red/20 blur-3xl rounded-full" />
        <h1 className="text-9xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-white/20 relative z-10 drop-shadow-2xl">
          404
        </h1>
      </div>
      <AlertTriangle className="w-12 h-12 text-cine-red mb-6 animate-pulse" />
      <h2 className="text-3xl font-bold mb-4">Page Not Found</h2>
      <p className="text-cine-muted max-w-md mx-auto mb-10 text-lg">
        The movie or page you are looking for might have been removed, had its name changed, or is temporarily unavailable.
      </p>
      
      <Link 
        to="/" 
        className="bg-cine-red hover:bg-red-700 text-white font-bold py-4 px-8 rounded-xl flex items-center gap-3 transition-all transform hover:scale-105 shadow-lg glow-sapphire"
      >
        <Home className="w-5 h-5" />
        Back to Home
      </Link>
    </div>
  );
}
