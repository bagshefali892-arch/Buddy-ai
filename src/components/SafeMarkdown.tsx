import React from 'react';

interface SafeMarkdownProps {
  content: string;
  className?: string;
}

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[#1C1A17]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="font-mono text-[0.875em] px-1 py-0.5 rounded bg-[#EFECE4] text-[#14532D]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function SafeMarkdown({ content, className = '' }: SafeMarkdownProps) {
  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let listBuffer: string[] = [];
  let orderedBuffer: string[] = [];

  const flushLists = (keyPrefix: string) => {
    if (listBuffer.length > 0) {
      elements.push(
        <ul
          key={`${keyPrefix}-ul`}
          className="my-2.5 ml-5 space-y-1.5 list-disc text-[#292524] leading-relaxed"
        >
          {listBuffer.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </ul>,
      );
      listBuffer = [];
    }
    if (orderedBuffer.length > 0) {
      elements.push(
        <ol
          key={`${keyPrefix}-ol`}
          className="my-2.5 ml-5 space-y-1.5 list-decimal text-[#292524] leading-relaxed"
        >
          {orderedBuffer.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </ol>,
      );
      orderedBuffer = [];
    }
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushLists(`blk-${index}`);
      return;
    }

    if (line.startsWith('### ')) {
      flushLists(`blk-${index}`);
      elements.push(
        <h4
          key={`h4-${index}`}
          className="mt-4 mb-1.5 font-display text-lg font-semibold text-[#1C1A17] first:mt-0"
        >
          {renderInline(line.slice(4))}
        </h4>,
      );
      return;
    }

    if (line.startsWith('## ')) {
      flushLists(`blk-${index}`);
      elements.push(
        <h3
          key={`h3-${index}`}
          className="mt-5 mb-2 font-display text-xl font-semibold text-[#1C1A17] first:mt-0"
        >
          {renderInline(line.slice(3))}
        </h3>,
      );
      return;
    }

    if (line.startsWith('# ')) {
      flushLists(`blk-${index}`);
      elements.push(
        <h3
          key={`h1-${index}`}
          className="mt-5 mb-2 font-display text-xl font-semibold text-[#1C1A17] first:mt-0"
        >
          {renderInline(line.slice(2))}
        </h3>,
      );
      return;
    }

    if (/^[-*]\s+/.test(line)) {
      if (orderedBuffer.length > 0) flushLists(`blk-${index}`);
      listBuffer.push(line.replace(/^[-*]\s+/, ''));
      return;
    }

    if (/^\d+\.\s+/.test(line)) {
      if (listBuffer.length > 0) flushLists(`blk-${index}`);
      orderedBuffer.push(line.replace(/^\d+\.\s+/, ''));
      return;
    }

    flushLists(`blk-${index}`);
    elements.push(
      <p key={`p-${index}`} className="my-2 text-[#292524] leading-relaxed first:mt-0">
        {renderInline(line)}
      </p>,
    );
  });

  flushLists('end');

  return <div className={`text-[15px] ${className}`}>{elements}</div>;
}
