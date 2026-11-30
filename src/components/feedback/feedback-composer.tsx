'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Bug, ImagePlus, Lightbulb, Send, X } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Spinner } from '@/components/ui/spinner';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { FEEDBACK_IMAGE_TYPES, FEEDBACK_LIMITS, isFeedbackImageType } from '@/lib/feedback/limits';
import { isFeedbackKind, type FeedbackKind } from '@/lib/feedback/status';
import { cn } from '@/lib/utils';
import type { FeedbackWithAuthor } from '@/lib/feedback/types';

interface FeedbackComposerProps {
  onCreated: (note: FeedbackWithAuthor, kind: FeedbackKind) => void;
}

interface Attachment {
  id: string;
  previewUrl: string;
  key: string | null;
  status: 'uploading' | 'ready' | 'failed';
}

const DETAILS_PLACEHOLDER: Record<FeedbackKind, string> = {
  idea: 'Podrobnosti (nepovinné). Obrázek vložíš přes Ctrl+V nebo přetažením.',
  bug: 'Co se stalo a co se mělo stát místo toho? Pomůže screenshot (Ctrl+V).',
};

const MAX_IMAGE_MB = FEEDBACK_LIMITS.maxImageBytes / 1024 / 1024;

async function uploadImage(file: File): Promise<string> {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch('/api/feedback/images', { method: 'POST', body: form });
  const payload = (await res.json().catch(() => ({}))) as { data?: { key?: string }; error?: string };
  if (!res.ok || !payload.data?.key) throw new Error(payload.error ?? 'Obrázek se nepodařilo nahrát');
  return payload.data.key;
}

export function FeedbackComposer({ onCreated }: FeedbackComposerProps) {
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [kind, setKind] = useState<FeedbackKind>('idea');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const detailsId = useId();

  // Release preview blobs when the composer unmounts.
  const attachmentsRef = useRef(attachments);
  attachmentsRef.current = attachments;
  useEffect(
    () => () => attachmentsRef.current.forEach((attachment) => URL.revokeObjectURL(attachment.previewUrl)),
    [],
  );

  const addFiles = (files: readonly File[]) => {
    const images = files.filter((file) => isFeedbackImageType(file.type));
    if (images.length < files.length) toast.error('Přidat jde jen obrázky (PNG, JPEG, WebP, GIF).');

    const room = FEEDBACK_LIMITS.maxImages - attachments.length;
    if (images.length > room) toast.error(`K jednomu nápadu jdou přidat nejvýš ${FEEDBACK_LIMITS.maxImages} obrázky.`);

    for (const file of images.slice(0, Math.max(room, 0))) {
      if (file.size > FEEDBACK_LIMITS.maxImageBytes) {
        toast.error(`${file.name || 'Obrázek'} má víc než ${MAX_IMAGE_MB} MB.`);
        continue;
      }
      const attachment: Attachment = {
        id: crypto.randomUUID(),
        previewUrl: URL.createObjectURL(file),
        key: null,
        status: 'uploading',
      };
      setAttachments((prev) => [...prev, attachment]);
      uploadImage(file)
        .then((key) =>
          setAttachments((prev) =>
            prev.map((item) => (item.id === attachment.id ? { ...item, key, status: 'ready' } : item)),
          ),
        )
        .catch((error: Error) => {
          toast.error(error.message);
          setAttachments((prev) =>
            prev.map((item) => (item.id === attachment.id ? { ...item, status: 'failed' } : item)),
          );
        });
    }
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => {
      const removed = prev.find((item) => item.id === id);
      if (removed) URL.revokeObjectURL(removed.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const handlePaste = (event: React.ClipboardEvent) => {
    const files = Array.from(event.clipboardData.files);
    if (files.length === 0) return;
    event.preventDefault();
    addFiles(files);
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setIsDragging(false);
    addFiles(Array.from(event.dataTransfer.files));
  };

  const isUploading = attachments.some((item) => item.status === 'uploading');
  const canSubmit = title.trim().length > 0 && !isUploading && !isPosting;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    setIsPosting(true);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          details: details.trim(),
          kind,
          imageKeys: attachments.flatMap((item) => (item.status === 'ready' && item.key ? [item.key] : [])),
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        data?: FeedbackWithAuthor;
        error?: string;
        debug?: { github?: { status?: string; httpStatus?: number; detail?: string }; linked?: boolean };
      };
      if (!res.ok || !payload.data) throw new Error(payload.error ?? 'Nápad se nepodařilo odeslat.');
      if (payload.debug) {
        // Visible in preview devtools; server detail stays in Vercel logs.
        console.log('[feedback] GitHub sync:', payload.debug);
        if (!payload.debug.linked) {
          const reason =
            payload.debug.github?.httpStatus !== undefined
              ? `GitHub ${payload.debug.github.status} (HTTP ${payload.debug.github.httpStatus})`
              : `GitHub ${payload.debug.github?.status ?? 'unlinked'}`;
          toast.error(`Poznámka uložena, ale GitHub sync selhal — ${reason}. Detail v konzoli a Vercel logs.`);
        }
      }
      onCreated(payload.data, kind);
      attachments.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      setTitle('');
      setDetails('');
      setKind('idea');
      setAttachments([]);
      toast.success(kind === 'bug' ? 'Chyba je nahlášená. Díky!' : 'Nápad je odeslaný. Díky!');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Nápad se nepodařilo odeslat.');
    } finally {
      setIsPosting(false);
    }
  };

  const isExpanded = title.length > 0 || details.length > 0 || attachments.length > 0;

  return (
    <form
      onSubmit={handleSubmit}
      onPaste={handlePaste}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragging(false);
      }}
      onDrop={handleDrop}
      className={cn(
        'flex flex-col gap-3 rounded-2xl border bg-card p-2 pl-4 transition-colors focus-within:border-primary/50 motion-safe:animate-rise motion-reduce:transition-none',
        isDragging && 'border-dashed border-primary bg-primary/5',
        isExpanded && 'p-4',
      )}
      aria-label="Nový nápad"
    >
      <div className="flex items-center gap-2">
        <label htmlFor={titleId} className="sr-only">
          Co by Tappce pomohlo
        </label>
        <Input
          id={titleId}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Co by Tappce pomohlo, nebo co nefunguje?"
          maxLength={FEEDBACK_LIMITS.titleMaxLength}
          className="h-10 border-0 bg-transparent px-0 text-base font-medium shadow-none focus-visible:ring-0 dark:bg-transparent"
          autoComplete="off"
        />
        {!isExpanded && (
          <Button type="submit" disabled className="shrink-0 gap-2">
            <Send className="size-4" />
            Odeslat
          </Button>
        )}
      </div>

      {isExpanded && (
        <>
          <label htmlFor={detailsId} className="sr-only">
            Podrobnosti
          </label>
          <Textarea
            id={detailsId}
            value={details}
            onChange={(event) => setDetails(event.target.value)}
            placeholder={DETAILS_PLACEHOLDER[kind]}
            rows={3}
            maxLength={FEEDBACK_LIMITS.detailsMaxLength}
            className="min-h-20 resize-y"
          />

          {attachments.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label="Přiložené obrázky">
              {attachments.map((item, index) => (
                <li
                  key={item.id}
                  className={cn(
                    'relative size-16 overflow-hidden rounded-xl border bg-muted',
                    item.status === 'failed' && 'border-destructive',
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                  <img
                    src={item.previewUrl}
                    alt={`Obrázek ${index + 1}`}
                    className={cn('size-full object-cover', item.status !== 'ready' && 'opacity-50')}
                  />
                  {item.status === 'uploading' && (
                    <span className="absolute inset-0 flex items-center justify-center">
                      <Spinner className="size-5" />
                    </span>
                  )}
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    onClick={() => removeAttachment(item.id)}
                    className="absolute top-1 right-1 size-6 rounded-full"
                    aria-label={`Odebrat obrázek ${index + 1}`}
                  >
                    <X className="size-3.5" />
                  </Button>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <ToggleGroup
              type="single"
              variant="outline"
              size="sm"
              value={kind}
              onValueChange={(value) => isFeedbackKind(value) && setKind(value)}
              aria-label="Typ"
            >
              <ToggleGroupItem value="idea" className="gap-1.5 px-3">
                <Lightbulb className="size-3.5" aria-hidden="true" />
                Nápad
              </ToggleGroupItem>
              <ToggleGroupItem value="bug" className="gap-1.5 px-3">
                <Bug className="size-3.5" aria-hidden="true" />
                Chyba
              </ToggleGroupItem>
            </ToggleGroup>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="text-muted-foreground"
              onClick={() => fileInputRef.current?.click()}
              disabled={attachments.length >= FEEDBACK_LIMITS.maxImages}
              aria-label="Přidat obrázek"
            >
              <ImagePlus className="size-4" />
            </Button>
            <p className="hidden min-w-0 flex-1 text-xs text-muted-foreground sm:block">Veřejně na GitHubu, bez jména.</p>
            <Button type="submit" disabled={!canSubmit} className="ml-auto gap-2">
              {isPosting ? <Spinner className="size-4" /> : <Send className="size-4" />}
              Odeslat
            </Button>
          </div>
        </>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept={FEEDBACK_IMAGE_TYPES.join(',')}
        multiple
        hidden
        onChange={(event) => {
          addFiles(Array.from(event.target.files ?? []));
          event.target.value = '';
        }}
      />
    </form>
  );
}
