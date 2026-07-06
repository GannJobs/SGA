"use client";

import { useEditor, EditorContent } from '@tiptap/react';
import { Extension } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { Image } from '@tiptap/extension-image';
import { Underline } from '@tiptap/extension-underline';
import { Link } from '@tiptap/extension-link';
import { Placeholder } from '@tiptap/extension-placeholder';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableHeader } from '@tiptap/extension-table-header';
import { TableCell } from '@tiptap/extension-table-cell';
import { TextAlign } from '@tiptap/extension-text-align';
import { Color } from '@tiptap/extension-color';
import { TextStyle } from '@tiptap/extension-text-style';
import { Highlight } from '@tiptap/extension-highlight';
import { TaskList } from '@tiptap/extension-task-list';
import { TaskItem } from '@tiptap/extension-task-item';
import { ListItem } from '@tiptap/extension-list-item';
import { FontFamily } from '@tiptap/extension-font-family';
import { useDropzone } from 'react-dropzone';
import { Bold, Italic, Underline as UnderlineIcon, Heading1, Heading2, Heading3, List, ListOrdered, Quote, Undo, Redo, Link as LinkIcon, Table as TableIcon, Upload, X, Plus, Minus, AlignLeft, AlignCenter, AlignRight, AlignJustify, Palette, Highlighter, Strikethrough, CheckSquare, Minus as HorizontalRuleIcon } from 'lucide-react';
import { useState, useCallback, useEffect } from 'react';

interface TipTapEditorProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  required?: boolean;
  placeholder?: string;
}

const FontSize = Extension.create({
  name: 'fontSize',

  addGlobalAttributes() {
    return [
      {
        types: ['textStyle'],
        attributes: {
          fontSize: {
            default: null,
            parseHTML: element => {
              const fontSize = element.style.fontSize;
              return fontSize || null;
            },
            renderHTML: attributes => {
              if (!attributes.fontSize) {
                return {};
              }

              return {
                style: `font-size: ${attributes.fontSize}`,
              };
            },
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      setFontSize: (fontSize: string) => ({ chain }: any) => {
        return chain()
          .setMark('textStyle')
          .setMark('textStyle', { fontSize })
          .run();
      },
      unsetFontSize: () => ({ chain }: any) => {
        return chain()
          .setMark('textStyle')
          .setMark('textStyle', { fontSize: null })
          .run();
      },
    };
  },
});

export default function TipTapEditor({
  value,
  onChange,
  label,
  required,
  placeholder = "Descreva detalhadamente sua solicitação..."
}: TipTapEditorProps) {
  const [linkUrl, setLinkUrl] = useState('');
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [showTableCreator, setShowTableCreator] = useState(false);
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);
  const [hasHeader, setHasHeader] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [textColor, setTextColor] = useState('#000000');
  const [highlightColor, setHighlightColor] = useState('#FFFF00');
  const [fontFamily, setFontFamily] = useState('');
  const [fontSize, setFontSize] = useState('14px');

  useEffect(() => {
    setMounted(true);
  }, []);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
        link: false,
        underline: false,
      }),
      Image.configure({
        HTMLAttributes: {
          class: 'rounded-lg max-w-full h-auto border',
        },
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-blue-500 underline',
        },
      }),
      Placeholder.configure({
        placeholder,
      }),
      Table.configure({
        resizable: true,
        HTMLAttributes: {
          class: 'border-collapse border border-gray-300 my-4',
        },
      }),
      TableRow,
      TableHeader.configure({
        HTMLAttributes: {
          class: 'bg-gray-100 font-semibold',
        },
      }),
      TableCell,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      TextStyle,
      Color.configure({ types: ['textStyle', ListItem.name] }),
      FontSize,
      Highlight.configure({ multicolor: true }),
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
      FontFamily.configure({
        types: ['textStyle'],
      }),
    ],
    content: value,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {

        class: 'min-h-[300px] p-4 outline-none tiptap-content',
      },
    },
    immediatelyRender: false,
  });

  const addImage = useCallback((imageSrc: string) => {
    if (editor) {
      editor.chain().focus().setImage({ src: imageSrc }).run();
    }
  }, [editor]);

  const uploadImageFromPC = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const result = e.target?.result as string;
          if (result) {
            addImage(result);
          }
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  }, [addImage]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    acceptedFiles.forEach((file) => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const result = e.target?.result as string;
          if (result) {
            addImage(result);
          }
        };
        reader.readAsDataURL(file);
      }
    });
  }, [addImage]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp']
    },
    noClick: true,
  });

  const setLink = useCallback(() => {
    if (linkUrl && editor) {
      editor.chain().focus().extendMarkRange('link').setLink({ href: linkUrl }).run();
      setLinkUrl('');
      setShowLinkInput(false);
    }
  }, [editor, linkUrl]);

  const createTable = useCallback(() => {
    if (editor) {
      editor.chain().focus().insertTable({
        rows: tableRows,
        cols: tableCols,
        withHeaderRow: hasHeader
      }).run();
      setShowTableCreator(false);
    }
  }, [editor, tableRows, tableCols, hasHeader]);

  const addTableRow = useCallback(() => {
    if (editor) {
      editor.chain().focus().addRowAfter().run();
    }
  }, [editor]);

  const deleteTableRow = useCallback(() => {
    if (editor) {
      editor.chain().focus().deleteRow().run();
    }
  }, [editor]);

  const addTableColumn = useCallback(() => {
    if (editor) {
      editor.chain().focus().addColumnAfter().run();
    }
  }, [editor]);

  const deleteTableColumn = useCallback(() => {
    if (editor) {
      editor.chain().focus().deleteColumn().run();
    }
  }, [editor]);

  const deleteTable = useCallback(() => {
    if (editor) {
      editor.chain().focus().deleteTable().run();
    }
  }, [editor]);

  const setTextColorCommand = useCallback(() => {
    if (editor) {

      const applied = editor.chain().focus().setColor(textColor).run();
      if (!applied) {
        editor.chain().focus().setMark('textStyle', { color: textColor }).run();
      }
    }
  }, [editor, textColor]);

  const setHighlightCommand = useCallback(() => {
    if (editor) {
      editor.chain().focus().setHighlight({ color: highlightColor }).run();
    }
  }, [editor, highlightColor]);

  const addHorizontalRule = useCallback(() => {
    if (editor) {
      editor.chain().focus().setHorizontalRule().run();
    }
  }, [editor]);

  if (!mounted) {
    return (
      <div className="space-y-3">
        {label && (
          <label className="block text-sm font-medium text-gray-700">
            {label}
            {required && <span className="text-red-500 ml-1">*</span>}
          </label>
        )}
        <div className="min-h-[350px] border border-gray-300 rounded-lg p-4 bg-gray-50 flex items-center justify-center">
          <div className="text-gray-500 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-3"></div>
            Inicializando editor...
          </div>
        </div>
      </div>
    );
  }

  if (!editor) {
    return (
      <div className="space-y-3">
        {label && (
          <label className="block text-sm font-medium text-gray-700">
            {label}
            {required && <span className="text-red-500 ml-1">*</span>}
          </label>
        )}
        <div className="min-h-[350px] border border-gray-300 rounded-lg p-4 bg-gray-50 flex items-center justify-center">
          <div className="text-gray-500">Preparando editor...</div>
        </div>
      </div>
    );
  }

  const isTableActive = editor.isActive('table');

  return (
    <div className="space-y-3" {...getRootProps()}>
      <input {...getInputProps()} />

      {label && (
        <label className="block text-sm font-medium text-gray-700">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      <div className="border border-gray-300 rounded-t-lg bg-gray-50 p-3 space-y-3">

        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={`p-2 rounded ${editor.isActive('bold') ? 'bg-blue-100 text-blue-600 border border-blue-300' : 'hover:bg-gray-200'
              }`}
            title="Negrito (Ctrl+B)"
          >
            <Bold className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={`p-2 rounded ${editor.isActive('italic') ? 'bg-blue-100 text-blue-600 border border-blue-300' : 'hover:bg-gray-200'
              }`}
            title="Itálico (Ctrl+I)"
          >
            <Italic className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            className={`p-2 rounded ${editor.isActive('underline') ? 'bg-blue-100 text-blue-600 border border-blue-300' : 'hover:bg-gray-200'
              }`}
            title="Sublinhado"
          >
            <UnderlineIcon className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleStrike().run()}
            className={`p-2 rounded ${editor.isActive('strike') ? 'bg-blue-100 text-blue-600 border border-blue-300' : 'hover:bg-gray-200'
              }`}
            title="Tachado"
          >
            <Strikethrough className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1">
            <input
              type="color"
              value={textColor}
              onChange={(e) => setTextColor(e.target.value)}
              className="w-6 h-6 border border-gray-300 rounded cursor-pointer"
              title="Cor do texto"
            />
            <button
              type="button"
              onClick={setTextColorCommand}
              className="p-1 rounded hover:bg-gray-200"
              title="Aplicar cor do texto"
            >
              <Palette className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            <input
              type="color"
              value={highlightColor}
              onChange={(e) => setHighlightColor(e.target.value)}
              className="w-6 h-6 border border-gray-300 rounded cursor-pointer"
              title="Cor de fundo"
            />
            <button
              type="button"
              onClick={setHighlightCommand}
              className="p-1 rounded hover:bg-gray-200"
              title="Aplicar marca-texto"
            >
              <Highlighter className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => editor.chain().focus().setTextAlign('left').run()}
            className={`p-2 rounded ${editor.isActive({ textAlign: 'left' }) ? 'bg-blue-100 text-blue-600 border border-blue-300' : 'hover:bg-gray-200'
              }`}
            title="Alinhar à esquerda"
          >
            <AlignLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().setTextAlign('center').run()}
            className={`p-2 rounded ${editor.isActive({ textAlign: 'center' }) ? 'bg-blue-100 text-blue-600 border border-blue-300' : 'hover:bg-gray-200'
              }`}
            title="Centralizar"
          >
            <AlignCenter className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().setTextAlign('right').run()}
            className={`p-2 rounded ${editor.isActive({ textAlign: 'right' }) ? 'bg-blue-100 text-blue-600 border border-blue-300' : 'hover:bg-gray-200'
              }`}
            title="Alinhar à direita"
          >
            <AlignRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().setTextAlign('justify').run()}
            className={`p-2 rounded ${editor.isActive({ textAlign: 'justify' }) ? 'bg-blue-100 text-blue-600 border border-blue-300' : 'hover:bg-gray-200'
              }`}
            title="Justificar"
          >
            <AlignJustify className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            className={`p-2 rounded ${editor.isActive('heading', { level: 1 }) ? 'bg-blue-100 text-blue-600 border border-blue-300' : 'hover:bg-gray-200'
              }`}
            title="Título 1"
          >
            <Heading1 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            className={`p-2 rounded ${editor.isActive('heading', { level: 2 }) ? 'bg-blue-100 text-blue-600 border border-blue-300' : 'hover:bg-gray-200'
              }`}
            title="Título 2"
          >
            <Heading2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            className={`p-2 rounded ${editor.isActive('heading', { level: 3 }) ? 'bg-blue-100 text-blue-600 border border-blue-300' : 'hover:bg-gray-200'
              }`}
            title="Título 3"
          >
            <Heading3 className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={`p-2 rounded ${editor.isActive('bulletList') ? 'bg-blue-100 text-blue-600 border border-blue-300' : 'hover:bg-gray-200'
              }`}
            title="Lista com marcadores"
          >
            <List className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={`p-2 rounded ${editor.isActive('orderedList') ? 'bg-blue-100 text-blue-600 border border-blue-300' : 'hover:bg-gray-200'
              }`}
            title="Lista numerada"
          >
            <ListOrdered className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleTaskList().run()}
            className={`p-2 rounded ${editor.isActive('taskList') ? 'bg-blue-100 text-blue-600 border border-blue-300' : 'hover:bg-gray-200'
              }`}
            title="Lista de tarefas"
          >
            <CheckSquare className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            className={`p-2 rounded ${editor.isActive('blockquote') ? 'bg-blue-100 text-blue-600 border border-blue-300' : 'hover:bg-gray-200'
              }`}
            title="Citação"
          >
            <Quote className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={addHorizontalRule}
            className="p-2 rounded hover:bg-gray-200"
            title="Linha horizontal"
          >
            <HorizontalRuleIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-1">

          <button
            type="button"
            onClick={() => setShowTableCreator(!showTableCreator)}
            className={`p-2 rounded ${showTableCreator ? 'bg-blue-100 text-blue-600 border border-blue-300' : 'hover:bg-gray-200'}`}
            title="Criar nova tabela"
          >
            <TableIcon className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={uploadImageFromPC}
            className="p-2 rounded hover:bg-gray-200"
            title="Upload de imagem do computador"
          >
            <Upload className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowLinkInput(!showLinkInput)}
            className={`p-2 rounded ${showLinkInput ? 'bg-blue-100 text-blue-600 border border-blue-300' : 'hover:bg-gray-200'}`}
            title="Inserir link"
          >
            <LinkIcon className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().undo().run()}
            className="p-2 rounded hover:bg-gray-200 ml-auto"
            title="Desfazer (Ctrl+Z)"
          >
            <Undo className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => editor.chain().focus().redo().run()}
            className="p-2 rounded hover:bg-gray-200"
            title="Refazer (Ctrl+Y)"
          >
            <Redo className="w-4 h-4" />
          </button>
        </div>

        {isTableActive && (
          <div className="p-2 bg-blue-50 rounded border border-blue-200">
            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-sm font-medium text-blue-700 mr-2">Tabela:</span>
              <button
                type="button"
                onClick={addTableRow}
                className="p-1 rounded hover:bg-blue-100 text-blue-600"
                title="Adicionar linha"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={deleteTableRow}
                className="p-1 rounded hover:bg-blue-100 text-blue-600"
                title="Remover linha"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={addTableColumn}
                className="p-1 rounded hover:bg-blue-100 text-blue-600"
                title="Adicionar coluna"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={deleteTableColumn}
                className="p-1 rounded hover:bg-blue-100 text-blue-600"
                title="Remover coluna"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={deleteTable}
                className="p-1 rounded hover:bg-red-100 text-red-600 ml-2"
                title="Excluir tabela"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {showTableCreator && (
          <div className="p-3 bg-white rounded border border-blue-200">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-gray-700">Criar Nova Tabela</h4>
              <button
                type="button"
                onClick={() => setShowTableCreator(false)}
                className="p-1 rounded hover:bg-gray-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Linhas
                </label>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={tableRows}
                  onChange={(e) => setTableRows(parseInt(e.target.value) || 1)}
                  className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Colunas
                </label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={tableCols}
                  onChange={(e) => setTableCols(parseInt(e.target.value) || 1)}
                  className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
                />
              </div>
            </div>

            <div className="flex items-center mb-3">
              <input
                type="checkbox"
                id="hasHeader"
                checked={hasHeader}
                onChange={(e) => setHasHeader(e.target.checked)}
                className="mr-2"
              />
              <label htmlFor="hasHeader" className="text-sm text-gray-700">
                Incluir linha de cabeçalho
              </label>
            </div>

            <div className="mb-3 p-2 bg-gray-50 rounded border">
              <p className="text-sm text-gray-600 mb-2">Preview:</p>
              <div className="inline-block border border-gray-300">
                {Array.from({ length: hasHeader ? tableRows + 1 : tableRows }).map((_, rowIndex) => (
                  <div key={rowIndex} className="flex">
                    {Array.from({ length: tableCols }).map((_, colIndex) => (
                      <div
                        key={colIndex}
                        className={`w-6 h-6 border border-gray-300 ${hasHeader && rowIndex === 0 ? 'bg-gray-200' : 'bg-white'
                          }`}
                      />
                    ))}
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {tableRows} × {tableCols} {hasHeader ? '(com cabeçalho)' : ''}
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={createTable}
                className="px-3 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600"
              >
                Criar Tabela
              </button>
              <button
                type="button"
                onClick={() => setShowTableCreator(false)}
                className="px-3 py-1 text-sm bg-gray-500 text-white rounded hover:bg-gray-600"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {showLinkInput && (
          <div className="flex items-center gap-2 p-2 bg-white rounded border">
            <input
              type="text"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="URL do link"
              className="flex-1 px-2 py-1 text-sm border border-gray-300 rounded"
            />
            <button
              type="button"
              onClick={setLink}
              className="px-3 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600"
            >
              Aplicar
            </button>
            <button
              type="button"
              onClick={() => {
                editor.chain().focus().unsetLink().run();
                setShowLinkInput(false);
              }}
              className="px-3 py-1 text-sm bg-red-500 text-white rounded hover:bg-red-600"
            >
              Remover
            </button>
            <button
              type="button"
              onClick={() => setShowLinkInput(false)}
              className="px-3 py-1 text-sm bg-gray-500 text-white rounded hover:bg-gray-600"
            >
              Cancelar
            </button>
          </div>
        )}
      </div>

      <div className={`border border-gray-300 border-t-0 rounded-b-lg bg-white relative ${isDragActive ? 'border-2 border-blue-300 border-dashed bg-blue-50' : ''
        }`}>
        {isDragActive && (
          <div className="absolute inset-0 bg-blue-50 bg-opacity-90 flex items-center justify-center z-10 rounded-b-lg">
            <div className="text-center">
              <Upload className="w-12 h-12 text-blue-500 mx-auto mb-2" />
              <p className="text-blue-600 font-medium">Solte a imagem aqui</p>
              <p className="text-blue-500 text-sm">PNG, JPG, GIF até 10MB</p>
            </div>
          </div>
        )}
        <EditorContent editor={editor} className="tiptap-content" />
      </div>
      <style>{`
        .tiptap-content h1 { font-size: 1.5rem; line-height: 2rem; font-weight: 700; margin: 0.75rem 0; }
        .tiptap-content h2 { font-size: 1.25rem; line-height: 1.75rem; font-weight: 700; margin: 0.75rem 0; }
        .tiptap-content h3 { font-size: 1.125rem; line-height: 1.75rem; font-weight: 600; margin: 0.5rem 0; }
        .tiptap-content p { margin: 0.5rem 0; }
        .tiptap-content ul { list-style: disc; padding-left: 1.25rem; margin: 0.5rem 0; }
        .tiptap-content ol { list-style: decimal; padding-left: 1.25rem; margin: 0.5rem 0; }
        .tiptap-content blockquote { border-left: 4px solid #e5e7eb; padding-left: 0.75rem; color: #374151; margin: 0.5rem 0; }
        .tiptap-content table { border-collapse: collapse; width: 100%; margin: 0.75rem 0; }
        .tiptap-content table th, .tiptap-content table td { border: 1px solid #e5e7eb; padding: 0.25rem 0.5rem; }
        .tiptap-content a { text-decoration: underline; }
      `}</style>

      <div className="text-xs text-gray-500">
        💡 Dica: Use os controles de fonte para alterar tamanho e família das letras.
        Arraste e solte imagens ou use o botão de upload.
      </div>
    </div>
  );
}