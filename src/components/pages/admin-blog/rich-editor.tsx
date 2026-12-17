"use client";

import { useRef, useState } from "react";
import { EditorContent, type Editor, useEditor, useEditorState } from "@tiptap/react";
import Image from "@tiptap/extension-image";
import { Markdown } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import {
  IconArrowBackUp,
  IconArrowForwardUp,
  IconBlockquote,
  IconBold,
  IconH2,
  IconH3,
  IconItalic,
  IconLink,
  IconList,
  IconListNumbers,
  IconPhoto,
} from "@tabler/icons-react";
import { Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { articleClass } from "@/components/pages/blog/article-class";
import uploadApi from "@/frontend/api/upload";
import { MAX_IMAGE_BYTES } from "@/lib/blog";

// Underline and strikethrough have no CommonMark syntax, so /blog could not render them
const extensions = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    underline: false,
    strike: false,
    // autolink would turn example text such as "kekawinan.com/nama-kalian" into a broken link
    link: { openOnClick: false, autolink: false },
  }),
  Image,
  Markdown,
];

type Panel = { type: "link"; value: string } | { type: "image"; value: string; file: File };

/** Rich text editor that reads and writes Markdown. `value` is only read on mount. */
export default function RichEditor({
  value,
  onChange,
  labelledBy,
  describedBy,
}: {
  value: string;
  onChange: (markdown: string) => void;
  labelledBy: string;
  describedBy: string;
}) {
  const editor = useEditor({
    extensions,
    content: value,
    contentType: "markdown",
    immediatelyRender: false,
    onUpdate: ({ editor }) => onChange(editor.getMarkdown()),
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        "aria-labelledby": labelledBy,
        "aria-describedby": describedBy,
        class: `${articleClass} min-h-96 space-y-5 p-5 outline-none [&_h2]:pt-5`,
      },
    },
  });

  if (!editor) return <div className="min-h-96 rounded-md border" />;

  return (
    <div className="rounded-md border bg-brand-cream text-brand-ink focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50">
      <Toolbar key={editor.instanceId} editor={editor} />
      <EditorContent editor={editor} />
    </div>
  );
}

// Separate component because useEditorState keeps its first snapshot until the next
// transaction: it must mount with a real editor, and remount (key) when that changes.
function Toolbar({ editor }: { editor: Editor }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      h2: editor.isActive("heading", { level: 2 }),
      h3: editor.isActive("heading", { level: 3 }),
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      bulletList: editor.isActive("bulletList"),
      orderedList: editor.isActive("orderedList"),
      blockquote: editor.isActive("blockquote"),
      link: editor.isActive("link"),
      canLink: editor.isActive("link") || !editor.state.selection.empty,
      canUndo: editor.can().undo(),
      canRedo: editor.can().redo(),
    }),
  });

  const chain = () => editor.chain().focus();
  const tools = [
    { label: "Judul bagian", icon: IconH2, active: state.h2, run: () => chain().toggleHeading({ level: 2 }).run() },
    { label: "Subjudul", icon: IconH3, active: state.h3, run: () => chain().toggleHeading({ level: 3 }).run() },
    { label: "Tebal", icon: IconBold, active: state.bold, run: () => chain().toggleBold().run() },
    { label: "Miring", icon: IconItalic, active: state.italic, run: () => chain().toggleItalic().run() },
    { label: "Daftar", icon: IconList, active: state.bulletList, run: () => chain().toggleBulletList().run() },
    { label: "Daftar bernomor", icon: IconListNumbers, active: state.orderedList, run: () => chain().toggleOrderedList().run() },
    { label: "Kutipan", icon: IconBlockquote, active: state.blockquote, run: () => chain().toggleBlockquote().run() },
    {
      label: state.canLink ? "Link" : "Link (pilih teksnya dulu)",
      icon: IconLink,
      active: state.link,
      disabled: !state.canLink,
      run: () => setPanel({ type: "link", value: editor.getAttributes("link").href ?? "" }),
    },
    { label: "Gambar", icon: IconPhoto, disabled: isUploading, run: () => fileRef.current?.click() },
    { label: "Urungkan", icon: IconArrowBackUp, disabled: !state.canUndo, run: () => chain().undo().run() },
    { label: "Ulangi", icon: IconArrowForwardUp, disabled: !state.canRedo, run: () => chain().redo().run() },
  ];

  const applyPanel = async () => {
    if (!panel || isUploading) return;
    const text = panel.value.trim();

    if (panel.type === "link") {
      const link = chain().extendMarkRange("link");
      if (!text) link.unsetLink().run();
      else link.setLink({ href: /^(\/|#|https?:|mailto:)/i.test(text) ? text : `https://${text}` }).run();
      setPanel(null);
      return;
    }

    // Square brackets would break the Markdown image syntax
    const alt = text.replace(/[[\]]/g, "");
    if (!alt) return toast.error("Isi teks alternatif gambar");
    setIsUploading(true);
    try {
      const res = await uploadApi.uploadImage(panel.file, "kekawinan/blog");
      chain().setImage({ src: res.data.data.url, alt }).run();
      setPanel(null);
    } catch {
      toast.error("Gagal mengunggah gambar");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="sticky top-0 z-10 rounded-t-md border-b bg-white p-1.5">
      <div role="group" aria-label="Format teks" className="flex flex-wrap gap-1">
        {tools.map(({ label, icon: Icon, active, disabled, run }) => (
          <button
            key={label}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={active}
            disabled={disabled}
            // Keep the text selection while clicking the toolbar
            onMouseDown={(event) => event.preventDefault()}
            onClick={run}
            className={`grid size-9 place-items-center rounded-md transition-colors hover:bg-brand-mint focus-visible:outline-2 focus-visible:outline-brand-focus disabled:cursor-not-allowed disabled:opacity-35 ${active ? "bg-brand-mint text-brand-green" : ""}`}
          >
            <Icon size={19} aria-hidden="true" />
          </button>
        ))}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          if (file.size > MAX_IMAGE_BYTES) return void toast.error("Ukuran gambar maksimal 1 MB");
          setPanel({ type: "image", value: "", file });
        }}
      />

      {panel && (
        <div className="flex flex-wrap items-center gap-2 p-1.5 pt-2.5">
          {panel.type === "image" && <span className="max-w-40 truncate text-sm">{panel.file.name}</span>}
          <Input
            autoFocus
            value={panel.value}
            disabled={isUploading}
            onChange={(event) => setPanel({ ...panel, value: event.target.value })}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                // Don't submit the article form
                event.preventDefault();
                applyPanel();
              } else if (event.key === "Escape") setPanel(null);
            }}
            aria-label={panel.type === "link" ? "Alamat link" : "Teks alternatif gambar"}
            placeholder={panel.type === "link" ? "/tema atau https://..., kosongkan untuk menghapus" : "Jelaskan isi gambar"}
            className="min-w-52 flex-1 bg-white"
          />
          <Button type="button" size="sm" disabled={isUploading} onClick={applyPanel}>
            {isUploading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {panel.type === "link" ? "Terapkan" : isUploading ? "Mengunggah..." : "Sisipkan gambar"}
          </Button>
          <Button type="button" size="sm" variant="outline" disabled={isUploading} onClick={() => setPanel(null)}>
            Batal
          </Button>
        </div>
      )}
    </div>
  );
}
