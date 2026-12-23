import React from 'react';
import { getEquipmentDef } from '../data/bobData';
import type { EquipSlot, OwnedEquipment } from '../types/bobGame';

interface PaperDollBobProps {
  equipped: Partial<Record<EquipSlot, string>>;
  inventory: OwnedEquipment[];
  size: 'arena' | 'pedestal';
  attacking?: boolean;
  hit?: boolean;
  shielded?: boolean;
}

export const PaperDollBob: React.FC<PaperDollBobProps> = ({
  equipped,
  inventory,
  size,
  attacking = false,
  hit = false,
  shielded = false,
}) => {
  const getDef = (slot: EquipSlot) => {
    const uid = equipped[slot];
    if (!uid) return undefined;
    const owned = inventory.find((i) => i.uid === uid);
    return owned ? getEquipmentDef(owned.itemId) : undefined;
  };

  const headDef = getDef('head');
  const bodyDef = getDef('body');
  const weaponDef = getDef('weapon');
  const accDef = getDef('accessory');
  const compDef = getDef('companion');

  const isArena = size === 'arena';
  const wrapClass = isArena ? 'h-[126px] w-[144px]' : 'h-[176px] w-[200px]';

  return (
    <div
      className={`relative flex items-end justify-center select-none ${wrapClass} ${
        attacking ? 'bob-lunge-right' : hit ? 'bob-hit-flash' : 'bob-idle'
      }`}
    >
      {/* Shield Aura */}
      {shielded && (
        <div className="pointer-events-none absolute inset-[-6%] z-30 rounded-full border-4 border-cyan-300 bg-cyan-400/20 shadow-[0_0_24px_rgba(34,211,238,0.85)] animate-pulse" />
      )}

      {/* Companion Patrick (behind/beside Bob) */}
      {compDef && (
        <img
          src={compDef.icon}
          alt=""
          style={compDef.tintFilter ? { filter: compDef.tintFilter } : undefined}
          className={`pointer-events-none absolute z-0 object-contain drop-shadow-[0_4px_6px_rgba(16,30,66,0.5)] ${
            isArena ? '-left-4 bottom-0 h-[58px] w-[58px]' : '-left-7 bottom-2 h-[82px] w-[82px]'
          }`}
        />
      )}

      {/* Layered Bob Paper Doll Container */}
      <div className={`relative z-10 ${isArena ? 'h-[118px] w-[118px]' : 'h-[164px] w-[164px]'}`}>
        {/* 1. Base Bob T-pose */}
        <img
          src="/assets/bob/bob_base.png"
          alt="Bob"
          className="h-full w-full object-contain drop-shadow-[0_6px_8px_rgba(16,30,66,0.5)]"
        />

        {/* 2. Equipped Body (Hawaiian Tactical Vest over torso) */}
        {bodyDef && (
          <img
            src={bodyDef.icon}
            alt=""
            style={bodyDef.tintFilter ? { filter: bodyDef.tintFilter } : undefined}
            className="pointer-events-none absolute left-1/2 top-[49%] w-[46%] -translate-x-1/2 -translate-y-1/2 object-contain"
          />
        )}

        {/* 3. Equipped Head (Crown / Bandana on top of Bob's sponge head) */}
        {headDef && (
          <img
            src={headDef.icon}
            alt=""
            style={headDef.tintFilter ? { filter: headDef.tintFilter } : undefined}
            className={`pointer-events-none absolute left-1/2 -translate-x-1/2 object-contain ${
              headDef.id.includes('crown')
                ? '-top-[14%] w-[44%]'
                : 'top-[4%] w-[46%]'
            }`}
          />
        )}

        {/* 4. Equipped Accessory (Sunglasses + Gold Grill badge) */}
        {accDef && (
          <img
            src={accDef.icon}
            alt=""
            style={accDef.tintFilter ? { filter: accDef.tintFilter } : undefined}
            className="pointer-events-none absolute left-1/2 top-[34%] w-[26%] -translate-x-1/2 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
          />
        )}

        {/* 5. Equipped Weapon (Bubble Gatling held on right arm) */}
        {weaponDef && (
          <img
            src={weaponDef.icon}
            alt=""
            style={weaponDef.tintFilter ? { filter: weaponDef.tintFilter } : undefined}
            className="pointer-events-none absolute -right-[14%] top-[38%] w-[54%] rotate-[-6deg] object-contain drop-shadow-[0_4px_8px_rgba(16,30,66,0.65)]"
          />
        )}
      </div>
    </div>
  );
};
