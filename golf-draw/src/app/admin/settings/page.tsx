import { Card, CardTitle } from '@/components/ui/card';
import { Settings } from 'lucide-react';

export default function AdminSettingsPage() {
  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Settings</h1>
        <p className="text-slate-500 mt-1">Platform configuration.</p>
      </div>

      <Card>
        <div className="flex items-center gap-3 mb-6">
          <Settings className="h-5 w-5 text-slate-400" />
          <CardTitle>Platform Settings</CardTitle>
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between py-3 border-b border-slate-100">
            <div>
              <p className="font-medium text-slate-900">Prize Pool Percentage</p>
              <p className="text-sm text-slate-500">% of subscription allocated to prize pool</p>
            </div>
            <span className="text-lg font-semibold text-slate-900">50%</span>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-slate-100">
            <div>
              <p className="font-medium text-slate-900">Min Charity Contribution</p>
              <p className="text-sm text-slate-500">Minimum % of subscription to charity</p>
            </div>
            <span className="text-lg font-semibold text-slate-900">10%</span>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-slate-100">
            <div>
              <p className="font-medium text-slate-900">5-Match Pool Share</p>
              <p className="text-sm text-slate-500">Jackpot — rolls over if unclaimed</p>
            </div>
            <span className="text-lg font-semibold text-amber-600">40%</span>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-slate-100">
            <div>
              <p className="font-medium text-slate-900">4-Match Pool Share</p>
              <p className="text-sm text-slate-500">Split among winners</p>
            </div>
            <span className="text-lg font-semibold text-slate-900">35%</span>
          </div>
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="font-medium text-slate-900">3-Match Pool Share</p>
              <p className="text-sm text-slate-500">Split among winners</p>
            </div>
            <span className="text-lg font-semibold text-slate-900">25%</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
