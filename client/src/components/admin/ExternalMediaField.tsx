import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import {
  isYoutubeUrl,
  toYoutubeEmbedUrl,
  type UploadedFileRef,
} from "@/lib/uploadFile";
import { Link2, Loader2, Trash2, Youtube } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

type ExternalMediaFieldProps = {
  label: string;
  required?: boolean;
  value: UploadedFileRef[];
  onChange: (files: UploadedFileRef[]) => void;
  /**
   * Today videos are referenced by URL (YouTube) and stored as `files` with
   * provider=external. Swap this component for `FileUploadField` when moving
   * heavy video binaries to S3.
   */
  providerHint?: "youtube";
  hint?: string;
  placeholder?: string;
};

/**
 * Registers an external media URL as a `files` row (same shape as uploads).
 * Keeps the domain model on file IDs while the binary lives on YouTube for now.
 */
export function ExternalMediaField({
  label,
  required = false,
  value,
  onChange,
  providerHint = "youtube",
  hint = "Por enquanto os vídeos ficam no YouTube; a referência já é salva como arquivo no sistema.",
  placeholder = "https://www.youtube.com/watch?v=…",
}: ExternalMediaFieldProps) {
  const [url, setUrl] = useState("");
  const registerExternal = trpc.files.registerExternal.useMutation();

  const handleAdd = async () => {
    const trimmed = url.trim();
    if (!trimmed) {
      toast.error("Informe a URL do vídeo");
      return;
    }

    if (providerHint === "youtube" && !isYoutubeUrl(trimmed)) {
      toast.error("Use uma URL válida do YouTube");
      return;
    }

    try {
      const embedUrl =
        providerHint === "youtube" ? toYoutubeEmbedUrl(trimmed) : trimmed;

      const saved = await registerExternal.mutateAsync({
        url: embedUrl,
        originalName:
          providerHint === "youtube" ? "YouTube video" : "External media",
        mimeType: "video/youtube",
      });

      onChange([
        {
          id: saved.id,
          url: saved.url,
          originalName: saved.originalName,
        },
      ]);
      setUrl("");
      toast.success("Vídeo vinculado com sucesso");
    } catch (error) {
      console.error(error);
      toast.error(
        error instanceof Error ? error.message : "Erro ao vincular vídeo"
      );
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-sm font-medium">{label}</label>
        {required && value.length === 0 && (
          <span className="text-xs text-destructive">Obrigatório</span>
        )}
      </div>

      {value.length === 0 ? (
        <div className="space-y-2 rounded-lg border border-dashed border-border p-4">
          <div className="mb-2 flex items-center gap-2 text-sm text-foreground/70">
            <Youtube className="h-4 w-4" />
            URL do YouTube
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              type="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder={placeholder}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void handleAdd();
                }
              }}
            />
            <Button
              type="button"
              variant="outline"
              disabled={registerExternal.isPending || !url.trim()}
              onClick={() => void handleAdd()}
            >
              {registerExternal.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Link2 className="mr-2 h-4 w-4" />
              )}
              Vincular
            </Button>
          </div>
        </div>
      ) : (
        <ul className="space-y-2 rounded-md border border-border p-2">
          {value.map((file) => (
            <li
              key={file.id}
              className="flex items-start gap-3 rounded bg-foreground/5 p-2"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Youtube className="h-4 w-4 shrink-0" />
                  <span className="truncate">
                    {file.originalName || "Vídeo externo"}
                  </span>
                </div>
                <div className="aspect-video w-full overflow-hidden rounded bg-black/5">
                  <iframe
                    src={file.url}
                    title={file.originalName || "preview"}
                    className="h-full w-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
                <a
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-primary underline break-all"
                >
                  {file.url}
                </a>
              </div>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => onChange([])}
                aria-label="Remover vídeo"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      {hint ? <p className="text-xs text-foreground/60">{hint}</p> : null}
    </div>
  );
}
