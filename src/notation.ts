/** @prettier */
import Decimal, { type DecimalSource } from 'break_eternity.js';
import {
  Presets,
  BaseConvert,
  toDecimal,
  Notation,
  scientifify,
  CustomNotation
} from 'eternal_notations';
import { getOverflowLimit } from './prestige.js';
import { floorSlog10 } from './decimal.js';

const NaNString = 'NaN';
const OverflowString = 'Error: Overflow';
const NegativeOverflowString = '-Error: Overflow'

export const NotationIdEnum = {
  default: 'default',
  scientific: 'scientific',
  logarithm: 'logarithm',
  standard: 'standard',
  mixedScientific: 'mixedScientific',
  SI: 'SI',
  mixedSI: 'mixedSI',
  lexicographic: 'lexicographic',
  inequality: 'inequality',
  binaryInequality: 'binaryInequality',
  defaultString: 'defaultString'
} as const;
Object.freeze(NotationIdEnum);
export type NotationId = (typeof NotationIdEnum)[keyof typeof NotationIdEnum];

export const notationArray = [
  'default',
  'scientific',
  'logarithm',
  'standard',
  'mixedScientific',
  'SI',
  'mixedSI',
  'lexicographic',
  'inequality',
  'binaryInequality',
  'defaultString'
] as const satisfies NotationId[];
Object.freeze(notationArray);

export const NotationIdSet = Object.freeze(new Set(notationArray));

/**
 * From Eternal-Notations/src/presets.ts
 */
function defaultRound(value: Decimal) {
  if (value.eq(0)) return new Decimal(0);
  return value.abs().log10().floor().sub(3).pow_base(10).min(1);
}

/**
 *
 * @param digitsArray an array of arrays of digits. This should be an array of 'components', which is an array of digits.
 *
 * @param signArray an array of numbers (-1, 0, 1), corresponding to the sign of each component.
 * signArray[i] should correspond to the sign of digitsArray[i].
 * @param lessThanStr string when current digit < next digit. Defaults to `'<'`
 * @param equalToStr string when current digit = next digit. Defaults to `'='`
 * @param greaterThanStr string when current digit = next digit. Defaults to `'>'`
 * @param positiveOpeningBracket the string to place at the end of a component if it is positive. Defaults to `'('`
 * @param negativeOpeningBracket the string to place at the end of a component if it is negative. Defaults to `')'`
 * @param positiveClosingBracket the string to place at the start of a component if it is positive. Defaults to `')'`
 * @param negativeClosingBracket the string to place at the start of a component if it is negative. Defaults to `'('`
 */
export function inequality_core(
  digitsArray: number[][],
  signArray: number[],
  lessThanStr: string = '<',
  equalToStr: string = '=',
  greaterThanStr: string = '>',
  positiveOpeningBracket: string = '(',
  negativeOpeningBracket: string = ')',
  positiveClosingBracket: string = ')',
  negativeClosingBracket: string = '('
) {
  const resultArray: string[] = [];
  for (let i = 0; i < digitsArray.length; i++) {
    let digitsArrayI = digitsArray[i];
    for (let j = 0; j < digitsArrayI.length - 1; j++) {
      let curr = digitsArrayI[j];
      let next = digitsArrayI[j + 1];
      if (curr < next) resultArray.push(lessThanStr);
      else if (curr === next) resultArray.push(equalToStr);
      else resultArray.push(greaterThanStr);
    }
    if (i === digitsArray.length - 1) break;
    let curr = digitsArrayI[digitsArrayI.length - 1];
    let next = digitsArray[i + 1][0];
    const openingBrackets = signArray[i] < 0 ? negativeOpeningBracket : positiveOpeningBracket;
    const closingBrackets = signArray[i + 1] < 0 ? negativeClosingBracket : positiveClosingBracket;
    if (curr < next) resultArray.push(`${openingBrackets}<${closingBrackets}`);
    else if (curr === next) resultArray.push(`${openingBrackets}=${closingBrackets}`);
    else resultArray.push(`${openingBrackets}>${closingBrackets}`);
  }
  return resultArray.join('');
}
/**
 * Converts a positive integer `n` to a given base (a positive integer), and returns an array of the digits.
 * a negative base will result in erroneous return value.
 * @param n a positive integer
 * @param base a positive integer
 */
export function integer_BaseConvertToDigitArray(n: number, base: number): number[] {
  const rsltArray: number[] = [];
  let currN = n;
  let remainder: number = 0;
  if (!Number.isFinite(n)) return [];
  if (n === 0) return [0];
  while (currN >= 1) {
    remainder = currN % base;
    currN = Math.floor(currN / base);
    rsltArray.push(remainder);
  }
  return rsltArray.reverse();
}
export function nonInteger_BaseConvertToDigitArray(
  n: number,
  base: number,
  numDigits: number
): number[] {
  const rsltArray: number[] = [];
  let currN = n;
  let intPart: number = 0;
  if (n >= 1) return [];
  for (let i = 0; i < numDigits; i++) {
    intPart = Math.floor(currN * base);
    currN = currN * base - intPart;
    rsltArray.push(intPart);
  }
  /*rounding
  if (currN >= 1 / 2 - 1e-10) rsltArray[numDigits - 1]++;
  for (let i = numDigits - 1; i >= 1; i--) {
    if (rsltArray[i] >= base) {
      rsltArray[i] -= base;
      rsltArray[i - 1]++;
    }
  }
  */
  return rsltArray;
}
/**
 * @deprecated Use {@link InequalityNotation} instead
 */
function formatInequality(
  value: Decimal,
  base: number,
  rounding: Decimal = Decimal.pow(base, 4),
  manRounding: Decimal = Decimal.fromDecimal(rounding),
  superExpRounding: number = Math.pow(base, 4),
  lessThanStr: string = '<',
  equalToStr: string = '=',
  greaterThanStr: string = '>',
  positiveOpeningBracket: string = '(',
  negativeOpeningBracket: string = ')',
  positiveClosingBracket: string = ')',
  negativeClosingBracket: string = '('
) {
  let recipFlag = false;
  let negFlag = false;
  let layerSign = 1;
  let magSign = 1;

  let mabsvalue = new Decimal(value);
  if (mabsvalue.neq(0) && mabsvalue.abs().lt(1)) {
    recipFlag = true;
    mabsvalue = mabsvalue.recip();
    layerSign = -1;
  }
  if (mabsvalue.sign === -1) {
    negFlag = true;
    mabsvalue = mabsvalue.neg();
    magSign = -1;
  }
  if (value.neq(0) && (value.abs().lte(rounding.recip()) || mabsvalue.gte(Decimal.pow(base, 16)))) {
    const layer = mabsvalue
      .slog(base, 100, true)
      .sub(new Decimal(16).slog(base, 100, true))
      .floor()
      .toNumber();
    const mag = mabsvalue.iteratedlog(base, layer, true);
    const roundedMag = mag.mul(manRounding).round().div(manRounding);
    const magIntPart = roundedMag.floor();
    const magResPart = roundedMag.sub(magIntPart);
    const magIntDigitArray = integer_BaseConvertToDigitArray(magIntPart.toNumber(), base).map(
      (v) => v * magSign
    );
    const magResDigitArray = nonInteger_BaseConvertToDigitArray(magResPart.toNumber(), base, 4).map(
      (v) => v * magSign
    );
    if (layer >= Math.pow(base, 16)) {
      const logLayer = Math.log2(layer) / Math.log2(base);
      const roundedLogLayer = Math.round(logLayer * superExpRounding) / superExpRounding;
      const logLayerIntPart = Math.floor(roundedLogLayer);
      const logLayerResPart = roundedLogLayer - logLayerIntPart;
      const logLayerIntDigitArray = integer_BaseConvertToDigitArray(logLayerIntPart, base).map(
        (v) => v * layerSign
      );
      const logLayerResDigitArray = nonInteger_BaseConvertToDigitArray(
        logLayerResPart,
        base,
        4
      ).map((v) => v * layerSign);
      return inequality_core(
        [logLayerIntDigitArray, logLayerResDigitArray, magIntDigitArray, magResDigitArray],
        [layerSign, layerSign, magSign, magSign],
        lessThanStr,
        equalToStr,
        greaterThanStr,
        positiveOpeningBracket,
        negativeOpeningBracket,
        positiveClosingBracket,
        negativeClosingBracket
      );
    }
    const layerDigitArray: number[] = integer_BaseConvertToDigitArray(layer, base).map(
      (v) => v * layerSign
    );
    return inequality_core(
      [layerDigitArray, magIntDigitArray, magResDigitArray],
      [layerSign, magSign, magSign]
    );
  } else {
    const roundedAbsValue = value.abs().mul(rounding).round().div(rounding);
    const intPart = roundedAbsValue.floor();
    const remPart = roundedAbsValue.sub(intPart);
    const intDigitArray: number[] = integer_BaseConvertToDigitArray(intPart.toNumber(), base).map(
      (v) => v * magSign
    );
    const remDigitArray: number[] = nonInteger_BaseConvertToDigitArray(
      remPart.toNumber(),
      base,
      4
    ).map((v) => v * magSign);
    return inequality_core(
      [intDigitArray, remDigitArray],
      [magSign, magSign],
      lessThanStr,
      equalToStr,
      greaterThanStr,
      positiveOpeningBracket,
      negativeOpeningBracket,
      positiveClosingBracket,
      negativeClosingBracket
    );
  }
}
/**
 * Inequality Notation.
 * @param base
 * @param rounding
 * @param manRounding
 * @param superExpRounding
 * @param inequalityChars
 * @param inBetweenChars [[positiveOpeningBracket, positiveClosingBracket], [negativeOpeningBracket, negativeClosingBracket]].
 * An pair of pairs of strings that are used as the between characters for inequality notation. The first pair is when the corresponding section is positive or zero, and the second pair is when the corresponding section is negative. In each pair, the first entry goes between the previous section and the sign, and the second entry goes between the sign and the next section.
 */
export class InequalityNotation extends Notation {
  private _base: number;
  public decimalPlaces: number;
  public rounding: Decimal;
  public manRounding: Decimal;
  public superExpRounding: number;
  public inequalityChars: [string, string, string];
  public inBetweenChars: [[string, string], [string, string]];
  constructor(
    base: number,
    decimalPlaces: number,
    rounding: Decimal = new Decimal(Math.pow(base, decimalPlaces)),
    manRounding: Decimal = Decimal.fromDecimal(rounding),
    superExpRounding: number = Math.pow(base, decimalPlaces),
    inequalityChars: [string, string, string] = ['<', '=', '>'],
    inBetweenChars: [[string, string], [string, string]] = [
      ['(', ')'],
      [')', '(']
    ]
  ) {
    super();
    this.infinityString = inBetweenChars[0][0] + inBetweenChars[0][1];
    this.negativeInfinityString = inBetweenChars[1][0] + inBetweenChars[1][1];
    this.NaNString =
      inBetweenChars[0][0] +
      inBetweenChars[1][0] +
      inequalityChars.join('') +
      inBetweenChars[0][1] +
      inBetweenChars[1][1];

    this._base = base;
    this.decimalPlaces = decimalPlaces;
    this.rounding = rounding;
    this.manRounding = manRounding;
    this.superExpRounding = superExpRounding;
    this.inequalityChars = inequalityChars;
    this.inBetweenChars = inBetweenChars;
  }
  public get base() {
    return this._base;
  }
  public set base(base: number) {
    if (base < 1) throw RangeError('base < 1 in Inequality Notation');
    if (!Number.isInteger(base)) throw new RangeError('Non-integer base in Inequality Notation');
    this._base = base;
  }
  public name = 'Inequality Notation';
  public formatNegativeDecimal(value: Decimal): string {
    return this.formatDecimal(value.neg());
  }
  public formatDecimal(value: Decimal): string {
    let recipFlag = false;
    let negFlag = false;
    let layerSign = 1;
    let magSign = 1;

    let mabsvalue = new Decimal(value);
    if (mabsvalue.neq(0) && mabsvalue.abs().lt(1)) {
      recipFlag = true;
      mabsvalue = mabsvalue.recip();
      layerSign = -1;
    }
    if (mabsvalue.sign === -1) {
      negFlag = true;
      mabsvalue = mabsvalue.neg();
      magSign = -1;
    }
    if (
      value.neq(0) &&
      (value.abs().lte(this.rounding.recip()) || mabsvalue.gte(Decimal.pow(this._base, 16)))
    ) {
      const layer = mabsvalue
        .slog(this._base, 100, true)
        .sub(new Decimal(16).slog(3, 100, true))
        .floor()
        .toNumber();
      const mag = mabsvalue.iteratedlog(this._base, layer, true);
      const roundedMag = mag.mul(this.manRounding).round().div(this.manRounding);
      const magIntPart = roundedMag.floor();
      const magResPart = roundedMag.sub(magIntPart);
      const magIntDigitArray = integer_BaseConvertToDigitArray(
        magIntPart.toNumber(),
        this._base
      ).map((v) => v * magSign);
      const magResDigitArray = nonInteger_BaseConvertToDigitArray(
        magResPart.toNumber(),
        this._base,
        this.decimalPlaces
      ).map((v) => v * magSign);
      if (layer >= Math.pow(3, 16)) {
        const logLayer = Math.log2(layer) / Math.log2(this._base);
        const roundedLogLayer =
          Math.round(logLayer * this.superExpRounding) / this.superExpRounding;
        const logLayerIntPart = Math.floor(roundedLogLayer);
        const logLayerResPart = roundedLogLayer - logLayerIntPart;
        const logLayerIntDigitArray = integer_BaseConvertToDigitArray(
          logLayerIntPart,
          this._base
        ).map((v) => v * layerSign);
        const logLayerResDigitArray = nonInteger_BaseConvertToDigitArray(
          logLayerResPart,
          this._base,
          this.decimalPlaces
        ).map((v) => v * layerSign);
        return inequality_core(
          [logLayerIntDigitArray, logLayerResDigitArray, magIntDigitArray, magResDigitArray],
          [layerSign, layerSign, magSign, magSign],
          this.inequalityChars[0],
          this.inequalityChars[1],
          this.inequalityChars[2],
          this.inBetweenChars[0][0],
          this.inBetweenChars[1][0],
          this.inBetweenChars[0][1],
          this.inBetweenChars[1][1]
        );
      }
      const layerDigitArray: number[] = integer_BaseConvertToDigitArray(layer, this._base).map(
        (v) => v * layerSign
      );
      return inequality_core(
        [layerDigitArray, magIntDigitArray, magResDigitArray],
        [layerSign, magSign, magSign],
        this.inequalityChars[0],
        this.inequalityChars[1],
        this.inequalityChars[2],
        this.inBetweenChars[0][0],
        this.inBetweenChars[1][0],
        this.inBetweenChars[0][1],
        this.inBetweenChars[1][1]
      );
    } else {
      const roundedAbsValue = value.abs().mul(this.rounding).round().div(this.rounding);
      const intPart = roundedAbsValue.floor();
      const remPart = roundedAbsValue.sub(intPart);
      const intDigitArray: number[] = integer_BaseConvertToDigitArray(
        intPart.toNumber(),
        this._base
      ).map((v) => v * magSign);
      const remDigitArray: number[] = nonInteger_BaseConvertToDigitArray(
        remPart.toNumber(),
        this._base,
        this.decimalPlaces
      ).map((v) => v * magSign);
      return inequality_core(
        [intDigitArray, remDigitArray],
        [magSign, magSign],
        this.inequalityChars[0],
        this.inequalityChars[1],
        this.inequalityChars[2],
        this.inBetweenChars[0][0],
        this.inBetweenChars[1][0],
        this.inBetweenChars[0][1],
        this.inBetweenChars[1][1]
      );
    }
  }
  public format(value: DecimalSource): string {
    let decimal = toDecimal(value);

    if (decimal.isNan()) return this.NaNString;

    if (this.isInfinite(decimal)) return decimal.sign < 0 ? this.negativeInfinite : this.infinite;

    if (decimal.neq(0) && this.isInfinite(decimal.recip())) {
      return this.format(0);
    }
    //inequality has representations for negative numbers
    return this.formatDecimal(decimal);
  }
}

export const formatLex = (function(){
  const mufano_pStartLog = 299.99997828473306; //Math.log10(9.9995e299)+128*Number.EPSILON
  const mufano_pStartValue = Decimal.fromComponents(1, 1, mufano_pStartLog);
  const bc = (v: number) =>
      BaseConvert(v, 10, 3, -4, 0, -1, -1, undefined, undefined, undefined, '_');

  return function formatLex(value: DecimalSource): string {
    const valueD = new Decimal(value);
    const valueN = valueD.toNumber();
    if(valueD.isNan()) throw RangeError("Attempt to format NaN"); //since NaN is uncomparable, it is invalid
    if(valueD.eq(Decimal.dNegInf)) return '%';
    if(valueD.eq(Decimal.dInf)) return '~'
    if (valueD.lt(0)) return '-'; //doesn't support negative numbers
    if (valueD.lt(9.9995e-8) && valueD.neq(0)) return '0/'; //doesn't support negative exponents
    '0P';
    '0X';
    if (valueD.lt(9.9995e-1)) {
      let r = 1e4;
      if(valueD.lt(9.9995e-7)) r=1e10;
      else if(valueD.lt(9.9995e-6)) r=1e9;
      else if(valueD.lt(9.9995e-5)) r=1e8;
      else if(valueD.lt(9.9995e-4)) r=1e7;
      else if(valueD.lt(9.9995e-3)) r=1e6;
      else if(valueD.lt(9.9995e-2)) r=1e5;
      const roundedN = Math.round(valueN * r) / r;
      const bcRoundedN = bc(roundedN);
      return bcRoundedN;
    }
    if (valueD.lt(99999.9995)) {
      //1e5 - maxErrorFromRounding
      //const maxErrorFromRounding = 1e-3 / 2; //0.0005
      const roundedN = Math.round(valueN * 1e3) / 1e3;
      const bcRoundedN = bc(roundedN);
      if (valueD.lt(9.9995)) return bcRoundedN; //10 - maxErrorFromRounding
      if (valueD.lt(99.9995)) return `a${bcRoundedN}`; //100 - maxErrorFromRounding
      if (valueD.lt(999.9995)) return `b${bcRoundedN}`; //1000 - maxErrorFromRounding
      if (valueD.lt(9999.9995)) return `c${bcRoundedN}`; //10000 - maxErrorFromRounding
      return `d${bcRoundedN}`;
    } else if (valueD.lt(mufano_pStartValue)) {
      const [mantissa, exp] = scientifify(valueD, 10, 1e-3);
      //console.log(`${mantissa}, ${exp}`);
      const manStr = BaseConvert(
        mantissa.toNumber(),
        10,
        3,
        undefined,
        undefined,
        -1,
        undefined,
        undefined,
        undefined,
        undefined,
        ''
      );
      return `e${exp.toFixed(0).padStart(3, '0')}_${manStr}`;
    } else {
      const hyperExp = floorSlog10(valueD, mufano_pStartLog);
      const mag = new Decimal(valueD);
      mag.layer -= hyperExp;
      console.log(mag, hyperExp);
      if (valueD.lt(Decimal.fromComponents(1, 1e5, mufano_pStartLog))) {
        //TODO: apply the correct rounding (pStartValue < mag < 10^pStartValue)

        return `p${formatLex(hyperExp)}_${formatLex(mag)}`;
      } else if (valueD.lt(Decimal.fromComponents(1, 1e12, mufano_pStartLog))) {
        const layerExp =  Math.floor(Math.log10(hyperExp))
        //here, the layer count must be displayed in full precision, down to the ones digit.
        return `pe${layerExp.toFixed(0).padStart(3, '0')}_${hyperExp.toFixed(0)}_${formatLex(mag)}`;
      } else
        //from here, the mag must not be shown, such that the layer can be abbreviated.
        return `p${formatLex(hyperExp)}`;
    }
  }
})();

function isDisplayInfinite(d: Decimal, overflowLimit: Decimal) {
  return Decimal.cmpabs(d, overflowLimit)==1;
}

function format_isInfinite(d: Decimal) {
  return isDisplayInfinite(d, getOverflowLimit());
}
const defaultNotationGlobals = Object.freeze([
  undefined,
  OverflowString,
  NegativeOverflowString,
  NaNString,
  format_isInfinite
] as const);

export const notations = {
  default: Presets.Default.setNotationGlobals(...defaultNotationGlobals),
  scientific: Presets.Scientific.setNotationGlobals(...defaultNotationGlobals),
  logarithm: Presets.Logarithm.setNotationGlobals(...defaultNotationGlobals),
  standard: Presets.Standard.setNotationGlobals(...defaultNotationGlobals),
  mixedScientific: Presets.MixedScientific.setNotationGlobals(...defaultNotationGlobals),
  SI: Presets.SI.setNotationGlobals(...defaultNotationGlobals),
  mixedSI: Presets.MixedSI.setNotationGlobals(...defaultNotationGlobals),
  lexicographic: new CustomNotation(formatLex, false, false).setNotationGlobals(...defaultNotationGlobals).setName('Lexicographic'),
  inequality: new InequalityNotation(
    3,
    4,
    undefined,
    undefined,
    undefined,
    ['<', '=', '>'],
    [
      ['(', ')'],
      [')', '(']
    ]
  ).setName('Inequality'),
  binaryInequality: new InequalityNotation(
    2,
    6,
    undefined,
    undefined,
    undefined,
    ['<', '=', '>'],
    [
      ['(', ')'],
      [')', '(']
    ]
  ).setName('Binary Inequality'),
  defaultString: new CustomNotation((v)=>v.toString(),false,false).setName('Default String')
};
export const HTMLnotations = {
  ...notations,
  inequality: new InequalityNotation(
    3,
    4,
    undefined,
    undefined,
    undefined,
    ['&lt;', '=', '&gt;'],
    [
      ['(', ')'],
      [')', '(']
    ]
  ).setName('Inequality'),
  binaryInequality: new InequalityNotation(
    2,
    6,
    undefined,
    undefined,
    undefined,
    ['&lt;', '=', '&gt;'],
    [
      ['(', ')'],
      [')', '(']
    ]
  ).setName('Binary Inequality')
};
//TODO: add caching to this
export function formatValue(inputValue: DecimalSource, notation: NotationId) {
  inputValue = new Decimal(inputValue);
  try {
    if(format_isInfinite(inputValue)){
      if(inputValue.sign===1) return notations[notation].infinityString;
      return notations[notation].negativeInfinityString ?? ("-"+notations[notation].infinityString);
    }
    return notations[notation].format(inputValue);
  } catch (error) {
    throw new TypeError(`Unknown notation name: ${notation}`);
  }
}
