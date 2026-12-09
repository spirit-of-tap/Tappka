import { NextResponse } from "next/server"

import { PROJECT_MESSAGES } from "@/lib/projects/constants"
import { serverLogger } from "@/lib/server-logger"
import { deleteFile } from "@/lib/storage/service"
import { createClient } from "@/lib/supabase/server"

interface RouteContext {
  params: Promise<{ id: string; imageId: string }>
}

/**
 * DELETE /api/projects/[id]/images/[imageId] — removes a photo from the project's gallery.
 * The row is deleted with the caller's session (RLS: members, coaches, admins); only then is
 * the file removed from storage, which needs the service role.
 */
export async function DELETE(_request: Request, { params }: RouteContext) {
  const { id, imageId } = await params
  const supabase = await createClient()
  const { data: claims } = await supabase.auth.getClaims()
  if (!claims?.claims?.sub) return NextResponse.json({ error: "Neautorizováno" }, { status: 401 })

  const { data, error } = await supabase
    .from("project_images")
    .delete()
    .eq("id", imageId)
    .eq("project_id", id)
    .select("storage_key")
    .maybeSingle()

  if (error) {
    serverLogger.console.error("DELETE project image error:", error)
    return NextResponse.json({ error: PROJECT_MESSAGES.generic }, { status: 500 })
  }
  if (!data) {
    return NextResponse.json({ error: "Fotku se nepodařilo najít nebo ji nemůžeš smazat" }, { status: 404 })
  }

  try {
    await deleteFile("images", data.storage_key)
  } catch (storageError) {
    // The photo is gone from the gallery; an orphaned file is harmless.
    serverLogger.console.error("DELETE project image storage error:", storageError)
  }
  return NextResponse.json({ success: true })
}
