import { buyMaxInterval, buyPossibleAutobuyer, getAutobuyerCostScaling, getAutobuyerInterval, getDeflationPowerAutobuyerIntervalDivideByDeflation, getIntervalCostScaling } from "./autobuyer";
import { BaseConvert, hyperscientifify, scientifify } from "eternal_notations";
import { formatLex, formatValue, inequality_core, integer_BaseConvertToDigitArray, nonInteger_BaseConvertToDigitArray, notations } from "./notation";
import { displayNumberAsBits, floorSlog10, floorSlog10_naive, nextNumber, pow10_accurate, viewNumber, viewNumberToNumber } from './decimal';
import { fixSave, load, mergeObj_nocopy, save, serialize, deserialize } from "./saveload";
import { ExponentialCostScaling, LinearCostScaling, SumFunctionCostScaling } from "./cost";
import { getDefaultPlayer, setPlayer } from "./player";
import { displayError, FormatTime } from "./ui";
import { canDeflate, deflationReset, getDeflatorGainScaling, getOverflowLimit, getPossibleDeflateAmount, overflowReset } from "./prestige";
import { get_matterDecay_dueTo_fusion } from "./fusion";

export const game_devTools={
  fixSave,
  displayError,
  toStringifiableObject: serialize,
  toUsableObject: deserialize,
  save,
  load,
  isPowLogSame(x: number){
    if(typeof x!== "number") return undefined;
    //also detect 0 and -0
    const rslt = Math.log10(Math.pow(10,x));
    if(Object.is(rslt,x)) return undefined;
    else return rslt;
  },
  pow10_accurate,
  displayNumberAsBits,
  viewNumber,
  viewNumberToNumber,
  nextNumber,
  getDefaultPlayer,
  setPlayer,
  getDeflationPowerAutobuyerIntervalDivideByDeflation,
  get_matterDecay_dueTo_fusion,
  getOverflowLimit,
  getDeflatorGainScaling,
  getAutobuyerInterval,
  BuyPossibleAutobuyer: buyPossibleAutobuyer,
  BuyMaxInterval: buyMaxInterval,
  getPossibleDeflateAmount,
  canDeflate,
  deflationReset,
  overflowReset,
  mergeObj_nocopy,
  LinearCostScaling,
  ExponentialCostScaling,
  SumFunctionCostScaling,
  getAutobuyerCostScaling,
  getIntervalCostScaling,
  BaseConvert,
  scientifify,
  hyperscientifify,
  floorSlog10_naive,
  floorSlog10,
  formatValue,
  FormatLex: formatLex,
  FormatTime,
  Integer_BaseConvertToDigitArray: integer_BaseConvertToDigitArray,
  NonInteger_BaseConvertToDigitArray: nonInteger_BaseConvertToDigitArray,
  inequality_core,
  notations
}