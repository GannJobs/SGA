import { api } from "@/services/Api";

const MIME_TO_EXT: Record<string, string> = {
  "application/pdf": ".pdf",
  "application/zip": ".zip",
  "application/x-zip-compressed": ".zip",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/gif": ".gif",
  "image/webp": ".webp",
  "image/svg+xml": ".svg",
  "text/plain": ".txt",
  "text/csv": ".csv",
  "application/msword": ".doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
  "application/vnd.ms-excel": ".xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
};

function readResponseHeader(headers: unknown, name: string): string | undefined {
  if (headers == null) return undefined;
  const h = headers as Record<string, unknown> & { get?: (key: string) => unknown };
  if (typeof h.get === "function") {
    const v = h.get(name) ?? h.get(name.toLowerCase());
    if (v != null && v !== "") return String(v);
  }
  for (const key of Object.keys(h)) {
    if (key.toLowerCase() === name.toLowerCase()) {
      const v = (h as Record<string, unknown>)[key];
      if (v != null && typeof v === "string") return v;
    }
  }
  return undefined;
}

export function parseFilenameFromContentDisposition(cd: string | undefined): string | undefined {
  if (!cd) return undefined;
  const utf8 = /filename\*=(?:UTF-8''|utf-8'')([^;\s]+)/i.exec(cd);
  if (utf8?.[1]) {
    try {
      return decodeURIComponent(utf8[1].trim().replace(/^["']|["']$/g, ""));
    } catch {
      return utf8[1].trim();
    }
  }
  const quoted = /filename\s*=\s*"([^"]+)"/i.exec(cd);
  if (quoted?.[1]) return quoted[1].trim();
  const plain = /filename\s*=\s*([^;\s]+)/i.exec(cd);
  if (plain?.[1]) return plain[1].replace(/^["']|["']$/g, "");
  return undefined;
}

export function ensureFilenameExtension(name: string, mime: string): string {
  const trimmed = (name || "").trim() || "arquivo";
  if (/\.[a-z0-9]{2,8}$/i.test(trimmed)) return trimmed;
  const baseMime = mime.split(";")[0].trim().toLowerCase();
  const ext = MIME_TO_EXT[baseMime];
  return ext ? `${trimmed}${ext}` : trimmed;
}

export function composeAnexoLabel(
  anexo: { nome?: string; arquivo?: string },
  fallback: string
): string {
  const nome = (anexo.nome || fallback).trim();
  if (/\.[a-z0-9]{2,8}$/i.test(nome)) return nome;
  const path = anexo.arquivo;
  if (typeof path === "string" && path.length > 0) {
    const file = path.split("/").filter(Boolean).pop() || "";
    const dot = file.lastIndexOf(".");
    if (dot > 0 && dot < file.length - 1) {
      const ext = file.slice(dot).toLowerCase();
      if (ext.length >= 3 && ext.length <= 8) return `${nome}${ext}`;
    }
  }
  return nome;
}

export type ArquivoBlobMeta = {
  blob: Blob;
  mime: string;
  suggestedFileName?: string;
};

export async function getArquivoBlobFromReferenceId(referenceId: string): Promise<ArquivoBlobMeta> {
  const id = referenceId?.trim();
  if (!id) {
    throw new Error("reference_id é obrigatório");
  }

  const response = await api.get<Blob>("/api/arquivo/", {
    params: { reference_id: id },
    responseType: "blob",
  });

  const contentTypeRaw = readResponseHeader(response.headers, "content-type");
  const mime =
    contentTypeRaw?.split(";")[0]?.trim() ||
    response.data.type ||
    "application/octet-stream";
  const cd = readResponseHeader(response.headers, "content-disposition");
  const suggestedFileName = parseFilenameFromContentDisposition(cd);

  const body = response.data.type === mime ? response.data : new Blob([response.data], { type: mime });
  const finalMime = body.type || mime;

  return {
    blob: body,
    mime: finalMime,
    suggestedFileName,
  };
}

export async function getImageFromS3(referenceId: string): Promise<Blob> {
  const { blob } = await getArquivoBlobFromReferenceId(referenceId);
  return blob;
}

export async function getImageObjectUrlFromS3(referenceId: string): Promise<string> {
  const { blob } = await getArquivoBlobFromReferenceId(referenceId);
  return URL.createObjectURL(blob);
}

export async function previewUrlFromAnexo(
  value: unknown,
  baseUrl: string
): Promise<string | null> {
  if (value == null) return null;

  if (typeof value === "string" && value) {
    if (value.startsWith("http://") || value.startsWith("https://")) return value;
    return `${baseUrl}${value}`;
  }

  if (typeof value === "object" && value !== null) {
    const o = value as { reference_id?: string; arquivo?: string };
    const id = String(o.reference_id ?? "").trim();

    if (id && process.env.NEXT_PUBLIC_S3_ENABLED !== "true") {
      if (typeof o.arquivo === "string" && o.arquivo) {
        return await previewUrlFromAnexo(o.arquivo, baseUrl);
      }
      return null;
    }
    if (id) {
      try {
        return await getImageObjectUrlFromS3(id);
      } catch {
        return null;
      }
    }
    if (typeof o.arquivo === "string" && o.arquivo) {
      return await previewUrlFromAnexo(o.arquivo, baseUrl);
    }
  }

  return null;
}

export async function openArquivoFromBackend(value: unknown, baseUrl: string): Promise<void> {
  const url = await previewUrlFromAnexo(value, baseUrl);
  if (!url) return;
  window.open(url, "_blank", "noopener,noreferrer");
  if (url.startsWith("blob:")) {
    setTimeout(() => URL.revokeObjectURL(url), 90_000);
  }
}

export async function downloadArquivoFromBackend(
  value: unknown,
  fileName: string,
  baseUrl: string
): Promise<boolean> {
  if (value != null && typeof value === "object") {
    const o = value as { reference_id?: string; nome?: string; arquivo?: string };
    const id = String(o.reference_id ?? "").trim();
    if (id) {
      try {
        const { blob, mime, suggestedFileName } = await getArquivoBlobFromReferenceId(id);
        const base =
          suggestedFileName ||
          (fileName && fileName.trim()) ||
          (o.nome && o.nome.trim()) ||
          "arquivo";
        const finalName = ensureFilenameExtension(base, blob.type || mime);
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = finalName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(blobUrl);
        return true;
      } catch {
        return false;
      }
    }
  }

  const url = await previewUrlFromAnexo(value, baseUrl);
  if (!url) return false;

  if (url.startsWith("blob:")) {
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return true;
  }

  try {
    const response = await fetch(url);
    const blob = await response.blob();
    const dlName = ensureFilenameExtension(fileName, blob.type || "application/octet-stream");
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = dlName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(blobUrl);
    return true;
  } catch {
    return false;
  }
}