"use client";

import { createInvitationSchema, type TemplateSummary } from "@come/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { useCategories } from "@/features/category";
import { useTemplates } from "@/features/template";
import { applyApiError } from "@/shared/lib/form-errors";
import { formatRupiah } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Alert } from "@/shared/ui/alert";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import { FormField } from "@/shared/ui/form-field";
import { Input } from "@/shared/ui/input";
import { LoadError } from "@/shared/ui/load-error";
import { useCreateInvitation } from "../queries/mutations";
import { SlugStatus } from "./SlugStatus";

type FormInput = z.input<typeof createInvitationSchema>;
type FormOutput = z.output<typeof createInvitationSchema>;

const STEPS = ["Kategori", "Template", "Slug & pemesan"] as const;

/**
 * /admin/undangan/baru (§4.1, §8): category → template (active only) → slug and customer.
 * The new invitation is a DRAF with the category's default content; the admin lands
 * on its detail page to fill in the content.
 */
export function CreateInvitationWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [categoryCode, setCategoryCode] = useState("");
  const [templateSlug, setTemplateSlug] = useState("");
  const categories = useCategories();
  const templates = useTemplates({ category: categoryCode || undefined, active: true });
  const create = useCreateInvitation();

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(createInvitationSchema),
    defaultValues: { categoryCode: "", templateSlug: "", slug: "", customerName: "", customerPhone: "" },
  });
  const slug = useWatch({ control, name: "slug" });

  const chosenCategory = categories.data?.find((category) => category.code === categoryCode);
  const selectable = (templates.data ?? []).filter((template) => template.isAvailable);
  const chosenTemplate = selectable.find((template) => template.slug === templateSlug);

  const onSubmit = handleSubmit(async (input) => {
    try {
      const invitation = await create.mutateAsync(input);
      router.push(`/admin/undangan/${invitation.id}`);
    } catch (error) {
      applyApiError(error, setError, ["slug", "customerName", "customerPhone", "templateSlug", "categoryCode"]);
    }
  });

  return (
    <div className="max-w-3xl space-y-6">
      <Link href="/admin/undangan" className="text-sm text-muted-foreground hover:text-foreground">
        ← Kembali ke daftar undangan
      </Link>
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">Buat Undangan</h1>
        <p className="text-sm text-muted-foreground">
          Undangan dibuat sebagai draf dengan konten awal dari kategori. Konten diisi setelah ini.
        </p>
      </div>

      <ol className="flex flex-wrap gap-2 text-sm" aria-label="Langkah">
        {STEPS.map((label, index) => (
          <li
            key={label}
            aria-current={index === step ? "step" : undefined}
            className={cn(
              "rounded-full border px-3 py-1",
              index === step ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground",
            )}
          >
            {index + 1}. {label}
          </li>
        ))}
      </ol>

      {step === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Pilih kategori</CardTitle>
            <CardDescription>Kategori tidak bisa diubah setelah undangan dibuat.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {categories.isPending ? <p className="text-sm text-muted-foreground">Memuat…</p> : null}
            {categories.isError ? (
              <LoadError message={categories.error.message} onRetry={() => void categories.refetch()} />
            ) : null}
            <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Kategori">
              {categories.data?.map((category) => (
                <ChoiceCard
                  key={category.code}
                  selected={category.code === categoryCode}
                  onSelect={() => {
                    if (category.code !== categoryCode) {
                      setTemplateSlug("");
                      setValue("templateSlug", "");
                    }
                    setCategoryCode(category.code);
                    setValue("categoryCode", category.code);
                  }}
                >
                  <p className="font-medium">{category.label}</p>
                  <p className="text-sm text-muted-foreground">{category.sectionCount} section</p>
                </ChoiceCard>
              ))}
            </div>
            <div className="flex justify-end">
              <Button disabled={!categoryCode} onClick={() => setStep(1)}>
                Lanjut
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {step === 1 ? (
        <Card>
          <CardHeader>
            <CardTitle>Pilih template</CardTitle>
            <CardDescription>
              Template aktif kategori {chosenCategory?.label}. Template bisa diganti nanti di tab Pengaturan.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {templates.isPending ? <p className="text-sm text-muted-foreground">Memuat…</p> : null}
            {templates.isError ? (
              <LoadError message={templates.error.message} onRetry={() => void templates.refetch()} />
            ) : null}
            {templates.isSuccess && selectable.length === 0 ? (
              <Alert variant="warning">
                Belum ada template aktif untuk kategori ini. Isi harga dan aktifkan template di halaman{" "}
                <Link href="/admin/template" className="underline">
                  Template
                </Link>
                .
              </Alert>
            ) : null}
            <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Template">
              {selectable.map((template) => (
                <TemplateCard
                  key={template.slug}
                  template={template}
                  selected={template.slug === templateSlug}
                  onSelect={() => {
                    setTemplateSlug(template.slug);
                    setValue("templateSlug", template.slug);
                  }}
                />
              ))}
            </div>
            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStep(0)}>
                Kembali
              </Button>
              <Button disabled={!chosenTemplate} onClick={() => setStep(2)}>
                Lanjut
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {step === 2 ? (
        <Card>
          <CardHeader>
            <CardTitle>Slug & data pemesan</CardTitle>
            <CardDescription>
              {chosenCategory?.label} · {chosenTemplate?.name}. Slug masih bisa diubah selama undangan berstatus draf.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} noValidate className="space-y-4">
              {errors.root?.server ? <Alert variant="error">{errors.root.server.message}</Alert> : null}
              {errors.templateSlug || errors.categoryCode ? (
                <Alert variant="error">{errors.templateSlug?.message ?? errors.categoryCode?.message}</Alert>
              ) : null}

              <FormField id="slug" label="Slug (alamat undangan)" error={errors.slug?.message}>
                <Input
                  id="slug"
                  autoComplete="off"
                  placeholder="budi-ani"
                  aria-invalid={!!errors.slug}
                  aria-describedby="slug-error slug-status"
                  {...register("slug")}
                />
                <SlugStatus id="slug-status" slug={slug} />
              </FormField>
              <FormField id="customerName" label="Nama pemesan (opsional)" error={errors.customerName?.message}>
                <Input
                  id="customerName"
                  autoComplete="off"
                  aria-invalid={!!errors.customerName}
                  aria-describedby="customerName-error"
                  {...register("customerName")}
                />
              </FormField>
              <FormField id="customerPhone" label="Nomor WA pemesan (opsional)" error={errors.customerPhone?.message}>
                <Input
                  id="customerPhone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="off"
                  placeholder="0812-3456-7890"
                  aria-invalid={!!errors.customerPhone}
                  aria-describedby="customerPhone-error"
                  {...register("customerPhone")}
                />
              </FormField>

              <div className="flex justify-between">
                <Button variant="outline" onClick={() => setStep(1)} disabled={isSubmitting}>
                  Kembali
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Membuat…" : "Buat Undangan"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function ChoiceCard({
  selected,
  onSelect,
  children,
  className,
}: {
  selected: boolean;
  onSelect: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "rounded-lg border p-4 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
        selected ? "border-primary ring-2 ring-primary" : "",
        className,
      )}
    >
      {children}
    </button>
  );
}

function TemplateCard({
  template,
  selected,
  onSelect,
}: {
  template: TemplateSummary;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <ChoiceCard selected={selected} onSelect={onSelect} className="space-y-2 p-3">
      {template.thumbnailUrl ? (
        <img
          src={template.thumbnailUrl}
          alt=""
          width={300}
          height={400}
          loading="lazy"
          className="aspect-3/4 w-full rounded border object-cover"
        />
      ) : null}
      <p className="font-medium">{template.name}</p>
      <p className="text-sm text-muted-foreground">{formatRupiah(template.price)}</p>
    </ChoiceCard>
  );
}
