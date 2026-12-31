"use client";

import React, { useState } from "react";
import { Plus, Trash2, Check, Sliders, X } from "lucide-react";
import {
  CustomSchemaDef,
  CustomSchemaFieldDef,
  CustomSchemaFieldType,
} from "@/lib/types";
import { slugifySchemaKey } from "@/lib/customSchemas";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Select } from "@/components/atoms/Select";
import { IconButton } from "@/components/atoms/IconButton";
import { cn } from "@/lib/utils";

export interface CustomSchemaBuilderProps {
  schemas: CustomSchemaDef[];
  selectedSchemaId: string | null;
  onSelectSchema: (schemaId: string | null) => void;
  onSaveSchema: (schema: CustomSchemaDef) => void;
  onDeleteSchema: (schemaId: string) => void;
}

function emptyField(idx: number): CustomSchemaFieldDef {
  return {
    id: `cf-${Date.now()}-${idx}`,
    key: `field_${idx}`,
    label: "",
    type: "text",
    hints: "",
  };
}

export function CustomSchemaBuilder({
  schemas,
  selectedSchemaId,
  onSelectSchema,
  onSaveSchema,
  onDeleteSchema,
}: CustomSchemaBuilderProps) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [fields, setFields] = useState<CustomSchemaFieldDef[]>([
    emptyField(1),
    emptyField(2),
  ]);

  const handleAddField = () => {
    setFields((prev) => [...prev, emptyField(prev.length + 1)]);
  };

  const handleUpdateField = (
    id: string,
    patch: Partial<CustomSchemaFieldDef>
  ) => {
    setFields((prev) =>
      prev.map((f) => {
        if (f.id !== id) return f;
        const nextLabel = patch.label !== undefined ? patch.label : f.label;
        return {
          ...f,
          ...patch,
          key: slugifySchemaKey(nextLabel),
        };
      })
    );
  };

  const handleRemoveField = (id: string) => {
    setFields((prev) => (prev.length > 1 ? prev.filter((f) => f.id !== id) : prev));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const validFields = fields
      .filter((f) => f.label.trim().length > 0)
      .map((f) => ({
        ...f,
        label: f.label.trim(),
        key: slugifySchemaKey(f.label),
        hints: f.hints.trim() || f.label.trim().toLowerCase(),
      }));

    if (!name.trim() || validFields.length === 0) return;

    const newSchema: CustomSchemaDef = {
      id: `schema-${Date.now().toString(36)}`,
      name: name.trim(),
      description:
        description.trim() || `Custom extraction template (${validFields.length} fields).`,
      fields: validFields,
      createdAt: new Date().toISOString(),
    };

    onSaveSchema(newSchema);
    onSelectSchema(newSchema.id);
    setCreating(false);
    setName("");
    setDescription("");
    setFields([emptyField(1), emptyField(2)]);
  };

  return (
    <div className="rounded-[var(--sd-radius-card)] border border-border bg-surface p-5 shadow-[var(--sd-shadow-card)] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
            <Sliders className="h-4 w-4 text-accent" />
            Extraction Schema Mode
          </h3>
          <p className="text-xs text-muted mt-0.5">
            Auto-classify among 10 built-in types (Invoices, Contracts, Resumes, Medical, KYC, etc.) or select/create your own schema.
          </p>
        </div>

        <Button
          type="button"
          variant={creating ? "secondary" : "secondary"}
          size="sm"
          onClick={() => setCreating((c) => !c)}
          leftIcon={creating ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
        >
          {creating ? "Close Builder" : "New Custom Schema"}
        </Button>
      </div>

      {/* Schema Selector Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => onSelectSchema(null)}
          className={cn(
            "text-left rounded-[12px] border p-3 transition-colors cursor-pointer",
            selectedSchemaId === null
              ? "border-accent bg-accent-tint/50"
              : "border-border bg-surface-subtle hover:border-border-strong"
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink">
              Auto-Detect Any Document
            </span>
            {selectedSchemaId === null && (
              <Check className="h-3.5 w-3.5 text-accent shrink-0" />
            )}
          </div>
          <p className="mt-1 text-[11px] text-muted">
            Automatically detects Invoices, POs, KYC, Contracts, Resumes, Medical Reports &amp; Statements.
          </p>
        </button>

        {schemas.map((schema) => {
          const active = selectedSchemaId === schema.id;
          return (
            <div
              key={schema.id}
              onClick={() => onSelectSchema(schema.id)}
              className={cn(
                "relative rounded-[12px] border p-3 transition-colors cursor-pointer",
                active
                  ? "border-accent bg-accent-tint/50"
                  : "border-border bg-surface-subtle hover:border-border-strong"
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-ink truncate">
                  {schema.name}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  {active && <Check className="h-3.5 w-3.5 text-accent" />}
                  {!schema.id.startsWith("schema-lease") &&
                    !schema.id.startsWith("schema-insurance") && (
                      <button
                        type="button"
                        aria-label={`Delete schema ${schema.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (active) onSelectSchema(null);
                          onDeleteSchema(schema.id);
                        }}
                        className="text-muted hover:text-danger p-0.5 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                </div>
              </div>
              <p className="mt-1 text-[11px] text-muted line-clamp-2">
                {schema.fields.map((f) => f.label).join(" · ")}
              </p>
            </div>
          );
        })}
      </div>

      {/* Inline Custom Schema Creator */}
      {creating && (
        <form
          onSubmit={handleSave}
          className="rounded-[16px] border border-border-strong bg-surface-subtle/60 p-4 sm:p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-ink">Schema Name</label>
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Shipping Bill of Lading"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-ink">Short Description</label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Extracts vessel, B/L no., port & freight value"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-ink">Fields to Extract</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleAddField}
                leftIcon={<Plus className="h-3.5 w-3.5" />}
              >
                Add Field
              </Button>
            </div>

            {fields.map((f, idx) => (
              <div
                key={f.id}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
              >
                <div className="sm:col-span-4">
                  <Input
                    required={idx === 0}
                    value={f.label}
                    onChange={(e) =>
                      handleUpdateField(f.id, { label: e.target.value })
                    }
                    placeholder={`Field ${idx + 1} label (e.g. Policy No)`}
                  />
                </div>
                <div className="sm:col-span-3">
                  <Select
                    aria-label="Field data type"
                    value={f.type}
                    onChange={(e) =>
                      handleUpdateField(f.id, {
                        type: e.target.value as CustomSchemaFieldType,
                      })
                    }
                    options={[
                      { label: "Text", value: "text" },
                      { label: "Currency / Amt", value: "currency" },
                      { label: "Date", value: "date" },
                      { label: "ID / Code", value: "identifier" },
                      { label: "Email / Phone", value: "contact" },
                    ]}
                    className="w-full"
                  />
                </div>
                <div className="sm:col-span-4">
                  <Input
                    value={f.hints}
                    onChange={(e) =>
                      handleUpdateField(f.id, { hints: e.target.value })
                    }
                    placeholder="Cue words (e.g. policy no, cert #)"
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <IconButton
                    aria-label="Remove field"
                    variant="danger"
                    size="sm"
                    disabled={fields.length <= 1}
                    onClick={() => handleRemoveField(f.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </IconButton>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setCreating(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Save &amp; Select Schema
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
