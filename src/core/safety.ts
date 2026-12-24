import type { ApplianceCategory, FuelType, SafetyResult } from './types';
import { getComponent, type Hazard } from '../data/partCosts';

/**
 * Trust & safety hard-stops. Providing diagnostic advice on gas, high-voltage,
 * and refrigerant systems carries real physical risk, so the utility actively
 * suppresses DIY parts links and tutorials for hazardous work and routes the
 * user to a licensed professional.
 */

const HAZARD_MESSAGES: Record<Hazard, string> = {
  gas: 'Gas components carry fire, explosion, and carbon-monoxide risk. This work must be performed by a licensed professional — never attempt it yourself.',
  high_voltage:
    'This part sits behind high-voltage capacitors that hold a lethal charge even when unplugged. Professional service only; no DIY.',
  refrigerant:
    'Handling refrigerant requires EPA Section 608 certification by law. A certified HVAC/appliance technician must perform this repair.',
  water: 'This repair involves water lines — shut off the supply first and watch for leaks that can cause hidden water damage.',
};

/** Steps for a water heater whose tank itself is leaking, most urgent first. */
export function tankLeakSafety(fuel: FuelType): SafetyResult {
  return {
    professionalRequired: true,
    diySuppressed: true,
    hazards: fuel === 'gas' ? ['gas', 'water'] : ['water'],
    messages: [
      fuel === 'gas'
        ? 'Turn the gas control on the heater to Off. If you smell gas, leave the house and call your gas utility from outside.'
        : 'Switch off the water heater’s breaker. Do not walk through standing water to reach it.',
      'Close the cold-water valve on the pipe above the tank to stop it refilling.',
      'Check where the water comes from. A leaking pipe fitting, drain valve or relief valve can often be repaired; water from the tank’s own wall cannot.',
      'Have a licensed plumber or heating technician replace the heater soon. A small tank leak can become a large one without warning.',
    ],
  };
}

export function evaluateSafety(
  category: ApplianceCategory,
  faultComponent: string | undefined | null,
): SafetyResult {
  const component = getComponent(faultComponent);
  const hazards = new Set<Hazard>(component?.hazards ?? []);

  // Categorical rule: any internal microwave repair is high-voltage by nature,
  // regardless of which component was named.
  if (category === 'microwave_otr') {
    hazards.add('high_voltage');
  }

  const messages: string[] = [];
  let professionalRequired = false;
  let diySuppressed = false;

  const dangerous: Hazard[] = ['gas', 'high_voltage', 'refrigerant'];
  for (const hazard of hazards) {
    messages.push(HAZARD_MESSAGES[hazard]);
    if (dangerous.includes(hazard)) {
      professionalRequired = true;
      diySuppressed = true;
    }
  }

  // A known component that simply isn't homeowner-serviceable (e.g. a washer
  // transmission) is not a *safety* hazard, but it still has no DIY path.
  if (component && !component.diyFriendly) {
    diySuppressed = true;
    professionalRequired = true;
  }

  return {
    professionalRequired,
    diySuppressed,
    hazards: Array.from(hazards),
    messages,
  };
}
