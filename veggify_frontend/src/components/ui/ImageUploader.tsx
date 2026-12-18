import { useEffect, useMemo } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { toast } from 'sonner';

type Props = {
  existing: string[];
  files: File[];
  onExistingChange: (urls: string[]) => void;
  onFilesChange: (files: File[]) => void;
  max?: number;
  label?: string;
};

const MAX_SIZE_MB = 5;

export function ImageUploader({ existing, files, onExistingChange, onFilesChange, max = 5, label = 'Images' }: Props) {
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => {
    previews.forEach((url) => URL.revokeObjectURL(url));
  }, [previews]);
  const remaining = max - existing.length - files.length;

  const add = (list: FileList | null) => {
    if (!list) return;
    const valid = Array.from(list).filter((f) => {
      if (!f.type.startsWith('image/')) return toast.error(`${f.name} is not an image`), false;
      if (f.size > MAX_SIZE_MB * 1024 * 1024) return toast.error(`${f.name} is larger than ${MAX_SIZE_MB}MB`), false;
      return true;
    });
    onFilesChange([...files, ...valid.slice(0, remaining)]);
  };

  const tile = 'relative aspect-square overflow-hidden rounded-2xl';
  const RemoveBtn = ({ onClick }: { onClick: () => void }) => (
    <button type="button" onClick={onClick} className="absolute top-1.5 right-1.5 grid h-7 w-7 place-items-center rounded-full bg-forest-950/70 text-white" aria-label="Remove image">
      <X className="h-3.5 w-3.5" />
    </button>
  );

  return (
    <div>
      <p className="label">{label} <span className="font-normal text-forest-900/45">({existing.length + files.length}/{max})</span></p>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {existing.map((url) => (
          <div key={url} className={tile}><img src={url} alt="" className="h-full w-full object-cover" />
            <RemoveBtn onClick={() => onExistingChange(existing.filter((u) => u !== url))} /></div>
        ))}
        {previews.map((src, i) => (
          <div key={src} className={tile}><img src={src} alt="" className="h-full w-full object-cover" />
            <RemoveBtn onClick={() => onFilesChange(files.filter((_, j) => j !== i))} /></div>
        ))}
        {remaining > 0 && (
          <label className={`${tile} flex cursor-pointer flex-col items-center justify-center gap-1 border-2 border-dashed border-forest-900/15 bg-white/60 text-forest-700 transition hover:border-lime-500 hover:bg-lime-50`}>
            <ImagePlus className="h-6 w-6" />
            <span className="text-xs font-semibold">Add</span>
            <input type="file" accept="image/*" multiple={max > 1} className="sr-only" onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
          </label>
        )}
      </div>
    </div>
  );
}
