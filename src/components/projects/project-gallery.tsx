"use client"

import * as React from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { ChevronLeft, ChevronRight, ImagePlus, Images, Trash2, X } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/responsive-alert-dialog"
import { Spinner } from "@/components/ui/spinner"
import { PROJECT_GALLERY } from "@/lib/projects/constants"
import { deleteProjectImage, galleryFileError, uploadProjectImage } from "@/lib/projects/gallery-upload"
import type { ProjectImage } from "@/lib/projects/types"
import { getPublicStorageUrl } from "@/lib/storage/public-url"
import { cn } from "@/lib/utils"
import { pluralizeCz } from "@/lib/utils/pluralize-cz"

const IMAGES_BUCKET = "images"
/** The mosaic shows the first photo big and up to four next to it; the rest open in the viewer. */
const MOSAIC_SIDE_TILES = 4

/** Grid spans of the side tiles so the 4×2 mosaic is always filled, whatever the count. */
function sideTileClass(count: number, index: number): string {
  if (count === 1) return "col-span-2 row-span-2"
  if (count === 2) return "col-span-2"
  if (count === 3 && index === 0) return "col-span-2"
  return ""
}

interface ProjectGalleryProps {
  projectId: string
  projectName: string
  profileId: string
  images: ProjectImage[]
  /** Members, coaches and admins add and remove photos. */
  canEdit: boolean
}

function photoAlt(projectName: string, index: number, total: number): string {
  return `${projectName}, fotka ${index + 1} z ${total}`
}

/**
 * Photos that show what the project looks like: a mosaic under the project's name (one big
 * photo, up to four beside it); any photo opens full size, where arrow keys move between them.
 */
export function ProjectGallery({ projectId, projectName, profileId, images, canEdit }: ProjectGalleryProps) {
  const router = useRouter()
  const inputRef = React.useRef<HTMLInputElement>(null)
  const closeRef = React.useRef<HTMLButtonElement>(null)
  const [openIndex, setOpenIndex] = React.useState<number | null>(null)
  const [upload, setUpload] = React.useState<{ done: number; total: number } | null>(null)
  const [deletingId, setDeletingId] = React.useState<string | null>(null)

  const remaining = PROJECT_GALLERY.maxImages - images.length
  const openImage = openIndex === null ? null : (images[openIndex] ?? null)

  // A deleted last photo would leave the full-size view pointing past the end.
  React.useEffect(() => {
    if (openIndex !== null && openIndex >= images.length) setOpenIndex(images.length > 0 ? images.length - 1 : null)
  }, [images.length, openIndex])

  async function addPhotos(event: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(event.target.files ?? [])
    event.target.value = ""
    if (picked.length === 0) return

    const valid = picked.filter((file) => {
      const error = galleryFileError(file)
      if (error) toast.error(`${file.name}: ${error}`)
      return error === null
    })
    const files = valid.slice(0, remaining)
    if (valid.length > remaining) {
      toast.error(`Galerie má místo na ${PROJECT_GALLERY.maxImages} fotek, nahraju jen ${remaining}`)
    }
    if (files.length === 0) return

    setUpload({ done: 0, total: files.length })
    let uploaded = 0
    for (const file of files) {
      try {
        await uploadProjectImage(file, projectId, profileId)
        uploaded += 1
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Fotku se nepodařilo nahrát")
      }
      setUpload({ done: uploaded, total: files.length })
    }
    setUpload(null)
    if (uploaded > 0) {
      toast.success(`${uploaded} ${pluralizeCz(uploaded, ["fotka přidaná", "fotky přidané", "fotek přidaných"])}`)
      router.refresh()
    }
  }

  async function removePhoto(image: ProjectImage) {
    setDeletingId(image.id)
    try {
      await deleteProjectImage(projectId, image.id)
      toast.success("Fotka smazaná")
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Fotku se nepodařilo smazat")
    } finally {
      setDeletingId(null)
    }
  }

  function step(delta: number) {
    setOpenIndex((current) => (current === null ? null : (current + delta + images.length) % images.length))
  }

  if (images.length === 0 && !canEdit) return null

  const fileInput = (
    <input
      ref={inputRef}
      type="file"
      accept={PROJECT_GALLERY.acceptedTypes.join(",")}
      multiple
      className="hidden"
      onChange={(event) => void addPhotos(event)}
    />
  )
  const addButton = canEdit && remaining > 0 && (
    <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={upload !== null}>
      {upload ? <Spinner className="size-4" /> : <ImagePlus aria-hidden />}
      {upload ? `Nahrávám ${upload.done + 1} z ${upload.total}` : "Přidat fotky"}
    </Button>
  )

  if (images.length === 0) {
    return (
      <section aria-labelledby="gallery-title" className="rounded-2xl border border-dashed bg-card p-6 text-center sm:p-8">
        {fileInput}
        <ImagePlus className="mx-auto size-8 text-muted-foreground" aria-hidden />
        <h2 id="gallery-title" className="mt-3 font-heading text-lg font-bold">
          Ukaž, jak projekt vypadá
        </h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
          Přidej fotky z akcí, produktu nebo týmu. První fotka bude titulní obrázek projektu v přehledu.
        </p>
        <div className="mt-4 flex justify-center">{addButton}</div>
      </section>
    )
  }

  const [cover, ...rest] = images
  const sideTiles = rest.slice(0, MOSAIC_SIDE_TILES)
  const hiddenCount = images.length - 1 - sideTiles.length
  const overlayButtonClass = "bg-background/90 shadow-sm backdrop-blur hover:bg-background"

  return (
    <section aria-labelledby="gallery-title" className="relative">
      {fileInput}
      <h2 id="gallery-title" className="sr-only">
        Fotky projektu
      </h2>
      <div
        className={cn(
          "grid gap-2 overflow-hidden rounded-3xl",
          images.length > 1 && "sm:aspect-[12/5] sm:grid-cols-4 sm:grid-rows-2",
        )}
      >
        <button
          type="button"
          onClick={() => setOpenIndex(0)}
          className={cn(
            "focus-ring group relative block overflow-hidden bg-muted",
            images.length > 1 ? "aspect-[4/3] sm:col-span-2 sm:row-span-2 sm:aspect-auto" : "aspect-[21/9]",
          )}
          aria-label={`Otevřít fotku 1 z ${images.length}`}
        >
          <Image
            src={getPublicStorageUrl(IMAGES_BUCKET, cover.storage_key)}
            alt={photoAlt(projectName, 0, images.length)}
            fill
            priority
            sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 640px"
            className="object-cover transition-transform duration-500 ease-smooth motion-safe:group-hover:scale-[1.02]"
          />
        </button>
        {sideTiles.map((image, index) => (
          <button
            key={image.id}
            type="button"
            onClick={() => setOpenIndex(index + 1)}
            className={cn(
              "focus-ring group relative hidden overflow-hidden bg-muted sm:block",
              sideTileClass(sideTiles.length, index),
            )}
            aria-label={`Otevřít fotku ${index + 2} z ${images.length}`}
          >
            <Image
              src={getPublicStorageUrl(IMAGES_BUCKET, image.storage_key)}
              alt={photoAlt(projectName, index + 1, images.length)}
              fill
              sizes="(max-width: 1280px) 25vw, 320px"
              className="object-cover transition-transform duration-500 ease-smooth motion-safe:group-hover:scale-[1.03]"
            />
            {index === sideTiles.length - 1 && hiddenCount > 0 && (
              <span className="absolute inset-0 flex items-center justify-center bg-hero/60 font-heading text-2xl font-extrabold text-hero-foreground">
                +{hiddenCount}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="absolute right-3 bottom-3 flex flex-wrap justify-end gap-2">
        {canEdit && remaining > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className={overlayButtonClass}
            onClick={() => inputRef.current?.click()}
            disabled={upload !== null}
          >
            {upload ? <Spinner className="size-4" /> : <ImagePlus aria-hidden />}
            {upload ? `Nahrávám ${upload.done + 1} z ${upload.total}` : "Přidat fotky"}
          </Button>
        )}
        {images.length > 1 && (
          <Button type="button" variant="outline" size="sm" className={overlayButtonClass} onClick={() => setOpenIndex(0)}>
            <Images aria-hidden />
            Všechny fotky ({images.length})
          </Button>
        )}
      </div>

      <Dialog open={openImage !== null} onOpenChange={(open) => !open && setOpenIndex(null)}>
        <DialogContent
          showCloseButton={false}
          className="max-w-[min(96vw,1400px)] gap-0 border-0 bg-hero p-0 text-hero-foreground sm:max-w-[min(96vw,1400px)]"
          // Start on "Zavřít", never on "Smazat fotku": Enter must not lead to deleting.
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            closeRef.current?.focus()
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") step(-1)
            if (event.key === "ArrowRight") step(1)
          }}
        >
          {openImage && openIndex !== null && (
            <>
              <DialogTitle className="sr-only">{photoAlt(projectName, openIndex, images.length)}</DialogTitle>
              <DialogDescription className="sr-only">Šipkami se přesuneš na další fotku</DialogDescription>
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <p className="text-sm text-hero-muted tabular-nums">
                  {openIndex + 1} z {images.length}
                </p>
                <div className="flex items-center gap-1">
                  {canEdit && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="focus-ring-hero text-hero-foreground hover:bg-hero-foreground/10 hover:text-hero-foreground"
                          disabled={deletingId !== null}
                        >
                          {deletingId === openImage.id ? <Spinner className="size-4" /> : <Trash2 aria-hidden />}
                          Smazat fotku
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Smazat fotku z galerie?</AlertDialogTitle>
                          <AlertDialogDescription>Fotka zmizí ze stránky projektu pro všechny.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Nechat</AlertDialogCancel>
                          <AlertDialogAction variant="destructive" onClick={() => void removePhoto(openImage)}>
                            Smazat fotku
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="focus-ring-hero text-hero-foreground hover:bg-hero-foreground/10 hover:text-hero-foreground"
                    ref={closeRef}
                    onClick={() => setOpenIndex(null)}
                    aria-label="Zavřít"
                  >
                    <X aria-hidden />
                  </Button>
                </div>
              </div>
              <div className="relative flex items-center justify-center px-2 pb-4 sm:px-14">
                <Image
                  key={openImage.id}
                  src={getPublicStorageUrl(IMAGES_BUCKET, openImage.storage_key)}
                  alt={photoAlt(projectName, openIndex, images.length)}
                  width={openImage.width ?? 1600}
                  height={openImage.height ?? 1067}
                  sizes="96vw"
                  className="max-h-[78vh] w-auto rounded-xl object-contain"
                />
                {images.length > 1 && (
                  <>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => step(-1)}
                      className="focus-ring-hero absolute top-1/2 left-2 -translate-y-1/2 rounded-full bg-hero/70 text-hero-foreground hover:bg-hero hover:text-hero-foreground"
                      aria-label="Předchozí fotka"
                    >
                      <ChevronLeft aria-hidden />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => step(1)}
                      className="focus-ring-hero absolute top-1/2 right-2 -translate-y-1/2 rounded-full bg-hero/70 text-hero-foreground hover:bg-hero hover:text-hero-foreground"
                      aria-label="Další fotka"
                    >
                      <ChevronRight aria-hidden />
                    </Button>
                  </>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}
