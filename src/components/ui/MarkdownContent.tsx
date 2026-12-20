import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

interface MarkdownContentProps {
  content: string;
  className?: string;
  compact?: boolean;
}

export function MarkdownContent({
  content,
  className = '',
  compact = false,
}: MarkdownContentProps) {
  return (
    <div className={`quiz-prose ${compact ? 'quiz-prose-compact' : ''} ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          table: ({ children, ...props }) => (
            <div className="quiz-table-scroll my-3 w-full overflow-x-auto rounded-xl border border-zinc-200/80 dark:border-zinc-800">
              <table {...props}>{children}</table>
            </div>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
