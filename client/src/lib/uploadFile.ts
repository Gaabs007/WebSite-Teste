import { cn } from "@/lib/utils";

export type UploadedFileRef = {
  id: number;
  url: string;
  originalName?: string | null;
};

/**
 * Converts common YouTube watch/share URLs into embeddable iframe URLs.
 */
export function toYoutubeEmbedUrl(url: string): string {
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.replace(/^www\./, "");

    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      if (id) return `https://www.youtube.com/embed/${id}`;
    }

    if (host === "youtube.com" || host === "m.youtube.com") {
      if (parsed.pathname.startsWith("/embed/")) {
        return `https://www.youtube.com${parsed.pathname}`;
      }
      const id = parsed.searchParams.get("v");
      if (id) return `https://www.youtube.com/embed/${id}`;
      const shorts = parsed.pathname.match(/^\/shorts\/([^/]+)/);
      if (shorts?.[1]) return `https://www.youtube.com/embed/${shorts[1]}`;
    }
  } catch {
    // keep original
  }
  return url.trim();
}

export function isYoutubeUrl(url: string): boolean {
  try {
    const host = new URL(url.trim()).hostname.replace(/^www\./, "");
    return (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtu.be"
    );
  } catch {
    return false;
  }
}

type PresignResult = {
  key: string;
  uploadUrl: string;
};

type ConfirmResult = {
  id: number;
  url: string;
  originalName: string | null;
};

type UploadDeps = {
  createUploadUrl: (input: {
    originalName: string;
    mimeType: string;
    folder?: string;
  }) => Promise<PresignResult>;
  confirmUpload: (input: {
    key: string;
    originalName: string;
    mimeType: string;
    sizeBytes?: number;
  }) => Promise<ConfirmResult>;
};

export async function uploadBrowserFile(
  file: File,
  deps: UploadDeps,
  folder?: string
): Promise<UploadedFileRef> {
  const mimeType = file.type || "application/octet-stream";

  const presign = await deps.createUploadUrl({
    originalName: file.name,
    mimeType,
    folder,
  });

  const putResponse = await fetch(presign.uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": mimeType,
    },
    body: file,
  });

  if (!putResponse.ok) {
    const detail = await putResponse.text().catch(() => putResponse.statusText);
    throw new Error(
      `Falha no upload para o storage (${putResponse.status}): ${detail}`
    );
  }

  const saved = await deps.confirmUpload({
    key: presign.key,
    originalName: file.name,
    mimeType,
    sizeBytes: file.size,
  });

  return {
    id: saved.id,
    url: saved.url,
    originalName: saved.originalName,
  };
}

export async function uploadBrowserFiles(
  files: File[],
  deps: UploadDeps,
  folder?: string
): Promise<UploadedFileRef[]> {
  const uploaded: UploadedFileRef[] = [];
  for (const file of files) {
    uploaded.push(await uploadBrowserFile(file, deps, folder));
  }
  return uploaded;
}

export function fileListPreviewClassName(active: boolean) {
  return cn(
    "flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-8 text-center transition-colors",
    active
      ? "border-primary bg-primary/5"
      : "border-border bg-foreground/[0.02] hover:border-primary/40"
  );
}
