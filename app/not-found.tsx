import Link from "next/link";
import { Brain, ArrowLeft, Home, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#faf8f5] text-[#29231d] selection:bg-[#ede5d8] font-sans flex flex-col items-center justify-center p-6">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="w-16 h-16 rounded-3xl bg-[#29231d] text-[#faf8f5] mx-auto flex items-center justify-center shadow-lg">
          <Brain className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-[#8a7a68] px-3 py-1 rounded-full bg-[#f0eae1] border border-[#e2d8c9]">
            Error 404
          </span>
          <h1 className="font-serif text-3xl font-bold tracking-tight text-[#29231d] pt-2">
            Page Not Found
          </h1>
          <p className="text-sm text-[#615443] leading-relaxed">
            The page you are looking for may have been moved, renamed, or is temporarily unavailable.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2 justify-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#29231d] hover:bg-[#1a1612] text-[#faf8f5] text-sm font-semibold transition shadow-sm"
          >
            <Home className="w-4 h-4" />
            Return Home
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#ede5d8] hover:bg-[#e2d8c8] text-[#29231d] text-sm font-semibold transition border border-[#dcd3c3]"
          >
            <Compass className="w-4 h-4" />
            Go to Dashboard
          </Link>
        </div>

        <p className="text-xs text-[#8a7a68] pt-4">
          Need assistance? Neurovia supportive care is available 24/7.
        </p>
      </div>
    </div>
  );
}
