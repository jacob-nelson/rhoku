"use client";

import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Field } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/demo/accounts";
import { signInSchema, type SignInInput } from "@/lib/schemas";
import { useAcademy } from "@/lib/store";

export function SignInScreen() {
  const { signIn } = useAcademy();
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState<SignInInput | null>(null);
  const [academies, setAcademies] = useState<Array<{ name: string; slug: string }>>([]);
  const form = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  async function complete(email: string, password: string, slug?: string) {
    const querySlug = new URLSearchParams(window.location.search).get("slug")?.trim().toLowerCase() ?? "";
    const result = await signIn(email, password, slug || querySlug || undefined);
    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    if ("academies" in result) {
      setPending({ email, password });
      setAcademies(result.academies);
      setFormError("");
    }
  }

  async function submit(values: SignInInput) {
    setFormError("");
    await complete(values.email, values.password);
  }

  if (pending && academies.length > 0) {
    return (
      <div className="grid gap-8">
        <div>
          <h1 className="font-heading text-3xl leading-10 font-bold">Choose an academy</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This email is used at more than one academy. Choose the desk to open.
          </p>
        </div>
        <ul className="grid gap-2">
          {academies.map((academy) => (
            <li key={academy.slug}>
              <button
                type="button"
                className="flex w-full items-center justify-between rounded-lg bg-card px-3 py-3 text-left ring-1 ring-foreground/10 hover:bg-muted"
                onClick={async () => {
                  setFormError("");
                  await complete(pending.email, pending.password, academy.slug);
                }}
              >
                <span className="text-sm font-medium">{academy.name}</span>
                <span className="text-xs text-muted-foreground">Enter</span>
              </button>
            </li>
          ))}
        </ul>
        {formError ? <p className="text-sm text-destructive">{formError}</p> : null}
        <button
          type="button"
          className="text-left text-sm text-primary underline-offset-4 hover:underline"
          onClick={() => {
            setPending(null);
            setAcademies([]);
            setFormError("");
          }}
        >
          Use a different login
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-8">
      <div>
        <h1 className="font-heading text-3xl leading-10 font-bold">Sign in</h1>
        <p className="mt-2 text-sm text-muted-foreground">Enter the staff email and password.</p>
      </div>
      <form className="grid gap-4" noValidate onSubmit={form.handleSubmit(submit)}>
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
          Tech Masters demo logins use password {DEMO_PASSWORD}. former@gotechmasters.com is deactivated.
        </p>
        <ul className="grid gap-2">
          {DEMO_ACCOUNTS.map((account) => (
            <li key={account.email}>
              <button
                type="button"
                className="flex w-full items-center justify-between rounded-lg bg-card px-3 py-2 text-left ring-1 ring-foreground/10 hover:bg-muted"
                onClick={async () => {
                  setFormError("");
                  await complete(account.email, DEMO_PASSWORD);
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
