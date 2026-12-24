import type {
  ApplianceCategory,
  EnergyResult,
  FuelType,
  LocationInput,
} from './types';
import { resolveEnergyUse } from '../data/applianceEnergy';
import { resolveEnergyRates } from '../data/energyRates';

/**
 * Localized energy sub-model. The current unit's use follows the federal
 * standard in force when it was made. Replacing an old unit with a more efficient
 * one yields operating savings that compound over the ownership horizon; in
 * high-utility-cost states those savings can
 * flip the decision toward replacement.
 */

export function computeEnergy(
  category: ApplianceCategory,
  fuel: FuelType,
  location: LocationInput | undefined,
  energyStarReplacement: boolean,
  /** Decimal year the current unit was made. */
  manufactureYear: number,
): EnergyResult {
  const { current, replacement, basis } = resolveEnergyUse(
    category,
    fuel,
    manufactureYear,
    energyStarReplacement,
  );
  const rates = resolveEnergyRates(location);

  const annualOldCost = current.kwh * rates.electricRate + current.therms * rates.gasRate;
  const annualNewCost = replacement.kwh * rates.electricRate + replacement.therms * rates.gasRate;

  return {
    annualOldCost,
    annualNewCost,
    annualSavings: annualOldCost - annualNewCost,
    annualOldKwh: current.kwh,
    annualOldTherms: current.therms,
    oldUsageBasis: basis,
    electricityRate: rates.electricRate,
    gasRate: current.therms > 0 || replacement.therms > 0 ? rates.gasRate : 0,
    localized: rates.localized,
    state: rates.localized ? rates.state : null,
  };
}
