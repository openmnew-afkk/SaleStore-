import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Copy,
  Eye,
  Flame,
  Layers,
  Link2,
  Loader2,
  Minus,
  Plus,
  RefreshCw,
  Share2,
  Trash2,
  Users,
} from 'lucide-react';
import {
  CrownGlassIcon,
  ParallaxBadgeIcon,
  PhotoFrameIcon,
  RocketGlassIcon,
  SendChannelIcon,
  TrophyGlossIcon,
  UploadCloudGlassIcon,
} from '../components/AppIcons';
import { ChannelPostPreview } from '../components/ChannelPostPreview';
import { GiveawayCard } from '../components/GiveawayCard';
import { KineticGlowInput } from '../components/KineticGlowInput';
import { ParticipantsModal } from '../components/ParticipantsModal';
import { GiveawayListSkeleton } from '../components/Skeletons';
import { useApp } from '../context/AppContext';
import {
  DEFAULT_COVER_URL,
  FREE_CREATOR_LAUNCHES,
  PARALLAX_PRESETS,
  PRESET_CATEGORIES,
  type PresetCategory,
} from '../lib/constants';
import { compressImageToBase64 } from '../lib/image';
import { shareTelegramReferral } from '../lib/telegram';
import { formatDateTimeRu, parseLocalDateTimeToIso, toLocalDateTimeInputValue } from '../lib/time';
import type { CreateGiveawayResult, Giveaway, GiveawayDraft } from '../types';

type CreatorMode = 'wizard' | 'manage';
type WizardStep = 1 | 2 | 3;

function defaultEndDateValue(): string {
  return toLocalDateTimeInputValue(new Date(Date.now() + 72 * 3_600_000));
}

export const CreateScreen: React.FC = () => {
  const {
    user,
    creatorCredits,
    createdGiveaways,
    isLoadingGiveaways,
    createGiveaway,
    uploadCoverImage,
    publishGiveawayToChannel,
    extendGiveaway,
    finishGiveaway,
    rerollWinner,
    deleteGiveaway,
    openGiveaway,
    openPaymentModal,
    copyLink,
    showToast,
  } = useApp();

  const [mode, setMode] = useState<CreatorMode>('wizard');
  const [step, setStep] = useState<WizardStep>(1);
  const [coverInputMode, setCoverInputMode] = useState<'upload' | 'url'>('upload');
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishResult, setPublishResult] = useState<CreateGiveawayResult | null>(
    null
  );
  const [publishingPostId, setPublishingPostId] = useState<string | null>(null);
  const [postChannelTargets, setPostChannelTargets] = useState<
    Record<string, string>
  >({});
  const [presetCategory, setPresetCategory] = useState<'Все' | PresetCategory>('Все');
  const [previewMode, setPreviewMode] = useState<'card' | 'post'>('card');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [openPostPreviewIds, setOpenPostPreviewIds] = useState<Record<string, boolean>>({});
  const [participantsTarget, setParticipantsTarget] = useState<Giveaway | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [draft, setDraft] = useState<GiveawayDraft>({
    title: '',
    description: '',
    image_url: DEFAULT_COVER_URL,
    channels: [],
    allow_referrals: true,
    is_pro_only: false,
    use_parallax: true,
    ends_at: defaultEndDateValue(),
    winners_count: 1,
  });

  const [newChannelTitle, setNewChannelTitle] = useState('');
  const [newChannelTarget, setNewChannelTarget] = useState('');

  const previewGiveaway = useMemo<Giveaway>(
    () => ({
      id: 'preview-draft',
      creator_id: user?.id || 'preview',
      creatorTelegramId: user?.telegram_id ?? null,
      creatorName: user?.first_name || 'Организатор',
      creatorUsername: user?.username ?? null,
      title: draft.title || 'Ваш главный приз (предпросмотр)',
      description:
        draft.description ||
        'Здесь появится описание условий участия и деталей получения приза.',
      image_url: draft.image_url || DEFAULT_COVER_URL,
      channels: draft.channels.map((ch) => {
        const clean = ch.chat_id.replace(/^@/, '');
        return {
          id: ch.id,
          title: ch.title || ch.chat_id,
          username: clean,
          chat_id: ch.chat_id,
          url: `https://t.me/${clean}`,
        };
      }),
      ends_at:
        parseLocalDateTimeToIso(draft.ends_at) ??
        new Date(Date.now() + 72 * 3_600_000).toISOString(),
      winners_count: draft.winners_count,
      allow_referrals: draft.allow_referrals,
      is_featured: false,
      is_pro_only: Boolean(draft.is_pro_only),
      use_parallax: draft.use_parallax !== false,
      status: 'active',
      created_at: new Date().toISOString(),
      participantsCount: 0,
      totalTickets: 0,
      userJoined: false,
      userTickets: 0,
      userReferrals: 0,
      winners: [],
    }),
    [draft, user]
  );

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Выберите изображение (JPG, PNG, WebP)', 'warning');
      return;
    }

    setIsUploadingCover(true);
    try {
      const compressed = await compressImageToBase64(file);
      setDraft((prev) => ({ ...prev, image_url: compressed.previewUrl }));

      const publicUrl = await uploadCoverImage(
        compressed.base64,
        compressed.mimeType
      );
      setDraft((prev) => ({ ...prev, image_url: publicUrl }));
      showToast(
        `Обложка сжата (${compressed.sizeKb} КБ) и загружена в Storage`,
        'success'
      );
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'Не удалось загрузить обложку в Supabase Storage',
        'warning'
      );
    } finally {
      setIsUploadingCover(false);
    }
  };

  const buildChannelEntry = (rawTarget: string, rawTitle: string) => {
    const trimmed = rawTarget.trim();
    if (!trimmed) return null;
    const normalized = /^-?\d+$/.test(trimmed)
      ? trimmed
      : `@${trimmed
          .replace(/^https?:\/\/(t\.me|telegram\.me)\//i, '')
          .replace(/^@/, '')
          .split(/[/?#]/)[0]}`;

    if (!normalized || normalized === '@') {
      return null;
    }

    return {
      id: `ch-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      title: rawTitle.trim() || normalized,
      chat_id: normalized,
    };
  };

  const handleAddChannel = () => {
    if (draft.channels.length >= 5) {
      showToast('Максимум 5 каналов-спонсоров', 'warning');
      return;
    }
    if (!newChannelTarget.trim()) {
      showToast('Укажите @username или ID канала (например -100...)', 'warning');
      return;
    }

    const entry = buildChannelEntry(newChannelTarget, newChannelTitle);
    if (!entry) {
      showToast('Некорректный адрес канала', 'warning');
      return;
    }

    setDraft((prev) => ({
      ...prev,
      channels: [...prev.channels, entry],
    }));
    setNewChannelTitle('');
    setNewChannelTarget('');
  };

  const handleRemoveChannel = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      channels: prev.channels.filter((ch) => ch.id !== id),
    }));
  };

  const commitPendingChannelIfAny = (): GiveawayDraft => {
    if (newChannelTarget.trim() && draft.channels.length < 5) {
      const pending = buildChannelEntry(newChannelTarget, newChannelTitle);
      if (pending) {
        const nextDraft: GiveawayDraft = {
          ...draft,
          channels: [...draft.channels, pending],
        };
        setDraft(nextDraft);
        setNewChannelTitle('');
        setNewChannelTarget('');
        return nextDraft;
      }
    }
    return draft;
  };

  const handleNextStep = () => {
    if (step === 1) {
      if (draft.title.trim().length < 2) {
        showToast('Введите название приза', 'warning');
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      const nextDraft = commitPendingChannelIfAny();
      if (nextDraft.channels.length < 1) {
        showToast('Добавьте хотя бы 1 канал-спонсор', 'warning');
        return;
      }
      setStep(3);
    }
  };

  const handlePublish = async () => {
    const activeDraft = commitPendingChannelIfAny();
    if (activeDraft.title.trim().length < 2) {
      setStep(1);
      showToast('Введите название приза', 'warning');
      return;
    }
    if (activeDraft.channels.length < 1) {
      setStep(2);
      showToast('Добавьте от 1 до 5 каналов-спонсоров', 'warning');
      return;
    }
    const endsAtIso = parseLocalDateTimeToIso(activeDraft.ends_at);
    if (!endsAtIso || new Date(endsAtIso).getTime() <= Date.now()) {
      showToast('Дата завершения должна быть в будущем', 'warning');
      return;
    }

    setIsPublishing(true);
    try {
      const created = await createGiveaway({ ...activeDraft, ends_at: endsAtIso });
      setPublishResult(created);
      setDraft({
        title: '',
        description: '',
        image_url: DEFAULT_COVER_URL,
        channels: [],
        allow_referrals: true,
        is_pro_only: false,
        use_parallax: true,
        ends_at: defaultEndDateValue(),
        winners_count: 1,
      });
      setStep(1);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Ошибка публикации розыгрыша',
        'warning'
      );
    } finally {
      setIsPublishing(false);
    }
  };

  const handlePublishPost = async (gw: Giveaway) => {
    const defaultTarget =
      gw.channels[0]?.chat_id ||
      (gw.channels[0]?.username ? `@${gw.channels[0].username}` : '');
    const target = (postChannelTargets[gw.id] ?? defaultTarget).trim();

    if (!target) {
      showToast('Укажите @username или ID канала для поста', 'warning');
      return;
    }

    setPublishingPostId(gw.id);
    try {
      await publishGiveawayToChannel(gw.id, target);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Не удалось опубликовать пост',
        'warning'
      );
    } finally {
      setPublishingPostId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteGiveaway(id);
      setConfirmDeleteId(null);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Не удалось удалить розыгрыш',
        'warning'
      );
    } finally {
      setDeletingId(null);
    }
  };

  const filteredPresets = useMemo(
    () =>
      presetCategory === 'Все'
        ? PARALLAX_PRESETS
        : PARALLAX_PRESETS.filter((p) => p.category === presetCategory),
    [presetCategory]
  );

  const setQuickDuration = (hours: number) => {
    setDraft((prev) => ({
      ...prev,
      ends_at: toLocalDateTimeInputValue(
        new Date(Date.now() + hours * 3_600_000)
      ),
    }));
  };

  return (
    <div className="space-y-5 pb-28">
      <header className="flex items-start justify-between gap-2 pt-2">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Панель создателя</h1>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {FREE_CREATOR_LAUNCHES} первых запуска бесплатно · далее от 99 ★
          </p>
        </div>
        <button
          type="button"
          onClick={() => openPaymentModal('creator_pro_pack')}
          className="gold-chip shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold text-[#B45309] active:scale-95 transition-transform dark:text-[#E8C4A2]"
        >
          Запусков: {creatorCredits} · +
        </button>
      </header>

      {/* Segmented Switcher */}
      <div className="prism-card grid grid-cols-2 gap-1.5 rounded-2xl p-1.5">
        <button
          type="button"
          onClick={() => {
            setPublishResult(null);
            setMode('wizard');
          }}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-all ${
            mode === 'wizard'
              ? 'liquid-btn-accent'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          <Plus className="h-4 w-4" />
          Конструктор
        </button>

        <button
          type="button"
          onClick={() => setMode('manage')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-all ${
            mode === 'manage'
              ? 'liquid-btn-accent'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          <Layers className="h-4 w-4" />
          Мои ({createdGiveaways.length})
        </button>
      </div>

      {mode === 'wizard' && publishResult ? (
        /* Success Screen after /api/giveaways/create */
        <div className="prism-card relative space-y-4 overflow-hidden rounded-3xl p-5 text-center">
          <div
            aria-hidden="true"
            className="payment-flash-burst pointer-events-none absolute left-1/2 top-8 h-40 w-40 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.45),rgba(139,92,246,0.35),transparent_70%)] blur-xl"
          />
          <div className="gold-chip relative mx-auto flex h-16 w-16 items-center justify-center rounded-3xl text-emerald-500">
            <CheckCircle2 className="h-8 w-8" />
          </div>

          <div>
            <h2 className="text-lg font-bold tracking-tight">
              Розыгрыш опубликован!
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Поделитесь прямой ссылкой или отправьте пост с кнопкой участия в
              ваш канал.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-2xl bg-[var(--bg-input)] px-3 py-2.5 text-left">
            <span className="flex-1 truncate font-mono text-xs text-[var(--text-secondary)]">
              {publishResult.shareUrl}
            </span>
            <button
              type="button"
              onClick={() =>
                void copyLink(
                  publishResult.shareUrl,
                  'Ссылка на розыгрыш скопирована'
                )
              }
              aria-label="Скопировать ссылку"
              className="rounded-xl bg-[#7C4DFF]/15 p-2 text-[#7C4DFF] active:scale-95 transition-transform"
            >
              <Copy className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() =>
                shareTelegramReferral(
                  publishResult.shareUrl,
                  'Участвуйте в новом честном розыгрыше!'
                )
              }
              className="accent-pill flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold shadow-md active:scale-95 transition-transform"
            >
              <Share2 className="h-4 w-4" />
              Поделиться / Скопировать ссылку
            </button>

            <button
              type="button"
              onClick={() => {
                setPublishResult(null);
                setMode('manage');
              }}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[var(--border-subtle)] py-3 text-xs font-bold active:scale-95 transition-transform"
            >
              <SendChannelIcon className="h-4 w-4 text-[#7C4DFF]" />
              Перейти в «Мои» и опубликовать пост в канал
            </button>
          </div>
        </div>
      ) : mode === 'wizard' ? (
        <div className="space-y-5">
          {/* Creator Free Launches / Paywall Card */}
          {creatorCredits <= 0 && user?.role !== 'admin' ? (
            <div className="prism-card space-y-3 rounded-3xl border border-amber-500/35 bg-amber-500/10 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-extrabold tracking-tight">
                    Бесплатные запуски закончились (2 из 2)
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    Выберите пакет запусков, чтобы опубликовать новый розыгрыш:
                  </p>
                </div>
                <span className="gold-chip shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-[#B45309] dark:text-[#E8C4A2]">
                  0 слотов
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => openPaymentModal('creator_standard')}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] py-2.5 text-xs font-bold active:scale-95 transition-transform"
                >
                  1 запуск · 99 ★ / 149 ₽
                </button>
                <button
                  type="button"
                  onClick={() => openPaymentModal('creator_pro_pack')}
                  className="glow-cta rounded-2xl py-2.5 text-xs font-bold active:scale-95 transition-transform"
                >
                  3 запуска · 249 ★ / 399 ₽
                </button>
              </div>
            </div>
          ) : (
            <div className="prism-card flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Первые {FREE_CREATOR_LAUNCHES} запуска бесплатно · доступно:
              </span>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-extrabold text-emerald-500">
                {user?.role === 'admin' ? 'Безлимит' : `${creatorCredits} слот(а)`}
              </span>
            </div>
          )}

          {/* Animated Stepper Bar */}
          <div className="space-y-1.5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-500/15">
              <div
                className="accent-pill h-full rounded-full transition-all duration-300"
                style={{ width: `${(step / 3) * 100}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
            {[
              { id: 1 as const, label: '1. Приз' },
              { id: 2 as const, label: '2. Каналы' },
              { id: 3 as const, label: '3. Финал' },
            ].map((item) => {
              const active = step === item.id;
              const done = step > item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStep(item.id)}
                  className={`flex items-center justify-center gap-1 rounded-2xl py-2.5 text-xs font-bold transition-all active:scale-95 ${
                    active
                      ? 'accent-pill shadow-sm'
                      : done
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : 'glass-card text-[var(--text-secondary)]'
                  }`}
                >
                  {done && <Check className="h-3.5 w-3.5" />}
                  {item.label}
                </button>
              );
            })}
            </div>
          </div>

          {/* Step 3 Full Preview or Live Card Preview */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                <Eye className="h-3.5 w-3.5 text-[#7C4DFF]" />
                {step === 3
                  ? 'Предпросмотр'
                  : 'Предпросмотр в реальном времени'}
              </span>
              <span className="text-[11px] font-semibold text-[#7C4DFF]">
                Шаг {step} из 3
              </span>
            </div>

            {step === 3 && (
              <div className="prism-card grid grid-cols-2 gap-1 rounded-2xl p-1">
                <button
                  type="button"
                  onClick={() => setPreviewMode('card')}
                  className={`rounded-xl py-2 text-xs font-bold transition-all ${
                    previewMode === 'card'
                      ? 'glow-cta'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Карточка в приложении
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('post')}
                  className={`rounded-xl py-2 text-xs font-bold transition-all ${
                    previewMode === 'post'
                      ? 'glow-cta'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Пост в канале
                </button>
              </div>
            )}

            {step === 3 && previewMode === 'post' ? (
              <ChannelPostPreview
                title={draft.title || 'Ваш главный приз (предпросмотр)'}
                description={draft.description}
                imageUrl={draft.image_url || DEFAULT_COVER_URL}
                channels={draft.channels}
                winnersCount={draft.winners_count}
                endsAt={previewGiveaway.ends_at}
                allowReferrals={draft.allow_referrals}
                useParallax={draft.use_parallax !== false}
              />
            ) : (
              <GiveawayCard giveaway={previewGiveaway} variant="preview" />
            )}
          </div>

          {/* Step Form Container */}
          <div className="prism-card space-y-4 overflow-hidden rounded-3xl p-4">
            {step === 1 && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-bold">
                    Название приза *
                  </label>
                  <KineticGlowInput
                    value={draft.title}
                    onChange={(title) =>
                      setDraft((prev) => ({ ...prev, title }))
                    }
                    placeholder="Например: iPhone Pro Max + AirPods Max"
                    maxLength={120}
                    glowHint="Название светится в ритме ввода"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold">
                    Описание
                  </label>
                  <KineticGlowInput
                    multiline
                    rows={3}
                    value={draft.description}
                    onChange={(description) =>
                      setDraft((prev) => ({ ...prev, description }))
                    }
                    placeholder="Условия вручения приза, доставка и важные детали..."
                    maxLength={1000}
                    glowHint="Опишите приз — участники увидят это в посте и карточке"
                  />
                </div>

                {/* Cover Upload or URL + Live Parallax vs Static Photo Selector */}
                <div className="space-y-3 rounded-2xl bg-[var(--bg-input)] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-extrabold tracking-tight">
                        Обложка приза
                      </span>
                      <p className="text-[10px] text-[var(--text-secondary)]">
                        Своё фото или готовый 3D-рендер из коллекции
                      </p>
                    </div>
                    <div className="flex gap-1 rounded-full bg-[var(--bg-card)] p-0.5 text-[11px] font-bold shadow-sm">
                      <button
                        type="button"
                        onClick={() => setCoverInputMode('upload')}
                        className={`rounded-full px-3 py-1 transition-all ${
                          coverInputMode === 'upload'
                            ? 'liquid-btn-accent'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        Файл
                      </button>
                      <button
                        type="button"
                        onClick={() => setCoverInputMode('url')}
                        className={`rounded-full px-3 py-1 transition-all ${
                          coverInputMode === 'url'
                            ? 'liquid-btn-accent'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        Ссылка
                      </button>
                    </div>
                  </div>

                  {coverInputMode === 'upload' ? (
                    <button
                      type="button"
                      disabled={isUploadingCover}
                      onClick={() => fileInputRef.current?.click()}
                      className="group relative flex w-full items-center gap-3 overflow-hidden rounded-2xl border border-dashed border-[#7C5DF9]/45 bg-[var(--bg-card)] p-3 text-left transition-all hover:border-[#7C5DF9] active:scale-[0.98] disabled:opacity-60"
                    >
                      <div className="relative h-14 w-16 shrink-0 overflow-hidden rounded-xl bg-[#0B1026] ring-1 ring-white/15">
                        <img
                          src={draft.image_url || DEFAULT_COVER_URL}
                          alt="Текущая обложка"
                          className="h-full w-full object-cover"
                        />
                        {isUploadingCover && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/55">
                            <Loader2 className="h-5 w-5 animate-spin text-white" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#6255F6] dark:text-[#C4B5FD]">
                          <UploadCloudGlassIcon className="h-4 w-4 shrink-0" />
                          <span>
                            {isUploadingCover
                              ? 'Сжатие и загрузка...'
                              : 'Загрузить фото приза'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[10px] text-[var(--text-secondary)]">
                          PNG, JPG, WebP · автосжатие до HD без потери чёткости
                        </p>
                      </div>
                    </button>
                  ) : (
                    <div className="relative">
                      <Link2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                      <input
                        type="url"
                        value={draft.image_url}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            image_url: e.target.value,
                          }))
                        }
                        placeholder="https://example.com/prize.jpg"
                        className="glass-input w-full rounded-2xl py-2.5 pl-10 pr-3.5 text-xs font-medium"
                      />
                    </div>
                  )}

                  {/* Explicit Choice: Live 2.5D Parallax vs Normal Static Photo */}
                  <div className="space-y-1.5 pt-0.5">
                    <span className="block text-[11px] font-bold text-[var(--text-secondary)]">
                      Эффект отображения обложки
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({ ...prev, use_parallax: true }))
                        }
                        className={`flex items-start gap-2 rounded-2xl p-2.5 text-left transition-all active:scale-95 ${
                          draft.use_parallax !== false
                            ? 'liquid-btn-accent shadow-sm'
                            : 'bg-[var(--bg-card)] text-[var(--text-secondary)]'
                        }`}
                      >
                        <ParallaxBadgeIcon className="mt-0.5 h-4 w-4 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-extrabold leading-tight">
                            Живой 2.5D
                          </p>
                          <p
                            className={`mt-0.5 text-[9px] leading-tight ${
                              draft.use_parallax !== false
                                ? 'text-white/80'
                                : 'text-[var(--text-secondary)]'
                            }`}
                          >
                            Объём, наклон и блики
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({ ...prev, use_parallax: false }))
                        }
                        className={`flex items-start gap-2 rounded-2xl p-2.5 text-left transition-all active:scale-95 ${
                          draft.use_parallax === false
                            ? 'liquid-btn-accent shadow-sm'
                            : 'bg-[var(--bg-card)] text-[var(--text-secondary)]'
                        }`}
                      >
                        <PhotoFrameIcon className="mt-0.5 h-4 w-4 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-extrabold leading-tight">
                            Обычное фото
                          </p>
                          <p
                            className={`mt-0.5 text-[9px] leading-tight ${
                              draft.use_parallax === false
                                ? 'text-white/80'
                                : 'text-[var(--text-secondary)]'
                            }`}
                          >
                            Статично без эффекта
                          </p>
                        </div>
                      </button>
                    </div>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleCoverUpload(e)}
                    className="hidden"
                  />

                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        Оригинальные 3D-обложки ({PARALLAX_PRESETS.length})
                      </span>
                      <span className="gold-chip inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-[#B45309] dark:text-[#E8C4A2]">
                        <ParallaxBadgeIcon className="h-2.5 w-2.5 text-sky-400" />
                        Студийный набор
                      </span>
                    </div>

                    <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                      {PRESET_CATEGORIES.map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setPresetCategory(cat)}
                          className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold transition-all active:scale-95 ${
                            presetCategory === cat
                              ? 'glow-cta'
                              : 'bg-[var(--bg-input)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>

                    <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                      {filteredPresets.map((preset) => {
                        const selected = draft.image_url === preset.url;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() =>
                              setDraft((prev) => ({
                                ...prev,
                                image_url: preset.url,
                              }))
                            }
                            className={`group relative flex w-24 shrink-0 flex-col overflow-hidden rounded-2xl border-2 bg-[#0B1026] transition-all active:scale-95 ${
                              selected
                                ? 'border-[#38BDF8] shadow-[0_0_16px_-4px_rgba(56,189,248,0.6)]'
                                : 'border-transparent opacity-80 hover:opacity-100'
                            }`}
                          >
                            <div className="relative h-14 w-full overflow-hidden">
                              <img
                                src={preset.url}
                                alt={preset.label}
                                className="h-full w-full object-cover"
                              />
                              <span className="absolute right-1 top-1 rounded-full bg-black/55 px-1.5 py-0.5 text-[8px] font-bold text-sky-200 backdrop-blur-sm">
                                2.5D
                              </span>
                            </div>
                            <span className="truncate px-1.5 py-1 text-center text-[10px] font-semibold text-white/90">
                              {preset.shortLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  <p className="font-medium leading-snug">
                    Бот должен быть администратором канала для проверки подписок
                    участников и публикации постов.
                  </p>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold">Каналы-спонсоры (1–5)</h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Добавлено: {draft.channels.length} из 5
                    </p>
                  </div>
                </div>

                {draft.channels.length > 0 && (
                  <div className="space-y-2">
                    {draft.channels.map((ch) => (
                      <div
                        key={ch.id}
                        className="flex items-center justify-between rounded-2xl bg-[var(--bg-input)] px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">
                            {ch.title}
                          </p>
                          <p className="truncate text-xs text-[var(--text-secondary)]">
                            {ch.chat_id}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveChannel(ch.id)}
                          aria-label="Удалить канал"
                          className="rounded-xl p-2 text-rose-500 transition-transform hover:bg-rose-500/10 active:scale-95"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {draft.channels.length < 5 && (
                  <div className="space-y-2 rounded-2xl border border-dashed border-[var(--border-subtle)] p-3">
                    <KineticGlowInput
                      value={newChannelTitle}
                      onChange={setNewChannelTitle}
                      placeholder="Название канала (например: PRIZMA News)"
                      className="rounded-xl px-3 py-2 text-xs"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={newChannelTarget}
                        onChange={(e) => setNewChannelTarget(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddChannel();
                          }
                        }}
                        placeholder="@username или ID (-100...)"
                        className="glass-input min-w-0 flex-1 rounded-xl px-3 py-2.5 text-xs font-medium"
                      />
                      <button
                        type="button"
                        onClick={handleAddChannel}
                        className="accent-pill shrink-0 rounded-xl px-3.5 py-2.5 text-xs font-bold active:scale-95 transition-transform"
                      >
                        Добавить
                      </button>
                    </div>
                  </div>
                )}

                {/* Referral System Toggle */}
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--bg-input)] p-3.5">
                  <div>
                    <p className="text-sm font-bold">Реферальная система</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      +1 билет за друга и прогресс к Рулетке
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={draft.allow_referrals}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        allow_referrals: !prev.allow_referrals,
                      }))
                    }
                    className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                      draft.allow_referrals ? 'bg-[#7C4DFF]' : 'bg-slate-400/40'
                    }`}
                  >
                    <span
                      className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                        draft.allow_referrals ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* PRO-Only Giveaway Toggle */}
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--bg-input)] p-3.5">
                  <div>
                    <p className="flex items-center gap-1.5 text-sm font-bold">
                      <CrownGlassIcon className="h-4 w-4 text-amber-500" />
                      Только для PRO
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Закрытый розыгрыш для подписчиков PRIZMA PRO
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(draft.is_pro_only)}
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        is_pro_only: !prev.is_pro_only,
                      }))
                    }
                    className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                      draft.is_pro_only ? 'bg-[#7C4DFF]' : 'bg-slate-400/40'
                    }`}
                  >
                    <span
                      className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                        draft.is_pro_only ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <div className="space-y-2">
                  <label className="flex items-center gap-1.5 text-xs font-bold">
                    <CalendarClock className="h-4 w-4 text-[#7C4DFF]" />
                    Дата и время окончания
                  </label>
                  <div className="w-full overflow-hidden rounded-2xl">
                    <input
                      type="datetime-local"
                      value={draft.ends_at}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, ends_at: e.target.value }))
                      }
                      className="glass-input block w-full min-w-0 max-w-full appearance-none rounded-2xl px-3.5 py-3 text-sm font-semibold"
                    />
                  </div>
                  <div className="flex gap-2">
                    {[
                      { label: '24 часа', hours: 24 },
                      { label: '3 дня', hours: 72 },
                      { label: '7 дней', hours: 168 },
                    ].map((preset) => (
                      <button
                        key={preset.hours}
                        type="button"
                        onClick={() => setQuickDuration(preset.hours)}
                        className="flex-1 rounded-xl bg-[var(--bg-input)] py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:scale-95 transition-transform"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-input)] p-3.5">
                  <div>
                    <p className="text-sm font-bold">Количество победителей</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      От 1 до 20 призовых мест
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          winners_count: Math.max(1, prev.winners_count - 1),
                        }))
                      }
                      aria-label="Уменьшить"
                      className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-card)] shadow-sm active:scale-95 transition-transform"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-8 text-center text-base font-extrabold tabular-nums">
                      {draft.winners_count}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          winners_count: Math.min(20, prev.winners_count + 1),
                        }))
                      }
                      aria-label="Увеличить"
                      className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-card)] shadow-sm active:scale-95 transition-transform"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* Wizard Navigation Buttons */}
            <div className="flex items-center gap-2.5 pt-2">
              {step > 1 && (
                <button
                  type="button"
                  onClick={() => setStep((prev) => (prev - 1) as WizardStep)}
                  className="inline-flex items-center justify-center gap-1 rounded-2xl border border-[var(--border-subtle)] px-4 py-3.5 text-xs font-bold active:scale-95 transition-transform"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Назад
                </button>
              )}

              {step < 3 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="accent-pill flex flex-1 items-center justify-center gap-1.5 rounded-2xl py-3.5 text-sm font-bold shadow-md active:scale-95 transition-transform"
                >
                  Далее
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isPublishing}
                  onClick={() => void handlePublish()}
                  className="liquid-btn-accent flex flex-1 items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold disabled:opacity-70"
                >
                  {isPublishing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Публикация...
                    </>
                  ) : (
                    <>
                      <RocketGlassIcon className="h-4 w-4" />
                      Опубликовать
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* My Created Giveaways Management */
        <div className="space-y-4">
          {isLoadingGiveaways ? (
            <GiveawayListSkeleton count={2} />
          ) : createdGiveaways.length === 0 ? (
            <div className="glass-card rounded-3xl p-8 text-center">
              <p className="text-sm font-bold tracking-tight">
                У вас пока нет созданных розыгрышей
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Переключитесь на конструктор, чтобы запустить первый розыгрыш
              </p>
            </div>
          ) : (
            createdGiveaways.map((gw) => {
              const defaultTarget =
                gw.channels[0]?.chat_id ||
                (gw.channels[0]?.username ? `@${gw.channels[0].username}` : '');
              const channelValue = postChannelTargets[gw.id] ?? defaultTarget;
              const isPosting = publishingPostId === gw.id;

              return (
                <div
                  key={gw.id}
                  className="prism-card space-y-3.5 overflow-hidden rounded-3xl p-4"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={gw.image_url}
                      alt={gw.title}
                      className="h-16 w-20 shrink-0 rounded-2xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            gw.status === 'active'
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : 'bg-slate-500/15 text-[var(--text-secondary)]'
                          }`}
                        >
                          {gw.status === 'active' ? 'Активен' : 'Завершён'}
                        </span>
                        <button
                          type="button"
                          onClick={() => openGiveaway(gw.id)}
                          className="text-xs font-semibold text-[#7C4DFF] active:scale-95 transition-transform"
                        >
                          Открыть
                        </button>
                      </div>
                      <h3 className="mt-1 truncate text-sm font-bold tracking-tight">
                        {gw.title}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                        {gw.status === 'active' ? 'Финиш: ' : 'Завершён: '}
                        {formatDateTimeRu(gw.ends_at)}
                      </p>
                    </div>
                  </div>

                  {/* Stats Row + Participant Viewer Trigger */}
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setParticipantsTarget(gw)}
                      className="rounded-2xl bg-[var(--bg-input)] p-2.5 text-center ring-1 ring-[#7C4DFF]/25 active:scale-95 transition-transform"
                    >
                      <p className="text-[11px] font-semibold text-[#7C4DFF]">
                        Участники →
                      </p>
                      <p className="mt-0.5 flex items-center justify-center gap-1 text-sm font-extrabold tabular-nums">
                        <Users className="h-3.5 w-3.5 text-[#7C4DFF]" />
                        {gw.participantsCount}
                      </p>
                    </button>
                    <div className="rounded-2xl bg-[var(--bg-input)] p-2.5 text-center">
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        Билетов
                      </p>
                      <p className="mt-0.5 text-sm font-extrabold tabular-nums">
                        {gw.totalTickets}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-[var(--bg-input)] p-2.5 text-center">
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        Мест
                      </p>
                      <p className="mt-0.5 flex items-center justify-center gap-1 text-sm font-extrabold tabular-nums">
                        <TrophyGlossIcon className="h-3.5 w-3.5 text-amber-500" />
                        {gw.winners_count}
                      </p>
                    </div>
                  </div>

                  {/* Publish Post to Channel */}
                  <div className="space-y-2 rounded-2xl bg-[var(--bg-input)] p-3">
                    <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                      Канал для поста (@username или ID)
                    </label>
                    <div className="flex flex-col gap-2">
                      <input
                        type="text"
                        value={channelValue}
                        onChange={(e) =>
                          setPostChannelTargets((prev) => ({
                            ...prev,
                            [gw.id]: e.target.value,
                          }))
                        }
                        placeholder="@your_channel"
                        className="glass-input w-full min-w-0 rounded-xl px-3 py-2 text-xs font-medium"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenPostPreviewIds((prev) => ({
                              ...prev,
                              [gw.id]: !prev[gw.id],
                            }))
                          }
                          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs font-bold active:scale-95 transition-transform"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#7C4DFF]" />
                          {openPostPreviewIds[gw.id] ? 'Скрыть пост' : 'Вид поста'}
                        </button>
                        <button
                          type="button"
                          disabled={isPosting}
                          onClick={() => void handlePublishPost(gw)}
                          className="accent-pill inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold shadow-sm active:scale-95 transition-transform disabled:opacity-60"
                        >
                          {isPosting ? (
                            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                          ) : (
                            <SendChannelIcon className="h-3.5 w-3.5 shrink-0" />
                          )}
                          <span className="truncate">Опубликовать в канал</span>
                        </button>
                      </div>
                    </div>

                    {openPostPreviewIds[gw.id] && (
                      <div className="pt-2">
                        <ChannelPostPreview
                          title={gw.title}
                          description={gw.description}
                          imageUrl={gw.image_url}
                          channels={gw.channels}
                          winnersCount={gw.winners_count}
                          endsAt={gw.ends_at}
                          allowReferrals={gw.allow_referrals}
                          useParallax={gw.use_parallax !== false}
                          channelHandle={channelValue}
                        />
                      </div>
                    )}
                  </div>

                  {/* Winners preview if ended */}
                  {gw.winners.length > 0 && (
                    <div className="rounded-2xl bg-[var(--bg-input)] px-3 py-2 text-xs">
                      <span className="font-semibold text-[var(--text-secondary)]">
                        Победители:{' '}
                      </span>
                      <span className="font-bold">
                        {gw.winners.map((w) => w.firstName).join(', ')}
                      </span>
                    </div>
                  )}

                  {/* Management Actions */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void extendGiveaway(gw.id, 24).catch((err) =>
                          showToast(
                            err instanceof Error ? err.message : 'Ошибка',
                            'warning'
                          )
                        )
                      }
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[var(--bg-input)] px-3 py-2.5 text-xs font-bold active:scale-95 transition-transform"
                    >
                      <Clock3 className="h-3.5 w-3.5 text-[#7C4DFF]" />
                      Продлить +24ч
                    </button>

                    {gw.status === 'active' ? (
                      <button
                        type="button"
                        onClick={() =>
                          void finishGiveaway(gw.id).catch((err) =>
                            showToast(
                              err instanceof Error ? err.message : 'Ошибка',
                              'warning'
                            )
                          )
                        }
                        className="accent-pill inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl px-3 py-2.5 text-xs font-bold shadow-sm active:scale-95 transition-transform"
                      >
                        <TrophyGlossIcon className="h-3.5 w-3.5" />
                        Подвести итоги
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          void rerollWinner(gw.id).catch((err) =>
                            showToast(
                              err instanceof Error ? err.message : 'Ошибка',
                              'warning'
                            )
                          )
                        }
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#7C4DFF]/15 px-3 py-2.5 text-xs font-bold text-[#7C4DFF] active:scale-95 transition-transform"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Перевыбрать победителя
                      </button>
                    )}

                    {gw.status === 'active' && !gw.is_featured && (
                      <button
                        type="button"
                        onClick={() => openPaymentModal('featured_boost', gw.id)}
                        className="gold-chip inline-flex w-full items-center justify-center gap-1.5 rounded-2xl px-3 py-2.5 text-xs font-bold text-[#B45309] active:scale-95 transition-transform dark:text-[#E8C4A2]"
                      >
                        <Flame className="h-3.5 w-3.5 text-amber-500" />
                        Поднять в ТОП карусели (Stars / СБП)
                      </button>
                    )}

                    {confirmDeleteId === gw.id ? (
                      <div className="flex w-full items-center justify-between gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-2.5">
                        <span className="text-[11px] font-bold text-rose-500">
                          Удалить безвозвратно?
                        </span>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-xl bg-[var(--bg-card)] px-2.5 py-1.5 text-[11px] font-bold active:scale-95"
                          >
                            Отмена
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === gw.id}
                            onClick={() => void handleDelete(gw.id)}
                            className="inline-flex items-center gap-1 rounded-xl bg-rose-500 px-2.5 py-1.5 text-[11px] font-bold text-white active:scale-95 disabled:opacity-60"
                          >
                            {deletingId === gw.id && (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            )}
                            Удалить
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(gw.id)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs font-bold text-rose-500 active:scale-95 transition-transform"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Удалить розыгрыш
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      <ParticipantsModal
        giveaway={participantsTarget}
        onClose={() => setParticipantsTarget(null)}
      />
    </div>
  );
};
