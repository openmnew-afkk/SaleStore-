import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { checkPaymentStatusApi, createCheckoutApi } from '../lib/api';
import { openTelegramInvoice, openTelegramLinkSafe } from '../lib/telegram';
import {
  CrownGlassIcon,
  RocketGlassIcon,
  SbpBankIcon,
  SparkleStarIcon,
  StarsGlowIcon,
} from './AppIcons';
import type { PaymentProvider, ProductType } from '../types';

const PRODUCT_CARDS: Record<
  ProductType,
  {
    title: string;
    subtitle: string;
    stars: number;
    rub: number;
    features: string[];
  }
> = {
  pro_monthly: {
    title: 'PRIZMA PRO (30 дней)',
    subtitle: 'Полный список всех розыгрышей без ограничений',
    stars: 149,
    rub: 200,
    features: [
      'Открывает всю сетку розыгрышей (вместо первых 3)',
      'Доступ ко всем закрытым PRO-розыгрышам',
      'Премиум-бейдж PRIZMA PRO в профиле',
    ],
  },
  creator_standard: {
    title: '+1 запуск розыгрыша',
    subtitle: 'После 2 бесплатных запусков — для авторов и брендов',
    stars: 99,
    rub: 149,
    features: [
      '1 публикация розыгрыша с 2.5D-обложкой',
      'Проверка до 5 каналов-спонсоров и антибот',
      'Пост в канал с кнопкой участия',
    ],
  },
  creator_pro_pack: {
    title: 'Пакет создателя (3 запуска)',
    subtitle: 'Выгода для регулярных розыгрышей в канале',
    stars: 249,
    rub: 399,
    features: [
      '3 слота для создания розыгрышей',
      'Возможность закрытых PRO-розыгрышей',
      'Детальный список участников и честный выбор',
    ],
  },
  featured_boost: {
    title: 'Закреп в ТОП карусели',
    subtitle: 'Максимальный приток новой аудитории',
    stars: 349,
    rub: 499,
    features: [
      'Первые позиции на Главной странице',
      'Золотой бейдж «ТОП» на карточке приза',
      'Органический трафик из всех каналов',
    ],
  },
};

export const PaymentModal: React.FC = () => {
  const {
    paymentModal,
    closePaymentModal,
    initData,
    refreshUserProfile,
    refreshGiveaways,
    showToast,
  } = useApp();

  const [selectedProduct, setSelectedProduct] = useState<ProductType>(
    paymentModal.productType
  );
  const [loadingProvider, setLoadingProvider] =
    useState<PaymentProvider | null>(null);
  const [isConfirmingPayment, setIsConfirmingPayment] = useState(false);
  const [flashSuccess, setFlashSuccess] = useState(false);
  const [confirmedNote, setConfirmedNote] = useState<string | null>(null);
  const pollCancelledRef = useRef(false);

  const flashRays = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => {
        const angle = (i / 16) * Math.PI * 2;
        const dist = 85 + (i % 2) * 35;
        return {
          id: i,
          tx: `${Math.round(Math.cos(angle) * dist)}px`,
          ty: `${Math.round(Math.sin(angle) * dist)}px`,
          color:
            i % 3 === 0 ? '#38BDF8' : i % 3 === 1 ? '#A855F7' : '#FDE68A',
        };
      }),
    []
  );

  React.useEffect(() => {
    if (paymentModal.open) {
      pollCancelledRef.current = false;
      setSelectedProduct(paymentModal.productType);
      setFlashSuccess(false);
      setIsConfirmingPayment(false);
      setConfirmedNote(null);
    } else {
      pollCancelledRef.current = true;
    }
  }, [paymentModal.open, paymentModal.productType]);

  if (!paymentModal.open) return null;

  const currentSpec = PRODUCT_CARDS[selectedProduct];

  const triggerSuccessFlash = (credited: boolean) => {
    setIsConfirmingPayment(false);
    setFlashSuccess(true);
    setConfirmedNote(
      credited
        ? `${currentSpec.title} уже зачислен и активирован в вашем аккаунте!`
        : 'Платёж получен от Telegram — статус обновится в профиле в течение пары секунд.'
    );
    void refreshUserProfile();
    void refreshGiveaways();
    window.setTimeout(() => {
      if (!pollCancelledRef.current) {
        setFlashSuccess(false);
        closePaymentModal();
      }
    }, 1800);
  };

  const pollPaymentConfirmation = async (paymentId: string) => {
    setIsConfirmingPayment(true);
    let confirmed = false;

    for (let attempt = 0; attempt < 6; attempt++) {
      if (pollCancelledRef.current) return;
      try {
        const statusRes = await checkPaymentStatusApi(initData, paymentId);
        if (statusRes.status === 'paid') {
          confirmed = true;
          break;
        }
      } catch {
        // Retry softly while Telegram webhook delivers update
      }
      await new Promise((resolve) => window.setTimeout(resolve, 800));
    }

    if (pollCancelledRef.current) return;
    await Promise.all([refreshUserProfile(), refreshGiveaways()]);
    showToast(
      confirmed
        ? 'Оплата подтверждена и сразу зачислена!'
        : 'Оплата прошла — обновляем профиль...',
      confirmed ? 'success' : 'info'
    );
    triggerSuccessFlash(confirmed);
  };

  const handlePay = async (provider: PaymentProvider) => {
    if (loadingProvider || isConfirmingPayment || flashSuccess) return;
    if (!initData) {
      showToast('Откройте Mini App внутри Telegram для оплаты', 'warning');
      return;
    }

    setLoadingProvider(provider);
    try {
      const checkout = await createCheckoutApi(
        initData,
        provider,
        selectedProduct,
        paymentModal.targetGiveawayId
      );

      if (provider === 'telegram_stars' && checkout.invoiceUrl) {
        openTelegramInvoice(checkout.invoiceUrl, (status) => {
          if (status === 'paid') {
            void pollPaymentConfirmation(checkout.paymentId);
          } else if (status === 'cancelled') {
            showToast('Оплата отменена', 'info');
          } else if (status === 'failed') {
            showToast('Не удалось завершить оплату', 'warning');
          }
        });
      } else if (provider === 'sbp' && checkout.confirmationUrl) {
        openTelegramLinkSafe(checkout.confirmationUrl);
        showToast('Открыта страница оплаты СБП', 'info');
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Ошибка инициализации оплаты',
        'warning'
      );
    } finally {
      setLoadingProvider(null);
    }
  };

  const showCreatorTabs =
    paymentModal.productType === 'creator_standard' ||
    paymentModal.productType === 'creator_pro_pack';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Оплата тарифа"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center"
    >
      <div className="prism-card relative w-full max-w-[430px] overflow-hidden rounded-3xl p-5">
        {isConfirmingPayment ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="liquid-btn-accent flex h-14 w-14 items-center justify-center rounded-3xl">
              <Loader2 className="h-7 w-7 animate-spin text-white" />
            </div>
            <h3 className="mt-4 text-base font-extrabold tracking-tight">
              Подтверждаем зачисление...
            </h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Проверяем ответ платежа и сразу активируем тариф в аккаунте
            </p>
          </div>
        ) : flashSuccess ? (
          <div className="relative flex flex-col items-center justify-center py-10 text-center">
            {/* Prism Flash & Shockwave Ring */}
            <div
              aria-hidden="true"
              className="payment-flash-burst pointer-events-none absolute h-44 w-44 rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.55),rgba(168,85,247,0.45),rgba(253,230,138,0.3),transparent_70%)] blur-xl"
            />
            <div
              aria-hidden="true"
              className="payment-shockwave pointer-events-none absolute h-24 w-24 rounded-full border-2 border-[#38BDF8]"
            />
            {flashRays.map((ray) => (
              <span
                key={ray.id}
                className="confetti-shard pointer-events-none absolute h-2.5 w-2.5 rounded-full"
                style={
                  {
                    backgroundColor: ray.color,
                    '--tx': ray.tx,
                    '--ty': ray.ty,
                  } as React.CSSProperties
                }
              />
            ))}
            <div className="glow-cta relative z-10 flex h-16 w-16 items-center justify-center rounded-3xl shadow-xl">
              <CheckCircle2 className="h-9 w-9 text-white" />
            </div>
            <h3 className="relative z-10 mt-4 text-lg font-extrabold tracking-tight">
              Оплата подтверждена!
            </h3>
            <p className="relative z-10 mt-1 text-xs text-[var(--text-secondary)]">
              {confirmedNote || `${currentSpec.title} уже активирован в вашем аккаунте`}
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="gold-chip flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[#B45309] dark:text-[#E8C4A2]">
                  {selectedProduct === 'pro_monthly' ? (
                    <CrownGlassIcon className="h-5 w-5" />
                  ) : (
                    <RocketGlassIcon className="h-5 w-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-base font-extrabold tracking-tight">
                    {currentSpec.title}
                  </h2>
                  <p className="truncate text-[11px] text-[var(--text-secondary)]">
                    {currentSpec.subtitle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closePaymentModal}
                aria-label="Закрыть оплату"
                className="shrink-0 rounded-full bg-[var(--bg-input)] p-2 text-[var(--text-secondary)] active:scale-95 transition-transform"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {showCreatorTabs && (
              <div className="mt-3.5 grid grid-cols-2 gap-1.5 rounded-2xl bg-[var(--bg-input)] p-1">
                {(['creator_standard', 'creator_pro_pack'] as const).map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSelectedProduct(id)}
                    className={`rounded-xl py-2 text-xs font-bold transition-all ${
                      selectedProduct === id
                        ? 'glow-cta'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {id === 'creator_standard'
                      ? '1 запуск · 99 ★'
                      : '3 запуска · 249 ★'}
                  </button>
                ))}
              </div>
            )}

            <ul className="mt-4 space-y-2 rounded-2xl bg-[var(--bg-input)] p-3.5">
              {currentSpec.features.map((feat) => (
                <li
                  key={feat}
                  className="flex items-center gap-2 text-xs font-medium"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            {/* Payment Methods */}
            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                disabled={loadingProvider !== null}
                onClick={() => void handlePay('telegram_stars')}
                className="liquid-btn-accent group relative flex w-full items-center justify-between overflow-hidden rounded-full px-4 py-3.5 text-sm font-bold disabled:opacity-60"
              >
                <span className="inline-flex items-center gap-2">
                  {loadingProvider === 'telegram_stars' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <StarsGlowIcon className="h-4 w-4 text-amber-200" />
                  )}
                  Оплатить Telegram Stars
                </span>
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-extrabold">
                  {currentSpec.stars} ★
                </span>
              </button>

              <button
                type="button"
                disabled={loadingProvider !== null}
                onClick={() => void handlePay('sbp')}
                className="liquid-btn flex w-full items-center justify-between rounded-full px-4 py-3.5 text-sm font-bold disabled:opacity-60"
              >
                <span className="inline-flex items-center gap-2">
                  {loadingProvider === 'sbp' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <SbpBankIcon className="h-4 w-4 text-emerald-500" />
                  )}
                  Оплатить по СБП (QR)
                </span>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-extrabold text-emerald-500">
                  {currentSpec.rub} ₽
                </span>
              </button>
            </div>

            <p className="mt-3 flex items-center justify-center gap-1 text-center text-[10px] text-[var(--text-secondary)]">
              <SparkleStarIcon className="h-3 w-3 text-[#7C4DFF]" />
              Оплата через Telegram Stars зачисляется автоматически сразу после подтверждения
            </p>
          </>
        )}
      </div>
    </div>
  );
};
