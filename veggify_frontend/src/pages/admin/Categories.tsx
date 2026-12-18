import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { LayoutGrid, Pencil, Plus, Sprout, Trash2 } from 'lucide-react';
import { useConfirm } from '@/context/ConfirmContext';
import { useApiMutation } from '@/hooks/useApiMutation';
import { adminService } from '@/services/admin';
import { catalogService } from '@/services/catalog';
import { toFormData } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Display';
import { Input } from '@/components/ui/Field';
import { EmptyState, QueryState } from '@/components/ui/Feedback';
import { ImageUploader } from '@/components/ui/ImageUploader';
import { Modal } from '@/components/ui/Modal';
import type { Category } from '@/types';

function CategoryDialog({ category, onClose }: { category: Category | 'new' | null; onClose: () => void }) {
  const editing = category && category !== 'new' ? category : null;
  const [name, setName] = useState('');
  const [existing, setExisting] = useState<string[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  useEffect(() => { setName(editing?.name ?? ''); setExisting(editing?.image ? [editing.image] : []); setFiles([]); }, [category]);

  const save = useApiMutation(() => {
    const fd = toFormData({ name: name.trim(), removeImage: !existing.length && !files.length }, { image: files[0] });
    return editing ? adminService.updateCategory(editing._id, fd) : adminService.createCategory(fd);
  }, { success: editing ? 'Category updated' : 'Category added', invalidate: [['categories']], onSuccess: onClose });

  return (
    <Modal open={!!category} onClose={onClose} title={editing ? 'Edit category' : 'New category'}>
      <div className="space-y-4">
        <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Leafy greens" />
        <ImageUploader existing={existing} files={files} onExistingChange={setExisting} onFilesChange={setFiles} max={1} label="Category image" />
        <Button className="w-full" disabled={name.trim().length < 2} loading={save.isPending} onClick={() => save.mutate(undefined)}>Save category</Button>
      </div>
    </Modal>
  );
}

export default function AdminCategories() {
  const confirm = useConfirm();
  const [active, setActive] = useState<Category | 'new' | null>(null);
  const query = useQuery({ queryKey: ['categories'], queryFn: catalogService.categories });
  const remove = useApiMutation(adminService.deleteCategory, { success: 'Category deleted', invalidate: [['categories']] });

  const onDelete = async (c: Category) => {
    if (await confirm({ title: `Delete ${c.name}?`, message: 'Categories that still contain products cannot be deleted.', confirmText: 'Delete', danger: true })) remove.mutate(c._id);
  };

  return (
    <>
      <PageHeader title="Categories" description="Organise the marketplace catalogue." actions={<Button onClick={() => setActive('new')}><Plus className="h-4 w-4" />Add category</Button>} />
      <QueryState query={query}>
        {(list) => list.length === 0 ? <EmptyState icon={<LayoutGrid className="h-7 w-7" />} title="No categories yet" /> : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
            {list.map((c) => (
              <div key={c._id} className="card group overflow-hidden p-2">
                <div className="aspect-[4/3] overflow-hidden rounded-[1.25rem] bg-gradient-to-br from-lime-100 to-forest-100">
                  {c.image ? <img src={c.image} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : <Sprout className="m-auto mt-10 h-10 w-10 text-forest-600" />}
                </div>
                <div className="flex items-center gap-1 px-2 pt-3 pb-1">
                  <div className="min-w-0 flex-1"><p className="truncate font-semibold">{c.name}</p><p className="text-xs text-forest-900/50">{c.productCount ?? 0} products</p></div>
                  <button onClick={() => setActive(c)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-forest-900/5" aria-label="Edit"><Pencil className="h-3.5 w-3.5" /></button>
                  <button onClick={() => onDelete(c)} className="grid h-8 w-8 place-items-center rounded-full text-red-600 hover:bg-red-50" aria-label="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </QueryState>
      <CategoryDialog category={active} onClose={() => setActive(null)} />
    </>
  );
}
