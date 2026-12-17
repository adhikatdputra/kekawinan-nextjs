import Link from "next/link";
import Markdown, { type Components } from "react-markdown";
import { articleClass } from "@/components/pages/blog/article-class";
import { splitSections } from "@/lib/blog";

const components: Components = {
  // The page title is the only h1
  h1: "h2",
  a: ({ href = "", children }) =>
    href.startsWith("/") ? (
      <Link href={href}>{children}</Link>
    ) : (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ),
};

/** Article body from Markdown. */
export default function BlogContent({ content }: { content: string }) {
  const { intro, sections } = splitSections(content);

  return (
    <div className={`max-w-[68ch] ${articleClass}`}>
      <div className="space-y-5 text-lg sm:text-xl sm:leading-[1.7]">
        <Markdown components={components}>{intro}</Markdown>
      </div>
      {sections.map((section) => (
        <section key={section.id} id={section.id} className="mt-12 scroll-mt-28">
          <h2>{section.title}</h2>
          <div className="mt-4 space-y-5">
            <Markdown components={components}>{section.body}</Markdown>
          </div>
        </section>
      ))}
    </div>
  );
}
