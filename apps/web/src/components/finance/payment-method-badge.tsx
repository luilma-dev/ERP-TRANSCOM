import Image from 'next/image';
import { BankIcon, MoneyIcon } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';

export type PaymentInstitutionKey =
  | 'a_definir'
  | 'dinheiro'
  | 'banco_do_brasil'
  | 'bradesco'
  | 'itau'
  | 'itau_unibanco'
  | 'basa'
  | 'caixa';

type InstitutionMeta = {
  label: string;
  logoSrc?: string;
  logoFit?: 'padded' | 'transparent' | 'tile';
};

export const institutions: Record<PaymentInstitutionKey, InstitutionMeta> = {
  a_definir: {
    label: 'A definir',
  },
  dinheiro: {
    label: 'Dinheiro em espécie',
  },
  banco_do_brasil: {
    label: 'Banco do Brasil',
    logoSrc: '/banks/00000000.png',
    logoFit: 'tile',
  },
  basa: {
    label: 'BASA',
    logoSrc: '/banks/04902979.png',
    logoFit: 'transparent',
  },
  bradesco: {
    label: 'Bradesco',
    logoSrc: '/banks/60746948.png',
    logoFit: 'padded',
  },
  caixa: {
    label: 'Caixa',
    logoSrc: '/banks/00360305.png',
    logoFit: 'tile',
  },
  itau: {
    label: 'Itaú',
    logoSrc: '/banks/60701190.png',
    logoFit: 'padded',
  },
  itau_unibanco: {
    label: 'Itaú Unibanco',
    logoSrc: '/banks/itau-unibanco.png',
    logoFit: 'padded',
  },
};

/**
 * Ícone da instituição bancária ou de dinheiro em espécie, mantendo proporção
 * visual uniforme sem caixas ou bordas redundantes em volta dos logotipos.
 * Renderizado com `unoptimized` e tamanho explícito para preservar a nitidez
 * nativa dos PNGs 256x256 sem recompressão do `/_next/image` nem CSS scale.
 */
export function InstitutionIcon({
  institution,
  size = 'md',
  className,
}: {
  institution: PaymentInstitutionKey;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const meta = institutions[institution];
  const slotSize = size === 'sm' ? 'size-6' : 'size-7';
  const tileRadius = size === 'sm' ? 'rounded-[6px]' : 'rounded-[7px]';

  if (meta.logoSrc) {
    if (meta.logoFit === 'padded' || meta.logoFit === 'transparent') {
      const logoSize =
        meta.logoFit === 'padded'
          ? size === 'sm'
            ? 'size-7 max-w-none'
            : 'size-8 max-w-none'
          : size === 'sm'
            ? 'size-5'
            : 'size-6';

      return (
        <span
          className={cn(
            'inline-flex shrink-0 items-center justify-center',
            slotSize,
          )}
        >
          <Image
            src={meta.logoSrc}
            alt=""
            width={256}
            height={256}
            unoptimized
            className={cn('shrink-0 object-contain', logoSize)}
          />
        </span>
      );
    }

    return (
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center',
          slotSize,
        )}
      >
        <span
          className={cn(
            'block shrink-0 overflow-hidden',
            size === 'sm' ? 'size-5' : 'size-6',
            tileRadius,
          )}
        >
          <Image
            src={meta.logoSrc}
            alt=""
            width={256}
            height={256}
            unoptimized
            className="size-full object-cover"
          />
        </span>
      </span>
    );
  }

  if (institution === 'a_definir') {
    return (
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center text-muted-foreground/75',
          slotSize,
          className,
        )}
      >
        <BankIcon
          size={size === 'sm' ? 16 : 19}
          weight="duotone"
          aria-hidden="true"
        />
      </span>
    );
  }

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center',
        slotSize,
      )}
    >
      <span
        className={cn(
          'status-pill-paid inline-flex shrink-0 items-center justify-center',
          size === 'sm' ? 'size-5' : 'size-6',
          tileRadius,
        )}
      >
        <MoneyIcon
          size={size === 'sm' ? 14 : 15}
          weight="duotone"
          aria-hidden="true"
        />
      </span>
    </span>
  );
}

/**
 * Exibe o logotipo oficial do banco (via `logos-bancos-br`) ou ícone de espécie
 * com o nome da instituição e o meio de pagamento empilhados com clareza.
 */
export function PaymentMethodBadge({
  institution,
  method,
}: {
  institution: PaymentInstitutionKey;
  method?: string;
}) {
  const meta = institutions[institution];
  const isUndefinedAccount = institution === 'a_definir';
  const primaryLabel = isUndefinedAccount && method ? method : meta.label;
  const secondaryLabel = isUndefinedAccount
    ? method
      ? 'Conta a definir'
      : undefined
    : method;

  return (
    <div className="inline-flex items-center gap-2.5 whitespace-nowrap">
      <InstitutionIcon institution={institution} size="md" />

      <div className="flex flex-col items-start leading-tight">
        <span
          className={cn(
            'text-[13px] font-medium',
            isUndefinedAccount && !method
              ? 'text-muted-foreground'
              : 'text-foreground',
          )}
        >
          {primaryLabel}
        </span>
        {secondaryLabel ? (
          <span className="text-xs text-muted-foreground/85">
            {secondaryLabel}
          </span>
        ) : null}
      </div>
    </div>
  );
}
