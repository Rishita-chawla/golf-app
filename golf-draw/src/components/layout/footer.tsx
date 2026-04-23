import Link from 'next/link';
import { Heart } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-1">
            <Link href="/" className="flex items-center gap-2 mb-4">
              <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                <span className="text-white font-bold text-sm">G</span>
              </div>
              <span className="text-xl font-bold text-slate-900">
                Golf<span className="text-emerald-600">Draw</span>
              </span>
            </Link>
            <p className="text-sm text-slate-500">
              Play golf. Win prizes. Support charity.
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="text-sm font-semibold text-slate-900 mb-3">Platform</h4>
            <ul className="space-y-2">
              <li><Link href="/how-it-works" className="text-sm text-slate-500 hover:text-slate-700">How It Works</Link></li>
              <li><Link href="/charities" className="text-sm text-slate-500 hover:text-slate-700">Charities</Link></li>
              <li><Link href="/signup" className="text-sm text-slate-500 hover:text-slate-700">Subscribe</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900 mb-3">Support</h4>
            <ul className="space-y-2">
              <li><Link href="/faq" className="text-sm text-slate-500 hover:text-slate-700">FAQ</Link></li>
              <li><Link href="/contact" className="text-sm text-slate-500 hover:text-slate-700">Contact Us</Link></li>
              <li><Link href="/terms" className="text-sm text-slate-500 hover:text-slate-700">Terms</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900 mb-3">Legal</h4>
            <ul className="space-y-2">
              <li><Link href="/privacy" className="text-sm text-slate-500 hover:text-slate-700">Privacy Policy</Link></li>
              <li><Link href="/terms" className="text-sm text-slate-500 hover:text-slate-700">Terms of Service</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-sm text-slate-500">
            &copy; {new Date().getFullYear()} GolfDraw. All rights reserved.
          </p>
          <p className="text-sm text-slate-500 flex items-center gap-1">
            Made with <Heart className="h-3.5 w-3.5 text-red-500 fill-red-500" /> for charity
          </p>
        </div>
      </div>
    </footer>
  );
}
