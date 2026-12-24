import type Decimal from 'break_eternity.js';
import { player } from '@/player';
import { add_preserving } from './decimal';
export const CurrencyKindObj = {
  matter: 'matter',
  deflator: 'deflator',
  deflationPower: 'deflationPower',
  overflowPoint: 'overflowPoint',
  helium: 'helium',
  energy: 'energy'
} as const;
export type CurrencyKind = typeof CurrencyKindObj[keyof typeof CurrencyKindObj];
export const CurrencyName={
  matter: "MT",
  deflator: "DF",
  deflationPower: "DP",
  overflowPoint: "OP",
  helium: "He",
  energy: "eV"
} as const satisfies {
  [key in CurrencyKind]: string;
};

interface CurrencyConstData{
  kind: CurrencyKind
  name: string
};
const currencyConstObj = {}
export function canSetCurrency(currency: CurrencyKind){
  if(currency==='matter' && player.isOverflowing) return false;
  else return true;
}
export function setCurrency(currency: CurrencyKind, v: Decimal) {
  switch (currency) {
    case CurrencyKindObj.matter:
      player.matter = v;
      break;
    case CurrencyKindObj.deflator:
      player.deflator = v;
      break;
    case CurrencyKindObj.deflationPower:
      player.deflationPower = v;
      break;
    case CurrencyKindObj.overflowPoint:
      player.overflowPoint = v;
      break;
    case CurrencyKindObj.helium:
      player.fusion.helium = v;
      break;
    case CurrencyKindObj.energy:
      player.fusion.energy = v;
      break;
    default:
      let leftover: never = currency;
      throw new TypeError(`Unknown CurrencyKind: ${leftover}`);
      break;
  }
}
export function getCurrency(currency: CurrencyKind) {
  switch (currency) {
    case CurrencyKindObj.matter:
      return player.matter;
    case CurrencyKindObj.deflator:
      return player.deflator
    case CurrencyKindObj.deflationPower:
      return player.deflationPower;
    case CurrencyKindObj.overflowPoint:
      return player.overflowPoint
    case CurrencyKindObj.helium:
      return player.fusion.helium
    case CurrencyKindObj.energy:
      return player.fusion.energy
    default:
      let leftover: never = currency;
      throw new TypeError(`Unknown CurrencyKind: ${leftover}`);
      break;
  }
}
export function addCurrency(currency: CurrencyKind, v: Decimal) {
  switch (currency) {
    case CurrencyKindObj.matter:
      if(v.sign===1) player.totalMatter = add_preserving(player.totalMatter,v);
      player.matter = add_preserving(player.matter,v);
      break;
    case CurrencyKindObj.deflator:
      player.deflator = add_preserving(player.deflator,v);
      break;
    case CurrencyKindObj.deflationPower:
      player.deflationPower = add_preserving(player.deflationPower,v);
      break;
    case CurrencyKindObj.overflowPoint:
      player.overflowPoint = add_preserving(player.overflowPoint,v);
      break;
    case CurrencyKindObj.helium:
      player.fusion.helium = add_preserving(player.fusion.helium,v);
      break;
    case CurrencyKindObj.energy:
      player.fusion.energy = add_preserving(player.fusion.energy,v);
      break;
    default:
      currency satisfies never;
      throw new TypeError(`Unknown CurrencyKind: ${currency}`);
      break;
  }
}