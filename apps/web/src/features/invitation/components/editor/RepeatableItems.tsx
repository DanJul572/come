"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { useFieldIssue } from "./issues-context";

interface RepeatableItemsProps {
  /** Form name of the list, e.g. "acara.data.items". */
  name: string;
  /** Singular noun for headings and buttons, e.g. "Acara" → "Acara 1", "Tambah Acara". */
  noun: string;
  min: number;
  max: number;
  /** Value of a newly added item. */
  createItem: () => Record<string, unknown>;
  /** Field shown next to the item number, e.g. "namaAcara" → "Acara 1 · Akad Nikah". */
  titleField?: string;
  /** Fields of one item. */
  renderItem: (index: number) => ReactNode;
}

/**
 * A list of items that can be added, removed and reordered (rule 10): by dragging the
 * handle (mouse, touch, or keyboard: Space then arrow keys) or with the arrow buttons,
 * within the limits of the category definition.
 */
export function RepeatableItems({ name, noun, min, max, createItem, titleField, renderItem }: RepeatableItemsProps) {
  const { control } = useFormContext();
  const { fields, append, remove, move } = useFieldArray({ control, name });
  const listIssue = useFieldIssue(name);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = fields.findIndex((field) => field.id === active.id);
    const to = fields.findIndex((field) => field.id === over.id);
    if (from >= 0 && to >= 0) move(from, to);
  }

  const lower = noun.toLowerCase();

  return (
    <div className="space-y-3">
      {fields.length === 0 ? (
        <p className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
          Belum ada {lower}.{min > 0 ? ` Minimal ${min} ${lower} sebelum undangan diaktifkan.` : ""}
        </p>
      ) : null}

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={fields.map((field) => field.id)} strategy={verticalListSortingStrategy}>
          <ol className="space-y-3">
            {fields.map((field, index) => (
              <SortableItem
                key={field.id}
                id={field.id}
                heading={<ItemHeading name={name} index={index} noun={noun} titleField={titleField} />}
                canMoveUp={index > 0}
                canMoveDown={index < fields.length - 1}
                onMoveUp={() => move(index, index - 1)}
                onMoveDown={() => move(index, index + 1)}
                onRemove={() => remove(index)}
                label={`${noun} ${index + 1}`}
              >
                {renderItem(index)}
              </SortableItem>
            ))}
          </ol>
        </SortableContext>
      </DndContext>

      {listIssue ? (
        <p className={cn("text-sm", listIssue.severity === "error" ? "text-destructive" : "text-amber-700")}>
          {listIssue.message}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" onClick={() => append(createItem())} disabled={fields.length >= max}>
          <Plus />
          Tambah {noun}
        </Button>
        <span className="text-xs text-muted-foreground">
          {fields.length}/{max} {lower}
        </span>
      </div>
    </div>
  );
}

function ItemHeading({ name, index, noun, titleField }: { name: string; index: number; noun: string; titleField?: string | undefined }) {
  const { control } = useFormContext();
  const title: unknown = useWatch({ control, name: titleField ? `${name}.${index}.${titleField}` : name, disabled: !titleField });
  return (
    <span>
      {noun} {index + 1}
      {titleField && typeof title === "string" && title.trim() ? (
        <span className="font-normal text-muted-foreground"> · {title.trim()}</span>
      ) : null}
    </span>
  );
}

function SortableItem({
  id,
  heading,
  label,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  onRemove,
  children,
}: {
  id: string;
  heading: ReactNode;
  label: string;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
  children: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("rounded-md border bg-background", isDragging && "relative z-10 shadow-lg")}
    >
      <div className="flex items-center gap-2 border-b bg-muted/40 px-2 py-1.5">
        <button
          ref={setActivatorNodeRef}
          type="button"
          className="cursor-grab touch-none rounded px-1.5 py-1 text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
          aria-label={`Geser untuk mengurutkan ${label}`}
          {...attributes}
          {...listeners}
        >
          <span aria-hidden="true">⠿</span>
        </button>
        <p className="min-w-0 flex-1 truncate text-sm font-medium">{heading}</p>
        <Button variant="ghost" className="h-8 px-2" onClick={onMoveUp} disabled={!canMoveUp} aria-label={`Naikkan ${label}`}>
          ↑
        </Button>
        <Button
          variant="ghost"
          className="h-8 px-2"
          onClick={onMoveDown}
          disabled={!canMoveDown}
          aria-label={`Turunkan ${label}`}
        >
          ↓
        </Button>
        <Button variant="ghost" className="h-8 px-2 text-destructive" onClick={onRemove} aria-label={`Hapus ${label}`}>
          Hapus
        </Button>
      </div>
      <div className="space-y-4 p-4">{children}</div>
    </li>
  );
}
