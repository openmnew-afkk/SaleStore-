import React from 'react';

export const BalanceCardSkeleton: React.FC = () => (
  <div className="glass-card rounded-3xl p-5 shadow-lg shadow-indigo-500/10">
    <div className="skeleton-shimmer h-3.5 w-32 rounded-full" />
    <div className="mt-3 flex items-baseline gap-3">
      <div className="skeleton-shimmer h-11 w-20 rounded-2xl" />
      <div className="skeleton-shimmer h-4 w-28 rounded-full" />
    </div>
    <div className="mt-5 grid grid-cols-2 gap-2.5">
      <div className="skeleton-shimmer h-11 rounded-2xl" />
      <div className="skeleton-shimmer h-11 rounded-2xl" />
    </div>
  </div>
);

export const CarouselSkeleton: React.FC = () => (
  <div className="-mx-4 flex gap-3.5 overflow-hidden px-4 pb-2">
    {[0, 1].map((idx) => (
      <div
        key={idx}
        className="glass-card w-[82vw] max-w-[330px] shrink-0 overflow-hidden rounded-3xl shadow-lg shadow-indigo-500/10"
      >
        <div className="skeleton-shimmer h-40 w-full" />
        <div className="space-y-3 p-4">
          <div className="skeleton-shimmer h-4 w-3/4 rounded-full" />
          <div className="skeleton-shimmer h-4 w-1/2 rounded-full" />
          <div className="flex items-center justify-between pt-1">
            <div className="skeleton-shimmer h-3.5 w-20 rounded-full" />
            <div className="skeleton-shimmer h-7 w-24 rounded-full" />
          </div>
        </div>
      </div>
    ))}
  </div>
);

export const GiveawayListSkeleton: React.FC<{ count?: number }> = ({
  count = 3,
}) => (
  <div className="space-y-4">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="glass-card overflow-hidden rounded-3xl shadow-lg shadow-indigo-500/10"
      >
        <div className="skeleton-shimmer h-40 w-full" />
        <div className="space-y-2.5 p-4">
          <div className="skeleton-shimmer h-4 w-4/5 rounded-full" />
          <div className="skeleton-shimmer h-3.5 w-full rounded-full" />
          <div className="flex items-center justify-between pt-2">
            <div className="skeleton-shimmer h-3.5 w-24 rounded-full" />
            <div className="skeleton-shimmer h-8 w-28 rounded-full" />
          </div>
        </div>
      </div>
    ))}
  </div>
);

export const DetailSkeleton: React.FC = () => (
  <div className="space-y-4 pb-28">
    <div className="flex items-center justify-between pt-1">
      <div className="skeleton-shimmer h-9 w-24 rounded-full" />
      <div className="skeleton-shimmer h-7 w-28 rounded-full" />
    </div>
    <div className="glass-card overflow-hidden rounded-3xl">
      <div className="skeleton-shimmer h-56 w-full" />
      <div className="space-y-3 p-5">
        <div className="skeleton-shimmer h-6 w-3/4 rounded-full" />
        <div className="skeleton-shimmer h-4 w-full rounded-full" />
        <div className="skeleton-shimmer h-4 w-2/3 rounded-full" />
      </div>
    </div>
    <div className="grid grid-cols-4 gap-2">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="skeleton-shimmer h-16 rounded-2xl" />
      ))}
    </div>
  </div>
);
