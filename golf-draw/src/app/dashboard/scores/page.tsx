'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { scoreSchema } from '@/lib/validations';
import { formatDate } from '@/lib/utils';
import { Target, Plus, Pencil, Trash2, AlertCircle } from 'lucide-react';
import type { GolfScore } from '@/lib/types';

export default function ScoresPage() {
  const supabase = createClient();
  const [scores, setScores] = useState<GolfScore[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formScore, setFormScore] = useState('');
  const [formDate, setFormDate] = useState('');
  const [error, setError] = useState('');

  const fetchScores = async () => {
    const { data } = await supabase
      .from('golf_scores')
      .select('*')
      .order('played_date', { ascending: false });
    setScores(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchScores(); }, []);

  const resetForm = () => {
    setFormScore('');
    setFormDate('');
    setEditingId(null);
    setShowForm(false);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const parsed = scoreSchema.safeParse({
      score: parseInt(formScore),
      played_date: formDate,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }

    setSaving(true);

    if (editingId) {
      const { error: updateError } = await supabase
        .from('golf_scores')
        .update({ score: parsed.data.score, played_date: parsed.data.played_date })
        .eq('id', editingId);

      if (updateError) {
        setError(updateError.message);
        setSaving(false);
        return;
      }
    } else {
      // Check for duplicate date
      const existing = scores.find(s => s.played_date === formDate);
      if (existing) {
        setError('You already have a score for this date. Edit or delete it instead.');
        setSaving(false);
        return;
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setError('Not authenticated');
        setSaving(false);
        return;
      }

      const { error: insertError } = await supabase
        .from('golf_scores')
        .insert({ user_id: user.id, score: parsed.data.score, played_date: parsed.data.played_date });

      if (insertError) {
        setError(insertError.message);
        setSaving(false);
        return;
      }
    }

    setSaving(false);
    resetForm();
    fetchScores();
  };

  const handleEdit = (score: GolfScore) => {
    setEditingId(score.id);
    setFormScore(score.score.toString());
    setFormDate(score.played_date);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('golf_scores').delete().eq('id', id);
    if (!error) fetchScores();
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Scores</h1>
          <p className="text-slate-500 mt-1">
            Enter your last 5 Stableford scores (1-45). They&apos;re your draw numbers.
          </p>
        </div>
        {!showForm && scores.length < 5 && (
          <Button onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Score
          </Button>
        )}
      </div>

      {/* Info Banner */}
      <div className="flex items-start gap-3 rounded-xl bg-blue-50 border border-blue-200 p-4">
        <AlertCircle className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
        <div className="text-sm text-blue-700">
          <p className="font-medium">How scores work</p>
          <p className="mt-0.5">
            Only your latest 5 scores are kept. When you add a 6th, the oldest is replaced automatically.
            One score per date — duplicates aren&apos;t allowed.
          </p>
        </div>
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <Card>
          <CardTitle className="mb-4">
            {editingId ? 'Edit Score' : 'Add New Score'}
          </CardTitle>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                id="score"
                label="Stableford Score"
                type="number"
                min={1}
                max={45}
                placeholder="e.g. 32"
                value={formScore}
                onChange={(e) => setFormScore(e.target.value)}
                required
              />
              <Input
                id="date"
                label="Date Played"
                type="date"
                value={formDate}
                onChange={(e) => setFormDate(e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                required
              />
            </div>
            {error && (
              <div className="rounded-lg bg-red-50 border border-red-200 p-3">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}
            <div className="flex gap-3">
              <Button type="submit" loading={saving}>
                {editingId ? 'Update Score' : 'Save Score'}
              </Button>
              <Button type="button" variant="ghost" onClick={resetForm}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Scores List */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <CardTitle>Your Scores ({scores.length}/5)</CardTitle>
          <Badge variant={scores.length === 5 ? 'success' : 'warning'}>
            {scores.length === 5 ? 'Draw Ready' : `${5 - scores.length} more needed`}
          </Badge>
        </div>

        {loading ? (
          <div className="py-12 text-center text-slate-500">Loading...</div>
        ) : scores.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {scores.map((score, index) => (
              <div key={score.id} className="flex items-center justify-between py-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center">
                    <span className="text-lg font-bold text-white">{score.score}</span>
                  </div>
                  <div>
                    <p className="font-medium text-slate-900">
                      Score #{index + 1}: {score.score} points
                    </p>
                    <p className="text-sm text-slate-500">{formatDate(score.played_date)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleEdit(score)}
                    className="p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                    aria-label="Edit score"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(score.id)}
                    className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                    aria-label="Delete score"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <Target className="h-16 w-16 text-slate-200 mx-auto mb-4" />
            <p className="text-slate-500 mb-2">No scores yet</p>
            <p className="text-sm text-slate-400">
              Add your first Stableford score to enter the monthly draw.
            </p>
          </div>
        )}
      </Card>
    </div>
  );
}
