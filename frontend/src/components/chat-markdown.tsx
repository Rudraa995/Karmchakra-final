import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Renders a Karma Guru reply as Markdown.
 *
 * Used for assistant messages only (user text stays plain). Works with
 * streamed replies: partially-typed Markdown renders progressively as
 * tokens arrive. react-markdown renders React elements (never raw HTML),
 * so model output cannot inject scripts into the page.
 *
 * Styling lives in `.md-body` rules in karmguru.scoped.css (full-page
 * chat) and dashboard.css (dashboard widget), matched to each theme.
 */
export default function ChatMarkdown({ text }: { text: string }) {
  return (
    <div className="md-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
          table: ({ children }) => (
            <div className="md-table-wrap">
              <table>{children}</table>
            </div>
          ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
