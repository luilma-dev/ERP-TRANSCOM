'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import {
  EyeIcon,
  EyeSlashIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { errorMessage, identityRequest } from '@/lib/identity';

export default function SignIn() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      await identityRequest('login', 'POST', {
        login: form.get('login'),
        password: form.get('password'),
        rememberMe,
      });
      router.replace('/');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-dvh bg-background p-3 sm:p-5 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:gap-6">
      <aside className="luma-panel-enter relative hidden flex-col justify-between overflow-hidden rounded-4xl bg-sidebar p-9 text-sidebar-foreground lg:flex xl:p-11">
        <div
          aria-hidden="true"
          className="luma-login-orb-a pointer-events-none absolute -top-32 -right-28 size-120 rounded-full blur-2xl"
        />
        <div
          aria-hidden="true"
          className="luma-login-orb-b pointer-events-none absolute -bottom-36 -left-24 size-112 rounded-full blur-2xl"
        />

        <div className="relative z-1">
          <Link
            href="/"
            className="inline-flex w-fit items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            <BrandMark />
          </Link>
        </div>

        <div className="relative z-1 max-w-lg">
          <h2 className="text-3xl leading-[1.15] font-semibold tracking-tight text-foreground xl:text-[2.25rem]">
            Gestão financeira e operacional em uma base única.
          </h2>
        </div>

        <p className="relative z-1 text-xs text-muted-foreground">
          TRANSCOM Transportes &amp; Comércio
        </p>
      </aside>

      <main className="flex flex-col justify-between py-2 sm:p-4 lg:justify-center lg:py-4">
        <div className="flex items-center justify-between px-1 lg:hidden">
          <Link href="/" className="inline-flex items-center gap-3 py-1">
            <BrandMark />
          </Link>
        </div>

        <section className="luma-page-enter mx-auto my-auto grid w-full max-w-md gap-6 rounded-4xl border border-border/55 bg-card p-6 sm:p-8">
          <header className="grid gap-1.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Entrar na TRANSCOM
            </h1>
            <p className="text-sm text-muted-foreground">
              Área restrita a colaboradores autorizados.
            </p>
          </header>

          <form onSubmit={submit} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="login-user">Login</Label>
              <Input
                id="login-user"
                name="login"
                className="h-10 px-4"
                placeholder="Seu login ou e-mail"
                autoComplete="username"
                maxLength={120}
                required
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="login-password">Senha</Label>
              <div className="relative">
                <Input
                  id="login-password"
                  className="peer h-10 px-4 pr-11"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  onChange={(event) => {
                    if (!event.currentTarget.value) setShowPassword(false);
                  }}
                  maxLength={128}
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="reveal-toggle absolute inset-y-0 right-0 w-10 cursor-pointer items-center justify-center rounded-r-3xl text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                >
                  {showPassword ? (
                    <EyeSlashIcon
                      size={18}
                      weight="regular"
                      aria-hidden="true"
                    />
                  ) : (
                    <EyeIcon size={18} weight="regular" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-0.5">
              <Label
                htmlFor="remember-me"
                className="cursor-pointer font-normal text-muted-foreground"
              >
                Manter conectado
              </Label>
              <Switch
                id="remember-me"
                checked={rememberMe}
                onCheckedChange={setRememberMe}
              />
            </div>

            {error && (
              <div
                role="alert"
                className="luma-panel-enter flex items-center gap-2.5 rounded-3xl bg-destructive/10 px-4 py-2.5 text-sm font-medium text-destructive"
              >
                <WarningCircleIcon
                  size={18}
                  aria-hidden="true"
                  className="shrink-0"
                />
                <span>{error}</span>
              </div>
            )}

            <Button
              type="submit"
              size="lg"
              disabled={busy}
              className="mt-1 w-full"
            >
              Entrar
            </Button>
          </form>
        </section>

        <span className="lg:hidden" aria-hidden="true" />
      </main>
    </div>
  );
}

function BrandMark() {
  return (
    <Image
      src="/transcom-logo.png"
      alt="TRANSCOM — Transportes & Comércio"
      width={975}
      height={754}
      priority
      className="h-12 w-auto lg:h-16"
    />
  );
}
