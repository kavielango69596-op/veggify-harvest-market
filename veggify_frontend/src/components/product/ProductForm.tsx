import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { toast } from 'sonner';
import { catalogService } from '@/services/catalog';
import { UNITS } from '@/lib/constants';
import { dateKey, toFormData } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Input, Switch, Textarea } from '@/components/ui/Field';
import { DatePicker, Select } from '@/components/ui/Pickers';
import { ImageUploader } from '@/components/ui/ImageUploader';
import type { Product, Unit } from '@/types';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter a product name'),
  description: z.string().trim().min(20, 'Describe the product in at least 20 characters'),
  category: z.string().min(1, 'Choose a category'),
  price: z.number({ error: 'Enter a price' }).positive('Price must be greater than 0'),
  discountPercent: z.number({ error: 'Enter 0 for no discount' }).min(0).max(90, 'Max discount is 90%'),
  unit: z.enum(UNITS.map((u) => u.value) as [Unit, ...Unit[]]),
  stock: z.number({ error: 'Enter available stock' }).min(0, 'Stock cannot be negative'),
  harvestDate: z.string().min(1, 'Pick the harvest date'),
  isOrganic: z.boolean(),
  isSeasonal: z.boolean(),
  isAvailable: z.boolean(),
});
type Values = z.infer<typeof schema>;

type Props = { initial?: Product; submitLabel: string; onSubmit: (data: FormData) => Promise<unknown> };

/** Shared by farmer (create/edit) and admin (edit) — images are sent as multipart for Cloudinary upload. */
export function ProductForm({ initial, submitLabel, onSubmit }: Props) {
  const { data: categories = [] } = useQuery({ queryKey: ['categories'], queryFn: catalogService.categories });
  const [existing, setExisting] = useState(initial?.images ?? []);
  const [files, setFiles] = useState<File[]>([]);
  const { register, control, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initial?.name ?? '', description: initial?.description ?? '', category: initial?.category._id ?? '',
      price: initial?.price, discountPercent: initial?.discountPercent ?? 0, unit: initial?.unit ?? 'kg', stock: initial?.stock,
      harvestDate: initial?.harvestDate.slice(0, 10) ?? '', isOrganic: initial?.isOrganic ?? false,
      isSeasonal: initial?.isSeasonal ?? false, isAvailable: initial?.isAvailable ?? true,
    },
  });

  const submit = handleSubmit(async (values) => {
    if (existing.length + files.length === 0) return void toast.error('Add at least one product image');
    await onSubmit(toFormData({ ...values, existingImages: existing }, { images: files }));
  });

  const num = { valueAsNumber: true } as const;
  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="card space-y-5 p-5 sm:p-7">
        <ImageUploader existing={existing} files={files} onExistingChange={setExisting} onFilesChange={setFiles} label="Product images" />
        <Input label="Product name" placeholder="e.g. Country tomatoes" error={errors.name?.message} {...register('name')} />
        <Textarea label="Description" placeholder="How it's grown, taste, best uses…" error={errors.description?.message} {...register('description')} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Controller control={control} name="category" render={({ field }) => (
            <Select label="Category" placeholder="Select category" options={categories.map((c) => ({ value: c._id, label: c.name }))} error={errors.category?.message} {...field} />
          )} />
          <Controller control={control} name="harvestDate" render={({ field }) => (
            <DatePicker label="Harvest date" max={dateKey(new Date())} error={errors.harvestDate?.message} {...field} />
          )} />
        </div>
      </div>
      <div className="space-y-6">
        <div className="card space-y-5 p-5 sm:p-6">
          <h3 className="text-xl font-semibold">Pricing & stock</h3>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Price (₹)" type="number" step="0.01" error={errors.price?.message} {...register('price', num)} />
            <Input label="Discount %" type="number" error={errors.discountPercent?.message} {...register('discountPercent', num)} />
            <Controller control={control} name="unit" render={({ field }) => <Select label="Unit" options={UNITS} {...field} />} />
            <Input label="Stock" type="number" step="0.01" error={errors.stock?.message} {...register('stock', num)} />
          </div>
        </div>
        <div className="card space-y-3 p-5 sm:p-6">
          <Switch label="Organic" description="Grown without synthetic chemicals" {...register('isOrganic')} />
          <Switch label="Seasonal" description="Feature in seasonal picks" {...register('isSeasonal')} />
          <Switch label="Available for sale" description="Hide without deleting" {...register('isAvailable')} />
        </div>
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>{submitLabel}</Button>
      </div>
    </form>
  );
}
