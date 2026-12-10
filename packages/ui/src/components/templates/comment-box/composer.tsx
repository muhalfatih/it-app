"use client";

import { RichTextEditor } from "@workspace/ui/components/editor";
import { isMentionActive } from "@workspace/ui/components/extensions/mention";
import type { JSONContent } from "@tiptap/core";
import { Placeholder } from "@tiptap/extension-placeholder";
import { useEditor, useEditorState } from "@tiptap/react";
import type { Editor } from "@tiptap/react";
import {
  Bold,
  Check,
  Code,
  Italic,
  List,
  Strikethrough,
  Type,
} from "lucide-react";
import { Suspense, useCallback, useEffect, useRef } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@workspace/ui/components/avatar";
import { Button, buttonVariants } from "@workspace/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu";
import { Kbd, KbdGroup } from "@workspace/ui/components/kbd";
import { cn } from "@workspace/ui/lib/utils";

import type { CommentAuthor } from "./types";
import { ITEM, MENTION, STARTER_KIT, initials, setMentionable } from "./utils";

export const UserAvatar = ({
  author,
  small = false,
}: {
  author: CommentAuthor;
  small?: boolean;
}) => (
  <Avatar className={small ? "size-7" : "size-8"}>
    {/* Kustomisasi proyek: alt kosong, nama penulis sudah tertulis di sebelah avatar. */}
    {author.avatar && <AvatarImage alt="" src={author.avatar} />}
    <AvatarFallback className="text-xs font-medium">
      {initials(author.name)}
    </AvatarFallback>
  </Avatar>
);

const FORMATS = [
  { Icon: Bold, label: "Tebal", mark: "bold", toggle: "toggleBold" },
  { Icon: Italic, label: "Miring", mark: "italic", toggle: "toggleItalic" },
  {
    Icon: Strikethrough,
    label: "Coret",
    mark: "strike",
    toggle: "toggleStrike",
  },
  { Icon: Code, label: "Kode", mark: "code", toggle: "toggleCode" },
  {
    Icon: List,
    label: "Daftar poin",
    mark: "bulletList",
    toggle: "toggleBulletList",
  },
] as const;

// Kustomisasi proyek: label bahasa Indonesia (hilang bila `add --overwrite`).
const LABELS = {
  boldControlLabel: "Tebal",
  italicControlLabel: "Miring",
  strikeControlLabel: "Coret",
  codeControlLabel: "Kode",
  bulletListControlLabel: "Daftar poin",
};

const FormatMenu = ({ editor }: { editor: Editor | null }) => {
  const refocus = useRef(false);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Format teks"
        onFocus={() => {
          if (refocus.current) {
            refocus.current = false;
            editor?.commands.focus();
          }
        }}
        className={cn(
          buttonVariants({
            className: "text-muted-foreground sm:hidden",
            size: "icon-sm",
            variant: "ghost",
          })
        )}
      >
        <Type />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-40 p-1">
        {FORMATS.map(({ Icon, label, mark, toggle }) => (
          <DropdownMenuItem
            key={mark}
            className={ITEM}
            onClick={() => {
              refocus.current = true;
              editor?.chain().focus()[toggle]().run();
            }}
          >
            <Icon />
            {label}
            {editor?.isActive(mark) && <Check className="ml-auto" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

interface ComposerProps {
  author: CommentAuthor;
  autoFocus?: boolean;
  className?: string;
  initialContent?: JSONContent;
  mentionable?: CommentAuthor[];
  onCancel?: () => void;
  onPost: (content: JSONContent) => Promise<void>;
  placeholder: string;
  submitLabel?: string;
}

const ComposerInner = ({
  author,
  autoFocus = false,
  className,
  initialContent,
  mentionable = [],
  onCancel,
  onPost,
  placeholder,
  submitLabel = "Kirim",
}: ComposerProps) => {
  const handlers = useRef<{ cancel?: () => void; post: () => void } | null>(
    null
  );
  const editor = useEditor({
    autofocus: autoFocus ? "end" : false,
    content: initialContent ?? "",
    editorProps: {
      handleKeyDown: (view, event) => {
        if (isMentionActive(view.state)) {
          return false;
        }
        if (event.key === "Escape" && handlers.current?.cancel) {
          handlers.current.cancel();
          return true;
        }
        if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
          handlers.current?.post();
          return true;
        }
        return false;
      },
    },
    extensions: [STARTER_KIT, MENTION, Placeholder.configure({ placeholder })],
    immediatelyRender: false,
    shouldRerenderOnTransaction: false,
  });

  const isEmpty =
    useEditorState({
      editor,
      selector: ({ editor: e }) => !e || e.isEmpty,
    }) ?? true;

  const posting = useRef(false);

  const post = useCallback(async () => {
    if (!editor || editor.isDestroyed || editor.isEmpty || posting.current) {
      return;
    }
    posting.current = true;
    try {
      await onPost(editor.getJSON());
    } catch {
      return;
    } finally {
      posting.current = false;
    }
    if (!editor.isDestroyed) {
      editor.commands.clearContent();
    }
  }, [editor, onPost]);

  useEffect(() => {
    handlers.current = { cancel: onCancel, post };
  }, [onCancel, post]);

  useEffect(() => {
    if (editor) {
      setMentionable(editor, mentionable);
    }
  }, [editor, mentionable]);

  const mod = /Mac|iPhone|iPad/.test(globalThis.navigator?.userAgent ?? "")
    ? "⌘"
    : "Ctrl";

  return (
    <div className={cn("flex gap-3", className)}>
      <div className="hidden sm:block">
        <UserAvatar author={author} />
      </div>
      <RichTextEditor
        editor={editor}
        variant="compact"
        labels={LABELS}
        className="bg-background focus-within:border-ring focus-within:ring-ring/20 min-w-0 flex-1 rounded-xl! border shadow-xs transition-shadow focus-within:ring-3"
      >
        <RichTextEditor.Content className="[&_.ProseMirror]:min-h-16! [&_.ProseMirror]:px-3! [&_.ProseMirror]:py-2.5! [&_.ProseMirror]:text-base sm:[&_.ProseMirror]:text-sm" />
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-1.5 pb-1.5">
          <FormatMenu editor={editor} />
          <RichTextEditor.ControlsGroup className="max-sm:hidden!">
            <RichTextEditor.Bold />
            <RichTextEditor.Italic />
            <RichTextEditor.Strikethrough />
            <RichTextEditor.Code />
            <RichTextEditor.BulletList />
          </RichTextEditor.ControlsGroup>
          <div className="ml-auto flex items-center gap-2">
            <KbdGroup className="text-muted-foreground hidden sm:inline-flex">
              <Kbd suppressHydrationWarning>{mod}</Kbd>
              <Kbd>Enter</Kbd>
            </KbdGroup>
            {onCancel && (
              <Button
                className="rounded-lg"
                onClick={onCancel}
                size="sm"
                variant="ghost"
              >
                Batal
              </Button>
            )}
            <Button
              className="rounded-lg"
              disabled={isEmpty}
              onClick={post}
              size="sm"
            >
              {submitLabel}
            </Button>
          </div>
        </div>
      </RichTextEditor>
    </div>
  );
};

// Tiptap's useEditor reads Math.random(), which Next.js `cacheComponents`
// rejects during prerender unless the component sits under a Suspense boundary.
// The boundary sits here rather than around CommentBox so the thread still
// prerenders and every composer (including replies) is covered.
export const Composer = (props: ComposerProps) => (
  <Suspense fallback={null}>
    <ComposerInner {...props} />
  </Suspense>
);
