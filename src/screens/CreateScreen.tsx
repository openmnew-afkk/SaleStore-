import React, { useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Eye,
  ImagePlus,
  Layers,
  Minus,
  Plus,
  RefreshCw,
  Rocket,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import { GiveawayCard } from '../components/GiveawayCard';
import { useApp } from '../context/AppContext';
import { PRESET_COVERS } from '../data/mockData';
import { formatDateTimeRu, toLocalDateTimeInputValue } from '../lib/time';
import type { Giveaway, GiveawayDraft } from '../types';

type CreatorMode = 'wizard' | 'manage';
type WizardStep = 1 | 2 | 3;

function defaultEndDateValue(): string {
  return toLocalDateTimeInputValue(new Date(Date.now() + 72 * 3_600_000));
}

export const CreateScreen: React.FC = () => {
  const {
    user,
    createdGiveaways,
    createGiveaway,
    extendGiveaway,
    finishGiveaway,
    rerollWinner,
    openGiveaway,
    showToast,
  } = useApp();

  const [mode, setMode] = useState<CreatorMode>('wizard');
  const [step, setStep] = useState<WizardStep>(1);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [draft, setDraft] = useState<GiveawayDraft>({
    title: '',
    description: '',
    image_url: PRESET_COVERS[0].url,
    channels: [
      {
        id: 'draft-ch-1',
        title: user.first_name,
        username: user.username || 'my_channel',
      },
    ],
    allow_referrals: true,
    ends_at: defaultEndDateValue(),
    winners_count: 1,
  });

  const [newChannelTitle, setNewChannelTitle] = useState('');
  const [newChannelUsername, setNewChannelUsername] = useState('');

  const previewGiveaway = useMemo<Giveaway>(
    () => ({
      id: 'preview-draft',
      creator_id: user.id,
      creatorName: user.first_name,
      creatorUsername: user.username || 'creator',
      title: draft.title || 'Ваш главный приз (предпросмотр)',
      description:
        draft.description ||
        'Здесь появится описание условий участия и деталей получения приза.',
      image_url: draft.image_url,
      channels: draft.channels.map((ch) => ({
        id: ch.id,
        title: ch.title || ch.username,
        username: ch.username.replace(/^@/, ''),
        url: `https://t.me/${ch.username.replace(/^@/, '')}`,
        subscribed: false,
      })),
      ends_at: draft.ends_at
        ? new Date(draft.ends_at).toISOString()
        : new Date(Date.now() + 72 * 3_600_000).toISOString(),
      winners_count: draft.winners_count,
      allow_referrals: draft.allow_referrals,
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

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Выберите файл изображения (PNG, JPG, WebP)', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({ ...prev, image_url: reader.result as string }));
        showToast('Обложка загружена', 'success');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddChannel = () => {
    if (draft.channels.length >= 5) {
      showToast('Максимум 5 каналов-спонсоров', 'warning');
      return;
    }
    const cleanUsername = newChannelUsername.replace(/^@/, '').trim();
    if (!cleanUsername) {
      showToast('Укажите @username канала', 'warning');
      return;
    }
    const title = newChannelTitle.trim() || `@${cleanUsername}`;
    setDraft((prev) => ({
      ...prev,
      channels: [
        ...prev.channels,
        {
          id: `draft-ch-${Date.now().toString(36)}`,
          title,
          username: cleanUsername,
        },
      ],
    }));
    setNewChannelTitle('');
    setNewChannelUsername('');
  };

  const handleRemoveChannel = (id: string) => {
    if (draft.channels.length <= 1) {
      showToast('Нужен хотя бы 1 канал-спонсор', 'warning');
      return;
    }
    setDraft((prev) => ({
      ...prev,
      channels: prev.channels.filter((ch) => ch.id !== id),
    }));
  };

  const handleNextStep = () => {
    if (step === 1) {
      if (!draft.title.trim()) {
        showToast('Введите название приза', 'warning');
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (draft.channels.length === 0) {
        showToast('Добавьте от 1 до 5 каналов', 'warning');
        return;
      }
      setStep(3);
    }
  };

  const handlePublish = () => {
    if (!draft.title.trim()) {
      setStep(1);
      showToast('Введите название приза', 'warning');
      return;
    }
    if (!draft.ends_at || new Date(draft.ends_at).getTime() <= Date.now()) {
      showToast('Дата завершения должна быть в будущем', 'warning');
      return;
    }

    createGiveaway(draft);
    setDraft({
      title: '',
      description: '',
      image_url: PRESET_COVERS[0].url,
      channels: [
        {
          id: `draft-ch-${Date.now().toString(36)}`,
          title: user.first_name,
          username: user.username || 'my_channel',
        },
      ],
      allow_referrals: true,
      ends_at: defaultEndDateValue(),
      winners_count: 1,
    });
    setStep(1);
    setMode('manage');
  };

  const setQuickDuration = (hours: number) => {
    setDraft((prev) => ({
      ...prev,
      ends_at: toLocalDateTimeInputValue(new Date(Date.now() + hours * 3_600_000)),
    }));
  };

  return (
    <div className="space-y-5 pb-28">
      <header className="pt-2">
        <h1 className="text-xl font-extrabold tracking-tight">Панель создателя</h1>
        <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
          Запускайте розыгрыши за 3 шага и управляйте итогами
        </p>
      </header>

      {/* Segmented Switcher */}
      <div className="glass-card grid grid-cols-2 gap-1.5 rounded-2xl p-1.5">
        <button
          type="button"
          onClick={() => setMode('wizard')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition-all ${
            mode === 'wizard'
              ? 'accent-pill shadow-sm'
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
              ? 'accent-pill shadow-sm'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          <Layers className="h-4 w-4" />
          Мои ({createdGiveaways.length})
        </button>
      </div>

      {mode === 'wizard' ? (
        <div className="space-y-5">
          {/* Live Preview */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                <Eye className="h-3.5 w-3.5 text-[#7C4DFF]" />
                Предпросмотр в реальном времени
              </span>
              <span className="text-[11px] font-semibold text-[#7C4DFF]">
                Шаг {step} из 3
              </span>
            </div>
            <GiveawayCard giveaway={previewGiveaway} variant="preview" />
          </div>

          {/* Stepper Bar */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 1 as const, label: '1. Приз' },
              { id: 2 as const, label: '2. Каналы' },
              { id: 3 as const, label: '3. Запуск' },
            ].map((item) => {
              const active = step === item.id;
              const done = step > item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStep(item.id)}
                  className={`flex items-center justify-center gap-1 rounded-2xl py-2.5 text-xs font-bold transition-all ${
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

          {/* Step Form Container */}
          <div className="glass-card space-y-4 p-4">
            {step === 1 && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-bold">
                    Название приза *
                  </label>
                  <input
                    type="text"
                    value={draft.title}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="Например: iPhone 16 Pro 256GB"
                    maxLength={80}
                    className="glass-input w-full rounded-2xl px-3.5 py-3 text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold">
                    Описание и правила
                  </label>
                  <textarea
                    rows={3}
                    value={draft.description}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Расскажите о призе и способе вручения..."
                    maxLength={400}
                    className="glass-input w-full resize-none rounded-2xl px-3.5 py-3 text-sm font-medium"
                  />
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">Обложка розыгрыша</span>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#7C4DFF]/15 px-3 py-1.5 text-xs font-semibold text-[#7C4DFF]"
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      Загрузить фото
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleCoverUpload}
                      className="hidden"
                    />
                  </div>

                  <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                    {PRESET_COVERS.map((preset) => {
                      const selected = draft.image_url === preset.url;
                      return (
                        <button
                          key={preset.url}
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              image_url: preset.url,
                            }))
                          }
                          className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                            selected
                              ? 'border-[#7C4DFF] scale-[1.03]'
                              : 'border-transparent opacity-75'
                          }`}
                        >
                          <img
                            src={preset.url}
                            alt={preset.label}
                            className="h-full w-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold">Каналы-спонсоры (1–5)</h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Добавлено: {draft.channels.length} из 5
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  {draft.channels.map((ch) => (
                    <div
                      key={ch.id}
                      className="flex items-center justify-between rounded-2xl bg-[var(--bg-input)] px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{ch.title}</p>
                        <p className="truncate text-xs text-[var(--text-secondary)]">
                          @{ch.username}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveChannel(ch.id)}
                        aria-label="Удалить канал"
                        className="rounded-xl p-2 text-rose-500 transition-colors hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>

                {draft.channels.length < 5 && (
                  <div className="space-y-2 rounded-2xl border border-dashed border-[var(--border-subtle)] p-3">
                    <input
                      type="text"
                      value={newChannelTitle}
                      onChange={(e) => setNewChannelTitle(e.target.value)}
                      placeholder="Название канала (например: Tech Hub)"
                      className="glass-input w-full rounded-xl px-3 py-2 text-xs font-medium"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newChannelUsername}
                        onChange={(e) => setNewChannelUsername(e.target.value)}
                        placeholder="@username канала"
                        className="glass-input flex-1 rounded-xl px-3 py-2 text-xs font-medium"
                      />
                      <button
                        type="button"
                        onClick={handleAddChannel}
                        className="accent-pill shrink-0 rounded-xl px-4 py-2 text-xs font-bold"
                      >
                        Добавить
                      </button>
                    </div>
                  </div>
                )}

                {/* Referral Tickets Toggle */}
                <div className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--bg-input)] p-3.5">
                  <div>
                    <p className="text-sm font-bold">Реферальные билеты</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Начислять участникам «+1 за друга»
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
              </>
            )}

            {step === 3 && (
              <>
                <div className="space-y-2">
                  <label className="flex items-center gap-1.5 text-xs font-bold">
                    <CalendarClock className="h-4 w-4 text-[#7C4DFF]" />
                    Дата и время завершения
                  </label>
                  <input
                    type="datetime-local"
                    value={draft.ends_at}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, ends_at: e.target.value }))
                    }
                    className="glass-input w-full rounded-2xl px-3.5 py-3 text-sm font-semibold"
                  />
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
                        className="flex-1 rounded-xl bg-[var(--bg-input)] py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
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
                      className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-card)] shadow-sm"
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
                      className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-card)] shadow-sm"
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
                  className="inline-flex items-center justify-center gap-1 rounded-2xl border border-[var(--border-subtle)] px-4 py-3.5 text-xs font-bold"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Назад
                </button>
              )}

              {step < 3 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="accent-pill flex flex-1 items-center justify-center gap-1.5 rounded-2xl py-3.5 text-sm font-bold shadow-md active:scale-[0.98]"
                >
                  Далее
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handlePublish}
                  className="accent-pill flex flex-1 items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold shadow-md active:scale-[0.98]"
                >
                  <Rocket className="h-4 w-4" />
                  Опубликовать
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* My Created Giveaways Management */
        <div className="space-y-4">
          {createdGiveaways.length === 0 ? (
            <div className="glass-card p-8 text-center">
              <p className="text-sm font-bold">У вас пока нет созданных розыгрышей</p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Переключитесь на конструктор, чтобы запустить первый розыгрыш
              </p>
            </div>
          ) : (
            createdGiveaways.map((gw) => (
              <div key={gw.id} className="glass-card space-y-3.5 p-4">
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
                        className="text-xs font-semibold text-[#7C4DFF]"
                      >
                        Открыть
                      </button>
                    </div>
                    <h3 className="mt-1 truncate text-sm font-bold">{gw.title}</h3>
                    <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                      {gw.status === 'active' ? 'Финиш: ' : 'Завершён: '}
                      {formatDateTimeRu(gw.ends_at)}
                    </p>
                  </div>
                </div>

                {/* Stats Row */}
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-2xl bg-[var(--bg-input)] p-2.5 text-center">
                    <p className="text-[11px] text-[var(--text-secondary)]">Участников</p>
                    <p className="mt-0.5 flex items-center justify-center gap-1 text-sm font-extrabold tabular-nums">
                      <Users className="h-3.5 w-3.5 text-[#7C4DFF]" />
                      {gw.participantsCount}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[var(--bg-input)] p-2.5 text-center">
                    <p className="text-[11px] text-[var(--text-secondary)]">Билетов</p>
                    <p className="mt-0.5 text-sm font-extrabold tabular-nums">
                      {gw.totalTickets}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[var(--bg-input)] p-2.5 text-center">
                    <p className="text-[11px] text-[var(--text-secondary)]">Мест</p>
                    <p className="mt-0.5 flex items-center justify-center gap-1 text-sm font-extrabold tabular-nums">
                      <Trophy className="h-3.5 w-3.5 text-amber-500" />
                      {gw.winners_count}
                    </p>
                  </div>
                </div>

                {/* Winners preview if ended */}
                {gw.winners.length > 0 && (
                  <div className="rounded-2xl bg-[var(--bg-input)] px-3 py-2 text-xs">
                    <span className="font-semibold text-[var(--text-secondary)]">
                      Победитель:{' '}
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
                    onClick={() => extendGiveaway(gw.id, 24)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[var(--bg-input)] px-3 py-2.5 text-xs font-bold transition-colors hover:bg-[#7C4DFF]/15"
                  >
                    <Clock3 className="h-3.5 w-3.5 text-[#7C4DFF]" />
                    Продлить +24ч
                  </button>

                  {gw.status === 'active' ? (
                    <button
                      type="button"
                      onClick={() => finishGiveaway(gw.id)}
                      className="accent-pill inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl px-3 py-2.5 text-xs font-bold shadow-sm"
                    >
                      <Trophy className="h-3.5 w-3.5" />
                      Подвести итоги
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => rerollWinner(gw.id)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#7C4DFF]/15 px-3 py-2.5 text-xs font-bold text-[#7C4DFF]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Перевыбрать победителя
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
