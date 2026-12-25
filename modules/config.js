/** Choices for the select inputs of sheets and dialogs. */
export const OFFICES = {
  bellicus: "CUSTOS.ui.warrior",
  auguralis: "CUSTOS.ui.augur",
  exploratorius: "CUSTOS.ui.explorer",
  sapiens: "CUSTOS.ui.savant",
  legatorius: "CUSTOS.ui.diplomat",
  interfectorius: "CUSTOS.ui.assassin"
};

export const AGES = {
  iuvenis: "CUSTOS.ui.young",
  adultus: "CUSTOS.ui.adult",
  maturus: "CUSTOS.ui.mature"
};

export const RANKS = {
  gregarius: "Gregarius",
  duplicarius: "Duplicarius",
  beneficiarius: "Beneficiarius",
  veteranus: "Veteranus",
  decanus: "Decanus",
  electus: "Electus",
  protector: "Protector"
};

export const VIRTUTES = {
  none: "CUSTOS.ui.none",
  coordinatio: "CUSTOS.virtus.coordinatio",
  auctoritas: "CUSTOS.virtus.auctoritas",
  ratio: "CUSTOS.virtus.ratio",
  vigor: "CUSTOS.virtus.vigor",
  ingenium: "CUSTOS.virtus.ingenium",
  sensibilitas: "CUSTOS.virtus.sensibilitas"
};

export const RANGES = {
  cac: "CUSTOS.ui.cac",
  short: "CUSTOS.ui.short",
  medium: "CUSTOS.ui.medium",
  long: "CUSTOS.ui.long"
};

export const PERITIAE = {
  bello: "De Bello",
  corpore: "De Corpore",
  magia: "De Magia",
  natura: "De Natura",
  scientia: "De Scientia",
  societate: "De Societate"
};

export const CHARACTERISTICS = {
  none: "CUSTOS.ui.none",
  slow: "CUSTOS.ui.slow",
  throwing: "CUSTOS.ui.throwing",
  twohand: "CUSTOS.ui.twohand",
  versatile: "CUSTOS.ui.versatile"
};

export const DIFFICULTIES = {
  3: "CUSTOS.ui.easy",
  6: "CUSTOS.ui.normal",
  9: "CUSTOS.ui.challenging",
  12: "CUSTOS.ui.hard",
  15: "CUSTOS.ui.veryhard",
  18: "CUSTOS.ui.extreme"
};

/** The main peritia of each office. The interfectorius is not part of the core rules and has none. */
export const OFFICE_PERITIAE = {
  bellicus: "bello",
  auguralis: "magia",
  exploratorius: "natura",
  sapiens: "scientia",
  legatorius: "societate"
};

/** Peritia modifiers of the home provinces: De Bello, De Corpore, De Magia, De Natura, De Scientia, De Societate. */
export const PROVINCES = Object.fromEntries([
  ["Roma Urbe", 1, 2, 3, 0, 6, 6],
  ["Italia", 1, 3, 3, 3, 4, 4],
  ["Illyricum", 5, 4, 1, 3, 2, 3],
  ["Macedonia", 2, 3, 4, 3, 3, 3],
  ["Achaia", 1, 3, 3, 1, 5, 5],
  ["Gallia", 3, 3, 2, 3, 4, 3],
  ["Hiberia", 3, 3, 2, 3, 3, 4],
  ["Britannia", 3, 3, 5, 4, 2, 1],
  ["Germania", 6, 3, 3, 4, 1, 1],
  ["Raetia", 5, 3, 3, 5, 1, 1],
  ["Thracia", 4, 4, 3, 4, 1, 2],
  ["Dacia", 5, 4, 3, 3, 2, 1],
  ["Asia", 1, 3, 3, 2, 5, 4],
  ["Armenia", 3, 4, 1, 5, 3, 2],
  ["Mesopotamia", 3, 3, 5, 2, 3, 2],
  ["Aegyptus", 2, 2, 5, 1, 5, 3],
  ["Syria", 3, 2, 3, 1, 4, 5],
  ["Arabia", 2, 2, 4, 2, 3, 5],
  ["Numidia", 4, 3, 1, 5, 2, 3],
  ["Mauretania", 3, 3, 3, 6, 1, 2]
].map(([name, ...modifiers]) => [name, Object.fromEntries(Object.keys(PERITIAE).map((k, i) => [k, modifiers[i]]))]));

/** Fixed values which can be used instead of rolling 2d6 six times. */
export const STANDARD_VALUES = [11, 9, 7, 7, 5, 3];

/** Cycles used by the equip buttons in the inventory. */
export const EQUIP_CYCLES = {
  weapon: ["dropped", "inbag", "onehand", "twohand"],
  armor: ["dropped", "inbag", "worn"],
  object: ["dropped", "inbag"]
};
