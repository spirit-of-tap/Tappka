import Markdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { cn } from '@/lib/utils';

interface FeedbackMarkdownProps {
  children: string;
  className?: string;
}

/**
 * GitHub-flavoured markdown from issues and comments. Raw HTML is skipped and
 * URLs go through react-markdown's safe default transform, so content from the
 * public repo cannot inject markup or `javascript:` links.
 */
const COMPONENTS: Components = {
  h1: ({ node: _node, ...props }) => <h4 className="mt-4 font-heading text-base font-bold first:mt-0" {...props} />,
  h2: ({ node: _node, ...props }) => <h4 className="mt-4 font-heading text-sm font-bold first:mt-0" {...props} />,
  h3: ({ node: _node, ...props }) => <h5 className="mt-3 text-sm font-semibold first:mt-0" {...props} />,
  h4: ({ node: _node, ...props }) => <h6 className="mt-3 text-sm font-semibold first:mt-0" {...props} />,
  p: ({ node: _node, ...props }) => <p className="my-2 first:mt-0 last:mb-0" {...props} />,
  a: ({ node: _node, ...props }) => (
    <a className="font-medium text-primary underline underline-offset-2" target="_blank" rel="noopener noreferrer" {...props} />
  ),
  ul: ({ node: _node, ...props }) => <ul className="my-2 list-disc space-y-1 pl-5" {...props} />,
  ol: ({ node: _node, ...props }) => <ol className="my-2 list-decimal space-y-1 pl-5" {...props} />,
  blockquote: ({ node: _node, ...props }) => (
    <blockquote className="my-2 border-l-2 pl-3 text-muted-foreground" {...props} />
  ),
  code: ({ node: _node, className, ...props }) => (
    <code className={cn('rounded-md bg-muted px-1 py-0.5 font-mono text-[0.85em]', className)} {...props} />
  ),
  pre: ({ node: _node, ...props }) => (
    <pre className="my-2 overflow-x-auto rounded-xl bg-muted p-3 text-xs [&_code]:bg-transparent [&_code]:p-0" {...props} />
  ),
  hr: () => <hr className="my-4 border-border" />,
  table: ({ node: _node, ...props }) => (
    <div className="my-2 overflow-x-auto">
      <table className="w-full border-collapse text-xs" {...props} />
    </div>
  ),
  th: ({ node: _node, ...props }) => <th className="border px-2 py-1 text-left font-semibold" {...props} />,
  td: ({ node: _node, ...props }) => <td className="border px-2 py-1" {...props} />,
  img: ({ node: _node, src, alt }) =>
    typeof src === 'string' && src ? (
      <a href={src} target="_blank" rel="noopener noreferrer" className="my-2 block">
        {/* eslint-disable-next-line @next/next/no-img-element -- remote GitHub/Storage images */}
        <img src={src} alt={alt ?? ''} loading="lazy" className="max-h-80 rounded-xl border bg-muted object-contain" />
      </a>
    ) : null,
};

export function FeedbackMarkdown({ children, className }: FeedbackMarkdownProps) {
  return (
    <div className={cn('text-sm leading-relaxed break-words text-foreground', className)}>
      <Markdown remarkPlugins={[remarkGfm]} components={COMPONENTS} skipHtml>
        {children}
      </Markdown>
    </div>
  );
}
