import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import {
  fileListPreviewClassName,
  uploadBrowserFile,
  uploadBrowserFiles,
  type UploadedFileRef,
} from "@/lib/uploadFile";
import { FileIcon, Loader2, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

type FileUploadFieldProps = {
  label: string;
  accept?: string;
  multiple?: boolean;
  folder?: string;
  required?: boolean;
  value: UploadedFileRef[];
  onChange: (files: UploadedFileRef[]) => void;
  hint?: string;
};

function isImageRef(file: UploadedFileRef) {
  return (
    /\.(png|jpe?g|gif|webp)(\?|$)/i.test(file.url) ||
    /\/image\//i.test(file.url) ||
    Boolean(file.originalName?.match(/\.(png|jpe?g|gif|webp)$/i))
  );
}

export function FileUploadField({
  label,
  accept,
  multiple = false,
  folder,
  required = false,
  value,
  onChange,
  hint,
}: FileUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const createUploadUrl = trpc.files.createUploadUrl.useMutation();
  const confirmUpload = trpc.files.confirmUpload.useMutation();

  const uploadFiles = async (selected: File[]) => {
    if (selected.length === 0) return;

    setUploading(true);
    try {
      const deps = {
        createUploadUrl: createUploadUrl.mutateAsync,
        confirmUpload: confirmUpload.mutateAsync,
      };

      const uploaded = multiple
        ? await uploadBrowserFiles(selected, deps, folder)
        : [await uploadBrowserFile(selected[0], deps, folder)];

      onChange(multiple ? [...value, ...uploaded] : uploaded);
      toast.success(
        uploaded.length === 1
          ? "Arquivo enviado com sucesso"
          : `${uploaded.length} arquivos enviados`
      );
    } catch (error) {
      console.error(error);
      toast.error(
        error instanceof Error ? error.message : "Erro ao enviar arquivo"
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    await uploadFiles(selected);
  };

  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setDragging(false);
    if (uploading) return;

    const selected = Array.from(event.dataTransfer.files ?? []);
    await uploadFiles(selected);
  };

  const removeAt = (index: number) => {
    onChange(value.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-sm font-medium">{label}</label>
        {required && value.length === 0 && (
          <span className="text-xs text-destructive">Obrigatório</span>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={handleSelect}
      />

      <div
        role="button"
        tabIndex={0}
        aria-label={label}
        className={fileListPreviewClassName(dragging || uploading)}
        onClick={() => !uploading && inputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragEnter={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          setDragging(false);
        }}
        onDrop={handleDrop}
      >
        {uploading ? (
          <>
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm font-medium">Enviando arquivo(s)…</p>
          </>
        ) : (
          <>
            <Upload className="h-8 w-8 text-foreground/40" />
            <div className="space-y-1">
              <p className="text-sm font-medium">
                Arraste e solte aqui, ou clique para selecionar
              </p>
              <p className="text-xs text-foreground/60">
                {multiple
                  ? "Você pode enviar vários arquivos de uma vez"
                  : "Um arquivo por vez"}
              </p>
            </div>
            <Button type="button" variant="outline" size="sm" className="mt-1">
              Selecionar arquivo{multiple ? "s" : ""}
            </Button>
          </>
        )}
      </div>

      {hint ? <p className="text-xs text-foreground/60">{hint}</p> : null}

      {value.length > 0 && (
        <ul className="space-y-2 rounded-md border border-border p-2">
          {value.map((file, index) => (
            <li
              key={`${file.id}-${index}`}
              className="flex items-center gap-3 rounded bg-foreground/5 p-2"
            >
              {isImageRef(file) ? (
                <img
                  src={file.url}
                  alt={file.originalName || "preview"}
                  className="h-12 w-12 rounded object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded bg-foreground/10">
                  <FileIcon className="h-5 w-5 text-foreground/50" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {file.originalName || `Arquivo #${file.id}`}
                </p>
                <a
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="truncate text-xs text-primary underline"
                  onClick={(event) => event.stopPropagation()}
                >
                  Ver arquivo
                </a>
              </div>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={(event) => {
                  event.stopPropagation();
                  removeAt(index);
                }}
                aria-label="Remover arquivo"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
