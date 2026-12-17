/** La base guarda milésimas: 1 = 0,001 puntos. */
export const BOOST_COST = 50;

export const formatPoints = (thousandths: number) =>
  (thousandths / 1000).toLocaleString("es", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
