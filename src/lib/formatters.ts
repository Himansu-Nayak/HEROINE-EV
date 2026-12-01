export function formatInr(amount: number): string {
  return '₹' + Math.round(amount).toLocaleString('en-IN');
}

/**
 * Matches the Stitch Homepage interactive savings calculator formula:
 * Petrol 125cc: ~₹3.23/km (fuel + maintenance), HEROINE Pulse S: ₹0.22/km
 */
export function calculateCommuteSavings(dailyKm: number, petrolPerLitre = 103, electricityTariff = 7) {
  const annualKm = dailyKm * 365;
  const petrolCostPerKm = (petrolPerLitre / 38) + 0.52; // ~3.23 INR/km at 103 INR/L
  const evCostPerKm = (3.94 / 165) * electricityTariff + 0.05; // ~0.22 INR/km at 7 INR/kWh

  const annualPetrol = Math.round(annualKm * petrolCostPerKm);
  const annualEv = Math.round(annualKm * evCostPerKm);
  const annualSavings = Math.max(0, annualPetrol - annualEv);
  const threeYearSavings = annualSavings * 3;
  const fiveYearSavings = annualSavings * 5;
  const co2SavedKg = Math.round(annualKm * 0.058); // ~58g CO2/km tailpipe offset estimate

  return {
    annualKm,
    annualPetrol,
    annualEv,
    annualSavings,
    threeYearSavings,
    fiveYearSavings,
    co2SavedKg,
  };
}

export function calculateEmi(principal: number, downPayment: number, annualRatePct: number, tenureMonths: number) {
  const loanAmount = Math.max(0, principal - downPayment);
  if (loanAmount === 0 || tenureMonths <= 0) {
    return { loanAmount: 0, monthlyEmi: 0, totalInterest: 0, totalPayable: downPayment };
  }
  const monthlyRate = annualRatePct / 12 / 100;
  if (monthlyRate === 0) {
    const monthlyEmi = Math.round(loanAmount / tenureMonths);
    return { loanAmount, monthlyEmi, totalInterest: 0, totalPayable: downPayment + loanAmount };
  }
  const factor = Math.pow(1 + monthlyRate, tenureMonths);
  const emi = Math.round((loanAmount * monthlyRate * factor) / (factor - 1));
  const totalPayable = emi * tenureMonths + downPayment;
  const totalInterest = emi * tenureMonths - loanAmount;
  return { loanAmount, monthlyEmi: emi, totalInterest, totalPayable };
}
