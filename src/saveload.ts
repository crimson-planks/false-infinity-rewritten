/** @prettier */
import Decimal from 'break_eternity.js';
import { getDefaultPlayer, player, setPlayer, type Player } from './player';
import { displayError } from './ui';
const LEGACY_DECIMAL_CONVERSION = false;

export type serializableObject =
  | string
  | number
  | boolean
  | null
  | {
      _type: 'NaN' | 'Infinity' | '-Infinity' | 'undefined';
    }
  | {
      _type: 'Decimal';
      v?: string;
      sign?: number;
      mag?: number;
      layer?: number;
    }
  | serializableObject[]
  | {
      [key: string]: serializableObject;
    };
//class-transformer doesn't work since break_eternity.js targets es5 (classes were added in es6)
export function serialize(obj: unknown): serializableObject {
  if (typeof obj === 'boolean') return obj;
  if (typeof obj === 'string') {
    return obj;
  }
  if (typeof obj === 'bigint') {
    throw new TypeError('BigInts are not supported');
  }
  if (typeof obj === 'function') {
    throw new TypeError('Functions are not supported due to injection attacks');
  }
  if (typeof obj === 'symbol') {
    throw new TypeError('Symbols are not supported');
  }
  if (typeof obj === 'number') {
    if (Number.isNaN(obj)) return { _type: 'NaN' };
    if (!isFinite(obj)) {
      if (obj > 0) return { _type: 'Infinity' };
      else return { _type: '-Infinity' };
    }
    return obj;
  }
  if (obj instanceof Array) {
    return obj.map((v) => serialize(v));
  }
  if (obj instanceof Decimal) {
    if (LEGACY_DECIMAL_CONVERSION)
      return {
        _type: 'Decimal',
        sign: serialize(obj.sign),
        mag: serialize(obj.mag),
        layer: serialize(obj.layer)
      };
    return {
      _type: 'Decimal',
      v: obj.toString()
    };
  }
  if (typeof obj === 'undefined') {
    return { _type: 'undefined' };
  }
  if (obj === null) return null;
  //if (typeof obj === 'object') {
    const rslt: { [key: string]: serializableObject } = {};
    const objcopy: {[key: string]: unknown} = {};
    const pn = Object.getOwnPropertyNames(obj);
    Object.assign(objcopy,obj);
    for(let key in objcopy){
      rslt[key] = serialize(objcopy[key]);
    }
    return rslt;
  //}
  return { _type: 'undefined' };
}
export function deserialize(obj: serializableObject): {} | null | undefined {
  if (obj === null) return null;
  if (typeof obj === 'boolean') return obj;
  if (typeof obj === 'string') return obj;
  if (obj instanceof Array) {
    return obj.map((v) => deserialize(v));
  }
  if (typeof obj === 'number') return obj;
  if (obj._type === 'NaN') return NaN;
  if (obj._type === 'Infinity') return Infinity;
  if (obj._type === '-Infinity') return -Infinity;
  if (obj._type === 'undefined') return undefined;
  if (obj._type === 'Decimal') {
    if (typeof obj?.v === 'string') return Decimal.fromString(obj.v);
    if (
      typeof obj?.sign === 'number' &&
      typeof obj?.layer === 'number' &&
      typeof obj?.mag === 'number'
    )
      return Decimal.fromComponents(obj.sign, obj.layer, obj.mag);
    return Decimal.fromDecimal(Decimal.dZero);
  }
  if (obj._type) throw new TypeError(`Invalid _type ${obj._type}`);
  if (typeof obj === 'object') {
    const objcopy: {[key: string]: serializableObject} = {}
    const rslt: { [key: string]: unknown } = {};
    Object.assign(objcopy, obj);
    for (let key in objcopy) {
      rslt[key] = deserialize(objcopy[key]);
    }
    return rslt;
  }
  return undefined;
}
function base64ToBytes(base64:string) {
  const binString = atob(base64);
  return Uint8Array.from(binString, (m) => m.codePointAt(0)!);
}

function bytesToBase64(bytes: Uint8Array) {
  const binString = Array.from(bytes, (x) => String.fromCodePoint(x)).join("");
  return btoa(binString);
}
export function save() {
  localStorage.setItem('FalseInfinityRSave', JSON.stringify(serialize(player)));
}
export function load() {
  let storageStr = localStorage.getItem('FalseInfinityRSave');
  if (storageStr === null) storageStr = '{}';
  try{
    setPlayer(deserialize(JSON.parse(storageStr ?? '{}')) as Player);
  }
  catch(err: unknown){
    displayError("While loading player data from localStorage:\n"+String(err))
  }
  finally{
    fixSave();
  }
}
export function mergeObj_nocopy(
  obj_to: { [key: string | number | symbol]: any },
  obj_from: { [key: string | number | symbol]: any }
): any {
  const rslt: { [key: string]: unknown } = obj_to;
  Object.keys(obj_from).forEach((key) => {
    if (rslt[key] === undefined || rslt[key] === null) {
      rslt[key] = obj_from[key];
    } else if (typeof obj_to[key] === 'object' || typeof obj_from[key] === 'object')
      rslt[key] = mergeObj_nocopy(obj_to[key], obj_from[key]);
  });
  return rslt;
}
/** adds missing properties to save*/
export function fixSave() {
  const defaultPlayer = getDefaultPlayer();
  setPlayer(mergeObj_nocopy(player, defaultPlayer));
}
