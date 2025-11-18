// components/MarkdownRenderer.jsx
import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const MarkdownRenderer = ({ content }) => {
  return (
    <div className="overflow-x-auto max-w-full text-left">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          table: ({ node, ...props }) => (
            <table
              className="min-w-[600px] border-collapse border border-gray-300"
              {...props}
            />
          ),
          th: ({ node, ...props }) => (
            <th
              className="border border-gray-300 px-3 py-2 bg-gray-100 text-sm font-semibold whitespace-normal"
              {...props}
            />
          ),
          td: ({ node, ...props }) => (
            <td
              className="border border-gray-300 px-3 py-2 text-sm whitespace-normal"
              {...props}
            />
          ),
          p: ({ node, ...props }) => (
            <p className="my-0 leading-snug" {...props} />
          ),
          ul: ({ node, ...props }) => (
            <ul className="ml-4 my-0 list-disc space-y-0" {...props} />
          ),
          li: ({ node, ...props }) => (
            <li className="my-0 leading-snug" {...props} />
          ),
          ol: ({ node, ...props }) => (
            <ol className="ml-4 my-0 leading-snug space-y-0" {...props} />
          ),
          h1: ({ node, ...props }) => (
            <h1 className="text-xl font-bold my-0 mt-1" {...props} />
          ),
          h2: ({ node, ...props }) => (
            <h2 className="text-lg font-bold my-0 mt-1" {...props} />
          ),
          h3: ({ node, ...props }) => (
            <h3 className="text-base font-semibold my-0" {...props} />
          ),
          a: ({ node, ...props }) => (
            <a
              className="text-blue-600 underline hover:text-blue-800 break-all"
              target="_blank"
              rel="noopener noreferrer"
              {...props}
            />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default MarkdownRenderer;
