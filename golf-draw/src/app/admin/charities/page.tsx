'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Heart, Plus, Pencil, Trash2, Star, X } from 'lucide-react';
import type { Charity } from '@/lib/types';

export default function AdminCharitiesPage() {
  const supabase = createClient();
  const [charities, setCharities] = useState<Charity[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [form, setForm] = useState({
    name: '',
    slug: '',
    description: '',
    short_description: '',
    website_url: '',
    is_featured: false,
    is_active: true,
  });

  useEffect(() => { fetchCharities(); }, []);

  const fetchCharities = async () => {
    const { data } = await supabase
      .from('charities')
      .select('*')
      .order('name');
    setCharities((data as any) || []);
    setLoading(false);
  };

  const resetForm = () => {
    setForm({ name: '', slug: '', description: '', short_description: '', website_url: '', is_featured: false, is_active: true });
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (charity: Charity) => {
    setForm({
      name: charity.name,
      slug: charity.slug,
      description: charity.description || '',
      short_description: charity.short_description || '',
      website_url: charity.website_url || '',
      is_featured: charity.is_featured,
      is_active: charity.is_active,
    });
    setEditingId(charity.id);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    if (editingId) {
      await supabase.from('charities').update(form).eq('id', editingId);
    } else {
      await supabase.from('charities').insert(form);
    }

    setSaving(false);
    resetForm();
    fetchCharities();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this charity? This cannot be undone.')) return;
    await supabase.from('charities').delete().eq('id', id);
    fetchCharities();
  };

  const generateSlug = (name: string) => {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Charity Management</h1>
          <p className="text-slate-500 mt-1">{charities.length} charities</p>
        </div>
        {!showForm && (
          <Button onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Charity
          </Button>
        )}
      </div>

      {/* Form */}
      {showForm && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <CardTitle>{editingId ? 'Edit Charity' : 'Add New Charity'}</CardTitle>
            <button onClick={resetForm} className="text-slate-400 hover:text-slate-600">
              <X className="h-5 w-5" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                id="name"
                label="Charity Name"
                value={form.name}
                onChange={(e) => {
                  setForm({ ...form, name: e.target.value, slug: generateSlug(e.target.value) });
                }}
                required
              />
              <Input
                id="slug"
                label="Slug"
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                required
              />
            </div>
            <Input
              id="short_desc"
              label="Short Description (max 200 chars)"
              value={form.short_description}
              onChange={(e) => setForm({ ...form, short_description: e.target.value })}
              maxLength={200}
            />
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={4}
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <Input
              id="website"
              label="Website URL"
              type="url"
              value={form.website_url}
              onChange={(e) => setForm({ ...form, website_url: e.target.value })}
              placeholder="https://..."
            />
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                  className="rounded accent-amber-500"
                />
                <span className="text-sm text-slate-700">Featured</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  className="rounded accent-emerald-500"
                />
                <span className="text-sm text-slate-700">Active</span>
              </label>
            </div>
            <div className="flex gap-3">
              <Button type="submit" loading={saving}>
                {editingId ? 'Update' : 'Create'} Charity
              </Button>
              <Button type="button" variant="ghost" onClick={resetForm}>Cancel</Button>
            </div>
          </form>
        </Card>
      )}

      {/* Charities Table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-3 px-4 font-medium text-slate-500">Charity</th>
                <th className="text-left py-3 px-4 font-medium text-slate-500">Status</th>
                <th className="text-left py-3 px-4 font-medium text-slate-500">Featured</th>
                <th className="text-right py-3 px-4 font-medium text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-slate-500">Loading...</td>
                </tr>
              ) : charities.length > 0 ? (
                charities.map(charity => (
                  <tr key={charity.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-rose-100 flex items-center justify-center shrink-0">
                          <Heart className="h-4 w-4 text-rose-500" />
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">{charity.name}</p>
                          <p className="text-xs text-slate-400">{charity.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={charity.is_active ? 'success' : 'danger'}>
                        {charity.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      {charity.is_featured && (
                        <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => handleEdit(charity)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(charity.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-slate-500">
                    No charities yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
