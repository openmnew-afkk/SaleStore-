import React, { useState } from 'react';
import { CheckCircle2, ExternalLink, Loader2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { sendSupportMessageApi } from '../lib/api';
import { openTelegramLinkSafe } from '../lib/telegram';
import { SendChannelIcon, SupportChatIcon } from './AppIcons';
import type { SupportCategory } from '../types';

const CATEGORIES: Array<{ id: SupportCategory; label: string }> = [
  { id: 'question', label: 'Вопрос' },
  { id: 'payment', label: 'Оплата и Stars' },
  { id: 'partnership', label: 'Блогерам' },
  { id: 'bug', label: 'Ошибка' },
  { id: 'idea', label: 'Идея' },
];

export const SupportModal: React.FC = () => {
  const { isSupportModalOpen, closeSupportModal, initData, showToast } =
    useApp();

  const [category, setCategory] = useState<SupportCategory>('question');
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sentInfo, setSentInfo] = useState<{
    adminNotified: boolean;
  } | null>(null);

  if (!isSupportModalOpen) return null;

  const handleClose = () => {
    setSentInfo(null);
    setMessage('');
    closeSupportModal();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSending) return;
    if (!initData) {
      showToast('Откройте Mini App внутри Telegram для отправки сообщения', 'warning');
      return;
    }
    const trimmed = message.trim();
    if (trimmed.length < 3) {
      showToast('Напишите хотя бы 3 символа', 'warning');
      return;
    }

    setIsSending(true);
    try {
      const res = await sendSupportMessageApi(initData, category, trimmed);
      setSentInfo({ adminNotified: res.adminNotified });
      setMessage('');
      showToast('Сообщение отправлено администратору @MikySauce!', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Не удалось отправить сообщение',
        'warning'
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Написать администратору"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center"
    >
      <div className="prism-card relative w-full max-w-[430px] overflow-hidden rounded-3xl p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#7B5CFF]/15 text-[#7B5CFF]">
              <SupportChatIcon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-base font-extrabold tracking-tight">
                Написать @MikySauce
              </h2>
              <p className="truncate text-[11px] text-[var(--text-secondary)]">
                Прямое уведомление администратору в Telegram
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Закрыть поддержку"
            className="shrink-0 rounded-full bg-[var(--bg-input)] p-2 text-[var(--text-secondary)] active:scale-95 transition-transform"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {sentInfo ? (
          <div className="mt-4 space-y-4 py-4 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl bg-emerald-500/15 text-emerald-500">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div>
              <h3 className="text-base font-extrabold tracking-tight">
                Сообщение отправлено!
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {sentInfo.adminNotified
                  ? 'Уведомление мгновенно доставлено @MikySauce в Telegram. Ответ придёт вам от бота.'
                  : 'Обращение сохранено в панели администратора. Вы также можете написать напрямую в Telegram.'}
              </p>
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={handleClose}
                className="liquid-btn-accent w-full rounded-full py-3 text-xs font-extrabold"
              >
                Готово
              </button>
              <button
                type="button"
                onClick={() => openTelegramLinkSafe('https://t.me/MikySauce')}
                className="liquid-btn inline-flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-bold"
              >
                <span>Открыть чат @MikySauce</span>
                <ExternalLink className="h-3.5 w-3.5 text-[#7B5CFF]" />
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3.5">
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition-all active:scale-95 ${
                      active
                        ? 'liquid-btn-accent'
                        : 'bg-[var(--bg-input)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <div>
              <textarea
                rows={4}
                maxLength={1000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Опишите ваш вопрос, предложение или идею для сотрудничества..."
                className="glass-input w-full resize-none rounded-2xl p-3 text-xs font-medium leading-relaxed placeholder:text-[var(--text-secondary)]"
              />
              <div className="mt-1 flex items-center justify-between px-1 text-[10px] text-[var(--text-secondary)]">
                <span>Ответ придёт через @SpoonRadomiserbot</span>
                <span className="tabular-nums">{message.length}/1000</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSending || message.trim().length < 3}
              className="liquid-btn-accent flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-extrabold disabled:opacity-55"
            >
              {isSending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <SendChannelIcon className="h-4 w-4" />
              )}
              <span>{isSending ? 'Отправка...' : 'Отправить сообщение'}</span>
            </button>

            <button
              type="button"
              onClick={() => openTelegramLinkSafe('https://t.me/MikySauce')}
              className="liquid-btn flex w-full items-center justify-center gap-1.5 rounded-full py-2.5 text-xs font-bold"
            >
              <span>Написать в личку @MikySauce</span>
              <ExternalLink className="h-3.5 w-3.5 text-[#7B5CFF]" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
