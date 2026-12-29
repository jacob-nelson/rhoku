"use client";

import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";

import { Field } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/seed";
import { signInSchema, type SignInInput } from "@/lib/schemas";
import { useAcademy } from "@/lib/store";

const LAST_SLUG_KEY = "rhoku.academySlug";
const DEMO_SLUG = "tech-masters";

export function SignInScreen() {
  const { signIn } = useAcademy();
  const [formError, setFormError] = useState("");
  const hydratedSlug = useRef(false);
  const form = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { slug: "", email: "", password: "" },
  });

  useEffect(() => {
    if (hydratedSlug.current) return;
    hydratedSlug.current = true;
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get("slug")?.trim().toLowerCase() ?? "";
    const remembered = window.localStorage.getItem(LAST_SLUG_KEY) ?? "";
    const slug = fromQuery || remembered;
    if (slug && !form.getValues("slug")) form.setValue("slug", slug);
  }, [form]);

  async function submit(values: SignInInput) {
    const result = await signIn(values.slug, values.email, values.password);
    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    window.localStorage.setItem(LAST_SLUG_KEY, values.slug);
  }

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="font-heading text-3xl leading-10 font-bold">Sign in</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Enter the academy slug, then the staff email and password.
        </p>
      </div>
      <form className="grid gap-4" noValidate onSubmit={form.handleSubmit(submit)}>
        <Field
          label="Academy slug"
          htmlFor="slug"
          hint="The slug chosen when the academy was created, for example tech-masters or imat."
          error={form.formState.errors.slug?.message}
        >
          <Input
            id="slug"
            autoComplete="organization"
            {...form.register("slug")}
            aria-invalid={!!form.formState.errors.slug}
          />
        </Field>
        <Field label="Email" htmlFor="email" error={form.formState.errors.email?.message}>
          <Input
            id="email"
            type="email"
            autoComplete="username"
            {...form.register("email")}
            aria-invalid={!!form.formState.errors.email}
          />
        </Field>
        <Field label="Password" htmlFor="password" error={form.formState.errors.password?.message}>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            {...form.register("password")}
            aria-invalid={!!form.formState.errors.password}
          />
        </Field>
        {formError ? <p className="text-sm text-destructive">{formError}</p> : null}
        <div className="flex justify-end">
          <Button type="submit" className="w-fit">
            Sign in
          </Button>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          <Link href="/forgot-password" className="text-sm text-primary underline-offset-4 hover:underline">
            Forgot password
          </Link>
          <Link href="/platform/sign-in" className="text-sm text-primary underline-offset-4 hover:underline">
            Platform admin
          </Link>
        </div>
      </form>
      <div className="grid gap-2">
        <p className="text-xs text-muted-foreground">
          Tech Masters demo logins use slug {DEMO_SLUG} and password {DEMO_PASSWORD}.
          former@gotechmasters.com is deactivated.
        </p>
        <ul className="grid gap-2">
          {DEMO_ACCOUNTS.map((account) => (
            <li key={account.email}>
              <button
                type="button"
                className="flex w-full items-center justify-between rounded-lg bg-card px-3 py-2 text-left ring-1 ring-foreground/10 hover:bg-muted"
                onClick={async () => {
                  setFormError("");
                  const result = await signIn(DEMO_SLUG, account.email, DEMO_PASSWORD);
                  if (!result.ok) {
                    setFormError(result.message);
                    return;
                  }
                  window.localStorage.setItem(LAST_SLUG_KEY, DEMO_SLUG);
                }}
              >
                <span>
                  <span className="block text-sm font-medium">{account.name}</span>
                  <span className="text-xs text-muted-foreground">{account.role}</span>
                </span>
                <span className="text-xs text-muted-foreground">Enter</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
