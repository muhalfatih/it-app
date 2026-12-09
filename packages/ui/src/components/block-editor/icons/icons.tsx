import React from "react";
import type { BlockEditorIcons } from "./icon-types";
import { DEFAULT_LANGUAGE_ICONS } from "./language-icons";
import { Heading1, Heading2, Heading3, Heading, AlignCenter, AlignLeft, AlignRight, Bold, Check, Braces, Code, Copy, Trash2, GripVertical, ChevronDown, FileText, Italic, Link, Search, TextQuote, List, MessageSquareWarning, SquareCode, Minus, FileDown, ImageIcon, FileUp, ListOrdered, Table, ListTodo, Type, ChevronRight, Strikethrough, Underline, Link2Off } from "lucide-react";

const headingIcons: Record<number, React.ReactNode> = {
  1: (
    <Heading1
    />
  ),
  2: (
    <Heading2
    />
  ),
  3: (
    <Heading3
    />
  ),
};

export const HeadingIcon = ({ level }: { level: number }) =>
  headingIcons[level] ?? (
    <Heading
    />
  );

export const DEFAULT_ICONS: BlockEditorIcons = {
  alignCenterIcon: (
    <AlignCenter
    />
  ),
  alignLeftIcon: (
    <AlignLeft
    />
  ),
  alignRightIcon: (
    <AlignRight
    />
  ),
  boldIcon: (
    <Bold
    />
  ),
  checkIcon: (
    <Check
    />
  ),
  codeBlockLanguageIcon: (
    <Braces
    />
  ),
  codeIcon: (
    <Code
    />
  ),
  copyIcon: (
    <Copy
    />
  ),
  deleteIcon: (
    <Trash2
    />
  ),
  dragHandleIcon: (
    <GripVertical className="block-editor-drag-handle-icon" />
  ),
  dropdownArrowIcon: (
    <ChevronDown size={12} />
  ),
  fallbackIcon: (
    <FileText
    />
  ),
  italicIcon: (
    <Italic
    />
  ),
  languageIcons: DEFAULT_LANGUAGE_ICONS,
  linkIcon: (
    <Link
    />
  ),
  searchIcon: (
    <Search size={14} />
  ),
  slashBlockquoteIcon: (
    <TextQuote
    />
  ),
  slashBulletListIcon: (
    <List
    />
  ),
  slashCalloutIcon: (
    <MessageSquareWarning
    />
  ),
  slashCodeBlockIcon: (
    <SquareCode
    />
  ),
  slashDividerIcon: (
    <Minus
    />
  ),
  slashExportMarkdownIcon: (
    <FileDown
    />
  ),
  slashHeadingIcon: (
    <Heading
    />
  ),
  slashImageIcon: (
    <ImageIcon
    />
  ),
  slashImportMarkdownIcon: (
    <FileUp
    />
  ),
  slashOrderedListIcon: (
    <ListOrdered
    />
  ),
  slashTableIcon: (
    <Table
    />
  ),
  slashTaskListIcon: (
    <ListTodo
    />
  ),
  slashTextIcon: (
    <Type
    />
  ),
  slashToggleIcon: (
    <ChevronRight
    />
  ),
  strikethroughIcon: (
    <Strikethrough
    />
  ),
  underlineIcon: (
    <Underline
    />
  ),
  unlinkIcon: (
    <Link2Off
    />
  ),
};
