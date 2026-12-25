/**
 * System data models. These replace the legacy template.json, which is deprecated since Foundry V14.
 * Field names, defaults and stored values are identical to template.json, so existing worlds keep working.
 */
const { ArrayField, BooleanField, HTMLField, NumberField, SchemaField, StringField } = foundry.data.fields;

const VIRTUTES = ["coordinatio", "auctoritas", "ratio", "vigor", "ingenium", "sensibilitas"];
const PERITIAE = ["bello", "corpore", "magia", "natura", "scientia", "societate"];
const CURRICULUM = {
  bello: "De Bello",
  corpore: "De Corpore",
  magia: "De Magia",
  natura: "De Natura",
  scientia: "De Scientia",
  societate: "De Societate",
  arcanorum: "Mos Arcanorum",
  deorum: "Pax Deorum"
};

const num = (initial = 0) => new NumberField({ required: true, nullable: false, initial });
const str = (initial = "") => new StringField({ required: true, blank: true, initial });
const bool = (initial = false) => new BooleanField({ required: true, initial });
const html = () => new HTMLField({ required: true, blank: true, initial: "" });

/** Build a SchemaField from a list of keys, creating one field per key. */
const schemaOf = (keys, makeField) => new SchemaField(Object.fromEntries(keys.map((k) => [k, makeField(k)])));

const specialties = () => new ArrayField(new SchemaField({ name: str(), modifier: num() }));

/* -------------------------------------------- */
/*  Actors                                      */
/* -------------------------------------------- */

class CustosActorData extends foundry.abstract.TypeDataModel {
  /**
   * Worlds created before V14 store specialties either as an array or as an object with numeric keys.
   * @override
   */
  static migrateData(source, ...args) {
    for (const peritia of Object.values(source.peritiae ?? {})) {
      if (foundry.utils.getType(peritia?.specialties) === "Object") {
        peritia.specialties = Object.values(peritia.specialties);
      }
    }
    return super.migrateData(source, ...args);
  }
}

export class CustosData extends CustosActorData {
  /** @override */
  static defineSchema() {
    const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    const resource = () => schemaOf(["min", "max", "value", "remaining"], () => num());
    return {
      virtutes: schemaOf(VIRTUTES, (k) => new SchemaField({ value: num(), label: str(capitalize(k)) })),
      peritiae: schemaOf(PERITIAE, (k) => new SchemaField({
        value: num(), specialties: specialties(), label: str(CURRICULUM[k])
      })),
      age: num(),
      sex: str(),
      total_encumbrance: num(),
      converted_encumbrance: num(),
      province: str(),
      languages: str(),
      office: str("bellicus"),
      rank: str("gregarius"),
      resistance_rank_bonus: num(),
      life_office_bonus: num(),
      pietas_office_bonus: num(),
      life_xp_bonus: num(),
      pietas_xp_bonus: num(),
      resources: new SchemaField({ life: resource(), pietas: resource() }),
      status: schemaOf(["treated", "fatigued", "cursed", "blinded", "weakened", "sick", "poisoned", "unconcious",
        "dying", "surprised"], () => bool()),
      creatio: new SchemaField({
        locked: bool(),
        provintia: new SchemaField({
          name: str(),
          languages: str(),
          ...Object.fromEntries(PERITIAE.map((k) => [k, num()]))
        }),
        age: new SchemaField({
          value: str("iuvenis"),
          ...Object.fromEntries(VIRTUTES.map((k) => [k, new SchemaField({ bonus: num(), value: num() })]))
        }),
        values: schemaOf(["val1", "val2", "val3", "val4", "val5", "val6"], () => num()),
        virtutes: schemaOf(VIRTUTES, () => num()),
        peritiae: schemaOf(PERITIAE, () => num()),
        half_values: schemaOf(["vigor_corpore", "vigor_bello", "coordinatio_corpore", "coordinatio_natura",
          "sensibilitas_natura", "sensibilitas_magia", "ingenium_magia", "ingenium_scientia", "ratio_scientia",
          "ratio_societate", "auctoritas_societate", "auctoritas_bello"], () => num())
      }),
      curriculum: new SchemaField({
        experience: num(),
        ...Object.fromEntries(Object.entries(CURRICULUM).map(([k, label]) => [k, new SchemaField({
          multiplier: num(), remaining: num(), extra: num(), total: num(), spent: num(), label: str(label)
        })]))
      }),
      notes: html()
    };
  }

  /**
   * Values which the V13 sheet wrote to the database on every render are now derived here.
   * @override
   */
  prepareDerivedData() {
    super.prepareDerivedData();
    this.#prepareResources();
    this.#prepareCurriculum();
    // A locked creatio keeps the values which were stored when it was locked.
    if (!this.creatio.locked) this.#prepareCreatio();
  }

  #prepareResources() {
    const fixed = game.settings.get("custos", "useFixedValues");
    const [lifeBonus, pietasBonus] = {
      bellicus: fixed ? [3, -1] : [2, 0],
      auguralis: fixed ? [-1, 3] : [0, 2],
      exploratorius: [2, 0],
      sapiens: [0, 2],
      legatorius: [1, 1],
      interfectorius: [1, 1]
    }[this.office] ?? [0, 0];
    this.life_office_bonus = lifeBonus;
    this.pietas_office_bonus = pietasBonus;

    const { life, pietas } = this.resources;
    const v = this.virtutes;
    life.max = v.vigor.value + v.coordinatio.value + lifeBonus + this.life_xp_bonus;
    pietas.max = v.ratio.value + v.sensibilitas.value + pietasBonus + this.pietas_xp_bonus;
    life.remaining = life.max - life.value;
    pietas.remaining = pietas.max - pietas.value;

    const carried = ["weapon", "armor", "shield", "object"];
    this.total_encumbrance = this.parent.items.reduce((total, item) => {
      if (!carried.includes(item.type) || (item.system.equipped === "dropped")) return total;
      return total + item.system.weight;
    }, 0);
    this.converted_encumbrance = life.max - this.total_encumbrance;
    this.status.fatigued = (life.value + this.total_encumbrance) >= life.max;
  }

  #prepareCurriculum() {
    const c = this.curriculum;
    for (const key of Object.keys(CURRICULUM)) {
      const entry = c[key];
      entry.total = (c.experience + entry.extra) * entry.multiplier;
      entry.remaining = entry.total - entry.spent;
    }
    const ranks = [[750, "protector"], [600, "electus"], [460, "decanus"], [330, "veteranus"], [210, "beneficiarius"],
      [100, "duplicarius"]];
    this.rank = ranks.find(([min]) => c.arcanorum.spent >= min)?.[1] ?? "gregarius";
  }

  #prepareCreatio() {
    const { provintia, age, virtutes, peritiae, half_values: half } = this.creatio;

    const item = this.parent.items.find((i) => i.type === "provintia");
    if (item) {
      provintia.name = item.name;
      provintia.languages = item.system.languages;
      for (const k of PERITIAE) provintia[k] = item.system[k];
    }

    const bonus = {
      iuvenis: { vigor: 3, coordinatio: 3, ingenium: 3, auctoritas: 3, ratio: 3, sensibilitas: 3 },
      adultus: { vigor: 2, coordinatio: 2, ingenium: 3, auctoritas: 4, ratio: 4, sensibilitas: 3 },
      maturus: { vigor: 1, coordinatio: 1, ingenium: 3, auctoritas: 5, ratio: 5, sensibilitas: 3 }
    }[age.value] ?? {};
    for (const k of VIRTUTES) {
      age[k].bonus = bonus[k] ?? 0;
      age[k].value = age[k].bonus + virtutes[k];
    }

    peritiae.bello = half.vigor_bello + half.auctoritas_bello + provintia.bello;
    peritiae.corpore = half.coordinatio_corpore + half.vigor_corpore + provintia.corpore;
    peritiae.magia = half.sensibilitas_magia + half.ingenium_magia + provintia.magia;
    peritiae.natura = half.coordinatio_natura + half.sensibilitas_natura + provintia.natura;
    peritiae.scientia = half.ingenium_scientia + half.ratio_scientia + provintia.scientia;
    peritiae.societate = half.ratio_societate + half.auctoritas_societate + provintia.societate;
  }
}

export class NpcData extends CustosActorData {
  /** @override */
  static defineSchema() {
    return {
      hasFate: bool(),
      diceValue: num(4),
      size: num(1),
      resources: new SchemaField({ life: new SchemaField({ min: num(), max: num(6), value: num() }) }),
      peritiae: schemaOf(["one", "two", "three"], () => new SchemaField({ specialties: specialties() })),
      description: html(),
      notes: html()
    };
  }
}

export class BeastData extends NpcData {
  /** @override */
  static defineSchema() {
    return {
      ...super.defineSchema(),
      danger: num(4),
      knowledge: schemaOf(["one", "two", "three"], () => html())
    };
  }
}

/* -------------------------------------------- */
/*  Items                                       */
/* -------------------------------------------- */

/** Create an Item data model from a function returning the type-specific fields. */
const itemModel = (fields) => class extends foundry.abstract.TypeDataModel {
  /** @override */
  static defineSchema() {
    return { ...fields(), description: html() };
  }
};

export const actorDataModels = { Custos: CustosData, npc: NpcData, beast: BeastData };

export const itemDataModels = {
  provintia: itemModel(() => ({ ...Object.fromEntries(PERITIAE.map((k) => [k, num()])), languages: str() })),
  weapon: itemModel(() => ({
    difficulty: num(),
    damage: num(),
    weight: num(),
    characteristic1: str("none"),
    characteristic2: str("none"),
    speciality: str(),
    range: str("cac"),
    equipped: str("dropped"),
    peritia: str("bello")
  })),
  armor: itemModel(() => ({ protection: num(), weight: num(), equipped: str("dropped") })),
  shield: itemModel(() => ({ parry: num(), weight: num(), equipped: str("dropped") })),
  object: itemModel(() => ({ weight: num(), quantity: num(), equipped: str("dropped") })),
  talent: itemModel(() => ({ office: str("bellicus") })),
  ritual: itemModel(() => ({
    discipline: str("clarividencia"), speciality: str(), difficulty: num(), cost: num(), duration: str()
  })),
  summoning: itemModel(() => ({
    office: str("bellicus"), virtus: str("none"), cost: num(), used: bool(), patron: str()
  })),
  special: itemModel(() => ({})),
  magic: itemModel(() => ({}))
};
