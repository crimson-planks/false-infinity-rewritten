/** @prettier */
import Decimal from 'break_eternity.js';
import { ConstantCostScaling, CostScaling, ExponentialCostScaling, LinearCostScaling } from './cost';
import { player } from './player';
import {
  addCurrency, CurrencyKindObj,
  getCurrency
} from './currency';
import { autobuyerConstObj } from './autobuyer_const';
import { gameCache, gameCache_upgradeEffectValue } from './cache';
import { deflationReset, getMatterAutobuyerCostScalingReductionByDeflation, getPossibleDeflateAmount, moleReset, overflowReset } from './prestige';
import { upgradeConstObj } from './upgrade';
import { getOverflowChallengeCompletion } from './challenge';
import { d0_5 } from './constants';
import { getTranslatedDeflationPower } from './deflation_power';

export function getAutobuyerCostScaling({ kind, ord }: AutobuyerLocation): CostScaling {
  const ics = autobuyerConstObj[kind][ord].initialCostScaling;
  if (kind === AutobuyerKindObj.Matter){
    if(!(ics instanceof LinearCostScaling)) return ics; //this should never happen
    return new LinearCostScaling({
      baseCost: ics.baseCost.sub(gameCache.translatedDeflationPower.cachedValue).add(player.currentOverflowChallenge=='oc3' ? player.challengeStuff.inflationPower : Decimal.dZero),
      baseIncrease: ics.baseIncrease.sub(getMatterAutobuyerCostScalingReductionByDeflation())
    });
  }
  else if (kind === AutobuyerKindObj.DeflationPower) {
    if(ord===0){
      /*if(player.currentOverflowChallenge==='oc5'){
        return new ConstantCostScaling(ics.baseCost.sub(gameCache.translatedDeflationPower.cachedValue))
      }*/
      if(player.challenges.overflow.oc5.completed){
        return new ConstantCostScaling(0)
      }
    }
    return ics;
  }
  else {
    kind satisfies never;
    throw new TypeError(`invalid AutobuyerKind: ${kind}`);
  }
}
export const overflowAutobuyerCostScaling = new ExponentialCostScaling({baseCost:1,baseIncrease:2});
export function canBuyOverflowAutobuyer(){
  const currentCost = overflowAutobuyerCostScaling.getCurrentCost(player.overflowAutobuyer.bought);
  if(player.overflowAutobuyer.bought>=5) return false;
  if(player.overflowPoint.lt(currentCost)) return false;
  return true;
}
export function buyOverflowAutobuyer(){
  if(!canBuyOverflowAutobuyer()) return;
  const currentCost = overflowAutobuyerCostScaling.getCurrentCost(player.overflowAutobuyer.bought);

  player.overflowPoint=player.overflowPoint.sub(currentCost);
  player.overflowAutobuyer.bought+=1;
}
export function getIntervalCostScaling({ kind, ord }: AutobuyerLocation) {
  const iics = autobuyerConstObj[kind][ord].initialIntervalCostScaling;
  if (kind === AutobuyerKindObj.Matter) {
    if(!(iics instanceof ExponentialCostScaling)) return iics; //this should never happen
    const finalIntervalCostScaling = new ExponentialCostScaling({
      baseCost: iics.baseCost,
      baseIncrease: iics.baseIncrease
    });
    if (player.upgrades.overflow[3].amount.gt(0))
      finalIntervalCostScaling.baseCost = finalIntervalCostScaling.baseCost.div(
        gameCache_upgradeEffectValue.overflow[3].cachedValue
      );
    if (player.currentOverflowChallenge==='oc2'){
      finalIntervalCostScaling.baseCost = finalIntervalCostScaling.baseCost.mul(finalIntervalCostScaling.baseIncrease.pow(player.challengeStuff.extraCostBump[ord]));
    }
    return finalIntervalCostScaling;
  }
  if (kind === AutobuyerKindObj.DeflationPower){
    if(ord===0){
      const finalIntervalCostScaling = new ExponentialCostScaling({
        baseCost: iics.baseCost,
        baseIncrease: iics.baseIncrease
      });
      if(player.currentOverflowChallenge==='oc5'){
        finalIntervalCostScaling.baseCost=finalIntervalCostScaling.baseCost.div(getTranslatedDeflationPower().max(1).sqrt())
      }
      if(player.challenges.overflow.oc5.completed){
        finalIntervalCostScaling.baseCost=finalIntervalCostScaling.baseCost.div(getTranslatedDeflationPower().max(1).root(16))
      }
      return finalIntervalCostScaling;
    }
    return iics;
  }
  else {
    kind satisfies never;
    throw new TypeError(`Invalid AutobuyerKind: ${kind}`);
  }
}

//all the methods here only change its internal state
//the functionality that changes external state are in seperate functions
export const AutobuyerKindObj = {
  Matter: 'matter',
  DeflationPower: 'deflationPower'
} as const;
Object.freeze(AutobuyerKindObj);
export type AutobuyerKind = (typeof AutobuyerKindObj)[keyof typeof AutobuyerKindObj];
export const AutobuyerKindArr = [
  'matter',
  'deflationPower'
] as const satisfies AutobuyerKind[];
Object.freeze(AutobuyerKindArr);
export interface AutobuyerSaveData {
  kind: AutobuyerKind;
  ord: number;
  amount: Decimal;
  timer: Decimal;
  intervalAmount: Decimal;
  toggle: boolean;
  option?: {
    [propName: string]: unknown;
  };
}
export interface AutobuyerLocation {
  kind: AutobuyerKind;
  ord: number;
}
export function getDefaultAutobuyerSaveData(loc: AutobuyerLocation): AutobuyerSaveData{
  return {
    kind: loc.kind,
    ord: loc.ord,
    amount: new Decimal(Decimal.dZero),
    timer: new Decimal(Decimal.dZero),
    intervalAmount: new Decimal(Decimal.dZero),
    toggle: true
  }
}
export function isAutobuyerUnlocked(loc: AutobuyerLocation){
  const {kind, ord} = loc;
  if(kind==='matter'){
    if(ord===0||ord===1) return true;
    else if(ord===2) return gameCache_upgradeEffectValue.overflow[8].cachedValue.gt(0) ?? false;
    else return false;
  }
  else if(kind==='deflationPower'){
    if(!gameCache.hasDeflated.cachedValue) return false;
    if(ord===0) return true;
    if(ord===1) return player.challenges.overflow.oc5.completed;
    return false;
  }
  else{
    let leftover: never = kind;
    console.error(TypeError(`Unknown AutobuyerKind: ${kind}`));
    return false;
  }
}
export function toggleAutobuyer(loc: AutobuyerLocation) {
  const { kind, ord } = loc;
  player.autobuyers[kind][ord].toggle = !player.autobuyers[kind][ord].toggle;
}
export function buyAutobuyer(loc: AutobuyerLocation, buyAmount: Decimal,precomputed:{cost?:Decimal}={}) {
  if(!isAutobuyerUnlocked(loc)) return;
  const { kind, ord } = loc;
  const currency = autobuyerConstObj[kind][ord].currency;
  const cost = precomputed?.cost ?? getAutobuyerCostScaling(loc).getTotalCostAfterPurchase(
    player.autobuyers[kind][ord].amount,
    buyAmount
  );
  if (cost.gt(getCurrency(currency))) return;
  //console.log(cost);
  if(player.currentOverflowChallenge==='oc5'){
    addCurrency(currency, cost.clampMin(0).neg());
  }
  else addCurrency(currency, cost.neg());
  player.autobuyers[kind][ord].amount = player.autobuyers[kind][ord].amount.add(buyAmount);
}
/** Buys `buyAmount` if possible, if not possible, buys the maximum amount that can be bought.
 */
export function buyPossibleAutobuyer(loc: AutobuyerLocation, buyAmount: Decimal) {
  if(!isAutobuyerUnlocked(loc)) return;
  const {kind, ord} = loc;
  const currency = autobuyerConstObj[kind][ord].currency;
  const acs = getAutobuyerCostScaling(loc);
  const possibleMaxAmount = acs.getAvailablePurchases(player.autobuyers[kind][ord].amount, getCurrency(currency)).floor();
  const actualBuyAmount = possibleMaxAmount.min(buyAmount);
  const cost = acs.getTotalCostAfterPurchase(player.autobuyers[kind][ord].amount, actualBuyAmount);
  buyAutobuyer(loc,actualBuyAmount,{cost:cost});
  //addCurrency(currency, cost.neg());
  //player.autobuyers[kind][ord].amount = player.autobuyers[kind][ord].amount.add(actualBuyAmount);
}
export function buyInterval(loc: AutobuyerLocation, buyAmount: Decimal) {
  if(!isAutobuyerUnlocked(loc)) return;
  const { kind, ord } = loc;
  const currency = autobuyerConstObj[kind][ord].intervalCurrency;
  const cost = getIntervalCostScaling({ kind, ord }).getTotalCostAfterPurchase(
    player.autobuyers[kind][ord].intervalAmount,
    buyAmount
  );
  if (cost.gt(getCurrency(currency))) return;
  addCurrency(currency, cost.neg());
  player.autobuyers[kind][ord].intervalAmount =
    player.autobuyers[kind][ord].intervalAmount.add(buyAmount);
  if(player.currentOverflowChallenge==='oc2' && kind==='matter'){
    for(let i=0;i<player.challengeStuff.extraCostBump.length;i++){
      if(ord===i) continue;
      player.challengeStuff.extraCostBump[i] = player.challengeStuff.extraCostBump[i].add(buyAmount);
    }
  }
}
export function buyMaxInterval(loc: AutobuyerLocation) {
  if(!isAutobuyerUnlocked(loc)) return;
  const { kind, ord } = loc;
  buyInterval(
    loc,
    getIntervalCostScaling(loc)
      .getAvailablePurchases(
        player.autobuyers[kind][ord].intervalAmount,
        getCurrency(autobuyerConstObj[kind][ord].intervalCurrency)
      )
      .max(0)
      .floor()
  );
}
export function clickMaxMatterAutobuyerInterval() {
  if(player.isOverflowing) return;
  for (let i = 0; i < autobuyerConstObj.matter.length; i++) {
    buyMaxInterval({ kind: AutobuyerKindObj.Matter, ord: i });
  }
}
export function getIntervalMultiplierByBying(loc: AutobuyerLocation) {
  const {kind, ord} = loc;
  if (kind === AutobuyerKindObj.Matter)
    return Decimal.dTwo.mul(player.mole.pow_base(1.05)).recip();
  return d0_5;
}
export function getDeflationPowerAutobuyerIntervalDivideExponentByDeflation(){
  return new Decimal(getOverflowChallengeCompletion()).add(1);
}
export function getDeflationPowerAutobuyerIntervalDivideByDeflation(){
  return player.deflation
        .add(1)
        .pow(getDeflationPowerAutobuyerIntervalDivideExponentByDeflation());
}
export function getAutobuyerInterval(loc: AutobuyerLocation) {
  const { kind, ord } = loc;
  let interval = autobuyerConstObj[kind][ord].initialInterval.mul(
    getIntervalMultiplierByBying(loc).pow(player.autobuyers[kind][ord].intervalAmount)
  );
  if (kind === AutobuyerKindObj.Matter){
    if(ord===0){
      if(player.upgrades.overflow[2].amount.gt(0)) interval = interval.div(upgradeConstObj.overflow[2].effectValueFunction());
      if(player.upgrades.overflow[4].amount.gt(0)) interval = interval.div(upgradeConstObj.overflow[4].effectValueFunction());
      if(player.upgrades.helium[3].amount.gt(0) && !player.fusion.isFusing) interval = interval.div(upgradeConstObj.helium[3].effectValueFunction());
    }
  }
  if (kind === AutobuyerKindObj.DeflationPower) {
    interval = interval.div(
      getDeflationPowerAutobuyerIntervalDivideByDeflation()
    );
  }
  return interval;
}

export function autobuyerTick(loc: AutobuyerLocation, timeS: Decimal) {
  const { kind, ord } = loc;
  if (!player.autobuyers[kind][ord].toggle || player.autobuyers[kind][ord].amount.eq(0)) return;
  const interval = getAutobuyerInterval(loc);
  const totalTime = timeS.add(player.autobuyers[kind][ord].timer ?? Decimal.dZero);
  player.autobuyers[kind][ord].timer = totalTime.mod(interval, true);
  const activationAmount = totalTime.div(interval).floor();
  const amount = player.autobuyers[kind][ord].amount
  if (activationAmount.lte(Decimal.dZero)) return;
  if (kind === AutobuyerKindObj.Matter) {
    if (ord === 0) {
      if(player.currentOverflowChallenge==='oc5') addCurrency(
        CurrencyKindObj.deflationPower,
        activationAmount.mul(amount)
      );
      else addCurrency(
        CurrencyKindObj.matter,
        activationAmount.mul(amount)
      );
    } else {
      if (amount.eq(0)) return;
      buyAutobuyer(
        { kind: kind, ord: ord - 1 },
        activationAmount.mul(amount).min(
          getAutobuyerCostScaling({ kind: kind, ord: ord - 1 })
            .getAvailablePurchases(player.autobuyers[kind][ord - 1].amount, player.matter)
            .max(0)
            .floor()
        )
      );
    }
  } else if (kind === AutobuyerKindObj.DeflationPower) {
    if (ord === 0) {
      if(player.currentOverflowChallenge==='oc5') addCurrency(
        CurrencyKindObj.matter,
        activationAmount.mul(amount)
      );
      else addCurrency(
        CurrencyKindObj.deflationPower,
        activationAmount.mul(player.autobuyers[kind][ord].amount)
      );
    } else {
      if (amount.eq(0)) return;
      buyAutobuyer(
        { kind: kind, ord: ord - 1 },
        activationAmount.mul(amount).min(
          getAutobuyerCostScaling({ kind: kind, ord: ord - 1 })
            .getAvailablePurchases(player.autobuyers[kind][ord - 1].amount, player.deflator)
            .max(0)
            .floor()
        )
      );
    }
  }
}
export function overflowAutobuyerTick(dt: number) {
  if(player.overflowAutobuyer.bought<1) return;
  if(player.overflowAutobuyer.option[0].toggle){
    player.overflowAutobuyer.option[0].timer += dt;
    if(player.overflowAutobuyer.option[0].timer>=player.overflowAutobuyer.option[0].interval){
      player.overflowAutobuyer.option[0].timer = player.overflowAutobuyer.option[0].timer % player.overflowAutobuyer.option[0].interval
      const l = player.autobuyers.matter.length;
      for(let i=0;i<l;i++) {
        buyAutobuyer({kind: AutobuyerKindObj.Matter, ord: i},Decimal.dOne);
      }
    }
  }
  if(player.overflowAutobuyer.bought<2) return;
  if(player.overflowAutobuyer.option[1].toggle){
    deflationReset(false, getPossibleDeflateAmount());
  }
  if(player.overflowAutobuyer.bought<3) return;
  if(player.overflowAutobuyer.option[2].toggle){
    const ml = autobuyerConstObj.matter.length;
    for (let i = 0; i < ml; i++) {
      if(!player.overflowAutobuyer.option[2].preventAutobuyWhenZero || player.autobuyers[AutobuyerKindObj.Matter][i].amount.sign===1)
        buyMaxInterval({ kind: AutobuyerKindObj.Matter, ord: i });
    }
    const dl = autobuyerConstObj.deflationPower.length;
    for (let i = 0; i < dl; i++) {
      if(!player.overflowAutobuyer.option[2].preventAutobuyWhenZero || player.autobuyers[AutobuyerKindObj.DeflationPower][i].amount.sign===1)
        buyMaxInterval({ kind: AutobuyerKindObj.DeflationPower, ord: i });
    }
  }
  if(player.overflowAutobuyer.bought<4) return;
  if(player.overflowAutobuyer.option[3].toggle){
    const dl = autobuyerConstObj.deflationPower.length;
    for(let i=0; i<dl; i++){
      buyPossibleAutobuyer({ kind: AutobuyerKindObj.DeflationPower, ord: i},
        Decimal.dOne
      );
    }
  }
  if(player.overflowAutobuyer.bought<5) return;
  if(player.overflowAutobuyer.option[4].toggle){
    overflowReset();
  }
  if(player.overflowAutobuyer.option[5].toggle){
    moleReset();
  }
}