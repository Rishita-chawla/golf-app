'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Trophy, Upload, Clock, CheckCircle, XCircle, DollarSign } from 'lucide-react';
import type { Winner } from '@/lib/types';

export default function WinningsPage() {
  const supabase = createClient();
  const [winners, setWinners] = useState<Winner[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<string | null>(null);

  useEffect(() => {
    fetchWinnings();
  }, []);

  const fetchWinnings = async () => {
    const { data } = await supabase
      .from('winners')
      .select('*, draw:draws(*)')
      .order('created_at', { ascending: false });
    setWinners((data as any) || []);
    setLoading(false);
  };

  const uploadProof = async (winnerId: string, file: File) => {
    setUploading(winnerId);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const filePath = `${user.id}/${winnerId}-${file.name}`;
    const { error: uploadError } = await supabase.storage
      .from('winner-proofs')
      .upload(filePath, file);

    if (uploadError) {
      setUploading(null);
      return;
    }

    const { data: { publicUrl } } = supabase.storage
      .from('winner-proofs')
      .getPublicUrl(filePath);

    await supabase
      .from('winners')
      .update({ proof_image_url: publicUrl })
      .eq('id', winnerId);

    setUploading(null);
    fetchWinnings();
  };

  const totalWon = winners.reduce((sum, w) => sum + w.prize_amount_cents, 0);
  const paidOut = winners.filter(w => w.status === 'paid').reduce((sum, w) => sum + w.prize_amount_cents, 0);
  const pending = totalWon - paidOut;

  const statusIcon = (status: string) => {
    switch (status) {
      case 'pending_verification': return <Clock className="h-4 w-4 text-amber-500" />;
      case 'verified': return <CheckCircle className="h-4 w-4 text-blue-500" />;
      case 'rejected': return <XCircle className="h-4 w-4 text-red-500" />;
      case 'paid': return <DollarSign className="h-4 w-4 text-emerald-500" />;
      default: return null;
    }
  };

  const statusVariant = (status: string) => {
    switch (status) {
      case 'pending_verification': return 'warning' as const;
      case 'verified': return 'info' as const;
      case 'rejected': return 'danger' as const;
      case 'paid': return 'success' as const;
      default: return 'default' as const;
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Winnings</h1>
        <p className="text-slate-500 mt-1">Track your prize winnings and payment status.</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <Card>
          <p className="text-sm text-slate-500">Total Won</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{formatCurrency(totalWon)}</p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500">Paid Out</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{formatCurrency(paidOut)}</p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500">Pending</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{formatCurrency(pending)}</p>
        </Card>
      </div>

      {/* Winners List */}
      <Card>
        <CardTitle className="mb-4">Prize History</CardTitle>
        {loading ? (
          <div className="py-12 text-center text-slate-500">Loading...</div>
        ) : winners.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {winners.map(winner => (
              <div key={winner.id} className="py-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center">
                      <Trophy className="h-6 w-6 text-amber-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">
                        {winner.match_count}-Number Match
                      </p>
                      <p className="text-sm text-slate-500">
                        {winner.draw && new Date(winner.draw.draw_month).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
                      </p>
                      <p className="text-lg font-bold text-emerald-600 mt-1">
                        {formatCurrency(winner.prize_amount_cents)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right space-y-2">
                    <Badge variant={statusVariant(winner.status)}>
                      {statusIcon(winner.status)}
                      <span className="ml-1">{winner.status.replace('_', ' ')}</span>
                    </Badge>

                    {/* Upload proof button */}
                    {winner.status === 'pending_verification' && !winner.proof_image_url && (
                      <div>
                        <label className="cursor-pointer">
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) uploadProof(winner.id, file);
                            }}
                          />
                          <Button
                            size="sm"
                            variant="outline"
                            loading={uploading === winner.id}
                            className="mt-2"
                          >
                            <Upload className="h-3.5 w-3.5 mr-1" />
                            Upload Proof
                          </Button>
                        </label>
                      </div>
                    )}
                    {winner.proof_image_url && (
                      <p className="text-xs text-emerald-600">Proof uploaded ✓</p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <Trophy className="h-16 w-16 text-slate-200 mx-auto mb-4" />
            <p className="text-slate-500">No winnings yet</p>
            <p className="text-sm text-slate-400 mt-1">
              Keep entering your scores — the next draw could be yours!
            </p>
          </div>
        )}
      </Card>
    </div>
  );
}
