import { optimizeImageToFit } from "@/lib/storage/image-optimizer"
import { createClient } from "@/lib/supabase/client"

import { PROJECT_GALLERY } from "./constants"

const PROJECT_IMAGE_CONTEXT = "project-image"

/** Why a picked file cannot become a gallery photo, or `null` when it can. */
export function galleryFileError(file: Pick<File, "type" | "size">): string | null {
  if (!(PROJECT_GALLERY.acceptedTypes as readonly string[]).includes(file.type)) return "Povolené formáty: JPEG, PNG, WebP"
  if (file.size > PROJECT_GALLERY.maxFileBytes) return "Fotka může mít nejvýš 10 MB"
  return null
}

async function measure(file: File): Promise<{ width: number; height: number }> {
  const bitmap = await createImageBitmap(file)
  const size = { width: bitmap.width, height: bitmap.height }
  bitmap.close()
  return size
}

/**
 * Resizes a photo in the browser (whole picture, no crop), uploads it to storage through a
 * presigned URL and adds it to the project's gallery.
 */
export async function uploadProjectImage(file: File, projectId: string, profileId: string): Promise<void> {
  const optimized = await optimizeImageToFit(file, {
    maxEdge: PROJECT_GALLERY.maxEdge,
    quality: PROJECT_GALLERY.quality,
    format: PROJECT_GALLERY.format,
  })
  const { width, height } = await measure(optimized)

  const presign = await fetch("/api/storage/presign-upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      context: PROJECT_IMAGE_CONTEXT,
      entityId: projectId,
      contentType: optimized.type,
      fileSize: optimized.size,
    }),
  })
  if (!presign.ok) {
    const body = (await presign.json().catch(() => ({}))) as { error?: string }
    throw new Error(body.error ?? "Nepodařilo se připravit nahrání fotky")
  }
  const { data } = (await presign.json()) as { data: { url: string; key: string } }

  const upload = await fetch(data.url, {
    method: "PUT",
    body: optimized,
    headers: { "Content-Type": optimized.type },
  })
  if (!upload.ok) throw new Error("Fotku se nepodařilo nahrát")

  const { error } = await createClient()
    .from("project_images")
    .insert({ project_id: projectId, storage_key: data.key, width, height, created_by_profile_id: profileId })
  if (error) throw new Error("Fotku se nepodařilo uložit do galerie")
}

export async function deleteProjectImage(projectId: string, imageId: string): Promise<void> {
  const response = await fetch(`/api/projects/${projectId}/images/${imageId}`, { method: "DELETE" })
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { error?: string }
    throw new Error(body.error ?? "Fotku se nepodařilo smazat")
  }
}
