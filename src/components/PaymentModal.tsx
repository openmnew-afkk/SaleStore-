import React, { useState } from 'react';
import {
  CheckCircle2,
  Crown,
  Landmark,
  Loader2,
  Rocket,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { createCheckoutApi } from '../lib/api';
import { openTelegramInvoice, openTelegramLinkSafe } from '../lib/telegram';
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
    subtitle: 'Полный доступ ко всем закрытым розыгрышам',
    stars: 199,
    rub: 299,
    features: [
      'Участие во всех закрытых PRO-розыгрышах',
      'Приоритетный доступ к крупным мега-сетам',
      'Премиум-бейдж PRO в профиле',
    ],
  },
  creator_standard: {
    title: '+1 запуск розыгрыша',
    subtitle: 'Для блогеров, каналов и брендов',
    stars: 99,
    rub: 149,
    features: [
      '1 публикация розыгрыша с 2.5D-обложкой',
      'Проверка до 5 каналов-спонсоров',
      'Пост в канал с кнопкой участия',
    ],
  },
  creator_pro_pack: {
    title: 'Пакет создателя (3 запуска)',
    subtitle: 'Выгода для регулярных розыгрышей',
    stars: 249,
    rub: 399,
    features: [
      '3 слота для создания розыгрышей',
      'Возможность закрытых PRO-розыгрышей',
      'Реферальная система и честный рандом',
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

  React.useEffect(() => {
    if (paymentModal.open) {
      setSelectedProduct(paymentModal.productType);
    }
  }, [paymentModal.open, paymentModal.productType]);

  if (!paymentModal.open) return null;

  const currentSpec = PRODUCT_CARDS[selectedProduct];

  const handlePay = async (provider: PaymentProvider) => {
    if (loadingProvider) return;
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
            showToast('Оплата Telegram Stars прошла успешно!', 'success');
            void refreshUserProfile();
            void refreshGiveaways();
            closePaymentModal();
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
      <div className="prism-card w-full max-w-[430px] rounded-3xl p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="gold-chip flex h-10 w-10 items-center justify-center rounded-2xl text-[#B45309] dark:text-[#E8C4A2]">
              {selectedProduct === 'pro_monthly' ? (
                <Crown className="h-5 w-5" />
              ) : (
                <Rocket className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2 className="text-base font-extrabold tracking-tight">
                {currentSpec.title}
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                {currentSpec.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closePaymentModal}
            aria-label="Закрыть оплату"
            className="rounded-full bg-[var(--bg-input)] p-2 text-[var(--text-secondary)] active:scale-95 transition-transform"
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
                {id === 'creator_standard' ? '1 запуск · 99 ★' : '3 запуска · 249 ★'}
              </button>
            ))}
          </div>
        )}

        <ul className="mt-4 space-y-2 rounded-2xl bg-[var(--bg-input)] p-3.5">
          {currentSpec.features.map((feat) => (
            <li key={feat} className="flex items-center gap-2 text-xs font-medium">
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
            className="glow-cta flex w-full items-center justify-between rounded-2xl px-4 py-3.5 text-sm font-bold active:scale-95 transition-transform disabled:opacity-60"
          >
            <span className="inline-flex items-center gap-2">
              {loadingProvider === 'telegram_stars' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Star className="h-4 w-4 fill-amber-300 text-amber-300" />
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
            className="flex w-full items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-4 py-3.5 text-sm font-bold active:scale-95 transition-transform disabled:opacity-60"
          >
            <span className="inline-flex items-center gap-2">
              {loadingProvider === 'sbp' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Landmark className="h-4 w-4 text-emerald-500" />
              )}
              Оплатить по СБП (QR)
            </span>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-extrabold text-emerald-500">
              {currentSpec.rub} ₽
            </span>
          </button>
        </div>

        <p className="mt-3 flex items-center justify-center gap-1 text-center text-[10px] text-[var(--text-secondary)]">
          <Sparkles className="h-3 w-3 text-[#7C4DFF]" />
          Мгновенная активация сразу после подтверждения платежа
        </p>
      </div>
    </div>
  );
};
