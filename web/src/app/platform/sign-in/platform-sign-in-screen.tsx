"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Field } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PLATFORM_ACCOUNTS } from "@/lib/platform";
import { platformSignInSchema, type PlatformSignInInput } from "@/lib/schemas";
import { DEMO_PASSWORD } from "@/lib/demo/accounts";
import { useAcademy } from "@/lib/store";

export function PlatformSignInScreen() {
  const { platformSignIn } = useAcademy();
  const router = useRouter();
  const [formError, setFormError] = useState("");
  const form = useForm<PlatformSignInInput>({
    resolver: zodResolver(platformSignInSchema),
    defaultValues: { email: "", password: "" },
  });

  async function submit(values: PlatformSignInInput) {
    const result = await platformSignIn(values.email, values.password);
    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    router.replace("/platform");
  }

  return (
    <div className="grid min-h-full place-items-center px-6 py-12">
      <div className="grid w-full max-w-md gap-8">
        <div>
          <p className="text-xs text-muted-foreground">Rhoku</p>
          <h1 className="mt-2 font-heading text-3xl leading-10 font-bold">Platform sign in</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This login runs the service. It is not a staff role inside an academy.
          </p>
        </div>
        <form className="grid gap-4" noValidate onSubmit={form.handleSubmit(submit)}>
          <Field label="Email" htmlFor="email" error={form.formState.errors.email?.message}>
            <Input id="email" type="email" autoComplete="username" {...form.register("email")} />
          </Field>
          <Field label="Password" htmlFor="password" error={form.formState.errors.password?.message}>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              {...form.register("password")}
            />
          </Field>
          {formError ? <p className="text-sm text-destructive">{formError}</p> : null}
          <div className="flex justify-end">
            <Button type="submit" className="w-fit">
              Sign in
            </Button>
          </div>
        </form>
        <div className="grid gap-2">
          <p className="text-xs text-muted-foreground">Demo password: {DEMO_PASSWORD}.</p>
          <ul className="grid gap-2">
            {PLATFORM_ACCOUNTS.map((account) => (
              <li key={account.email}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between rounded-lg bg-card px-3 py-2 text-left ring-1 ring-foreground/10 hover:bg-muted"
                  onClick={async () => {
                    setFormError("");
                    const result = await platformSignIn(account.email, DEMO_PASSWORD);
                    if (!result.ok) {
                      setFormError(result.message);
                      return;
                    }
                    router.replace("/platform");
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
        <Link href="/sign-in" className="text-sm text-primary underline-offset-4 hover:underline">
          Academy desk sign in
        </Link>
      </div>
    </div>
  );
}
