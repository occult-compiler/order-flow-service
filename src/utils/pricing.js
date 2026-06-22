// Freight pricing model (PKR, stored in paisa = 1/100 of a Rupee):
//   base fare:  Rs. 250
//   per km:     Rs. 35
//   per kg:     Rs. 25
//   minimum:    Rs. 500
// These rates reflect realistic intercity freight rates for merchants
// shipping inventory across Pakistan.

function quotePaise({ distanceKm, weightKg }) {
  const baseRs = 250;
  const perKmRs = 35;
  const perKgRs = 25;
  const minRs = 500;

  const rs = baseRs + perKmRs * distanceKm + perKgRs * weightKg;
  const finalRs = Math.max(minRs, rs);
  return Math.round(finalRs * 100);
}

module.exports = { quotePaise };
