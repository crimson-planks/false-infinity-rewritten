import { CurrencyKindObj, setCurrency } from "./currency";
import Decimal from 'break_eternity.js'
import { getDefaultPlayer, player } from "./player";
import { getStartMatter, resetMatterAutobuyers } from "./prestige";
import { gameCache, gameCache_upgradeEffectValue } from "./cache";
import { getCurrentOverflowExtension } from "./extend_overflow";

export const fusionUnlockRequiredMatter = new Decimal(1e10);
function getFusionUnlockRequiredMatter(){ return fusionUnlockRequiredMatter;}
export function pourMatter(amount: Decimal){
  if (!gameCache.hasOverflowed.cachedValue) return;
  if (player.isOverflowing) return;
  const actualAmount = amount.min(player.matter).min(new Decimal(fusionUnlockRequiredMatter).sub(player.fusion.matterPoured));
  player.fusion.matterPoured = player.fusion.matterPoured.add(actualAmount);
  setCurrency(CurrencyKindObj.matter,player.matter.sub(actualAmount))
}
export function toggleFusion(){
  if(!gameCache.hasOverflowed.cachedValue) return;
  player.fusion.isFusing = !player.fusion.isFusing;
  //console.log(`toggle fusion ${player.fusion.isFusing}`);

  resetMatterAutobuyers();
  player.matter = getStartMatter();
  player.deflationPower = Decimal.dZero;
  player.deflation = Decimal.dZero;
  player.deflator = Decimal.dZero;
  player.previousSacrificeDeflationPower = Decimal.dZero;
  player.autobuyers.deflationPower = getDefaultPlayer().autobuyers.deflationPower;
}
export function get_matterDecay_dueTo_fusion(matter: Decimal){
  return matter.clampMin(1).pow(player.fusion.allocatedStar.add(1).max(1)).pow(1/300).recip();
}
export function allocateStar(amount: Decimal){
  const actualAmount = amount.clamp(player.fusion.allocatedStar.neg(),player.fusion.star.sub(player.fusion.allocatedStar));
  player.fusion.allocatedStar = player.fusion.allocatedStar.add(actualAmount);
}
export function getEnergyGainWhenFusing(){
  let final = Decimal.dTwo.pow(getCurrentOverflowExtension().add(1).mul(player.fusion.allocatedStar.add(1)).pow(0.5).add(1));
  if(player.upgrades.helium[2].amount.gt(0)) final = final.mul(gameCache_upgradeEffectValue.helium[2].cachedValue);
  return final;
}
export function getEnergyEffect(energy: Decimal){
  return energy.add(1).clampMin(1).log10().sqrt().add(1)
}
export function getHeliumPerSecond(){
  let final = player.matter.clampMin(1).div(2_147_483_648).pow(1/16).mul(player.fusion.allocatedStar.pow_base(1.5));
  if(player.upgrades.helium[0].amount.gt(0)){
    final = final.mul(gameCache_upgradeEffectValue.helium[0].cachedValue);
  }
  return final;
}