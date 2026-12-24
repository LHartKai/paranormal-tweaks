import test from "node:test";
import assert from "node:assert/strict";
import {
  createPoiDescriptionNote, createPoiDescriptionPage, glimpseFlagsWithPoiImage, pointOfInterestUuid,
  registerGlimpsePoiDescription,
} from "../scripts/tweaks/glimpse-poi-description.mjs";

const SYSTEM = "ordem-paranormal-2e";
function makeNote(entryId = null, markerUuid = "Item.poi-1") {
  const doc = {
    uuid: "Scene.scene-1.Note.note-1", entryId, entry: null, pageId: null,
    label: "Depósito", x: 100, y: 200, texture: { src: "icons/svg/mystery-man.svg" },
    flags: { [SYSTEM]: { marcador: markerUuid } },
    getFlag: (scope, key) => doc.flags?.[scope]?.[key] ?? null,
  };
  return { id: "note-1", document: doc, destroyed: false, isPreview: false };
}
function makePoi(description = "<p>Uma sala fria e empoeirada.</p>") {
  return {
    uuid: "Item.poi-1", type: "ponto-interesse", name: "Depósito",
    img: "artwork/deposito.webp",
    system: { descricaoBasica: description, descricaoContextual: "<p>Segredo do mestre.</p>" },
    _source: { ownership: { default: 0 } }, isOwner: true,
  };
}

test("only unlinked OP2 Ponto de Interesse markers are adapted", () => {
  assert.equal(pointOfInterestUuid(makeNote()), "Item.poi-1");
  assert.equal(pointOfInterestUuid(makeNote("JournalEntry.journal-1")), "");
  assert.equal(pointOfInterestUuid({ document: { entry: { id: "journal-1" }, flags: {} } }), "");
  assert.equal(pointOfInterestUuid({ document: { flags: {} } }), "");
});

test("the virtual page exposes Descrição Básica as public text without changing the Item", () => {
  const oldGame = globalThis.game, oldConst = globalThis.CONST;
  globalThis.game = { user: { isGM: false } };
  globalThis.CONST = { DOCUMENT_OWNERSHIP_LEVELS: { OBSERVER: 2 } };
  try {
    const item = makePoi(), page = createPoiDescriptionPage(item);
    assert.equal(page.type, "text");
    assert.equal(page.text.content, item.system.descricaoBasica);
    assert.equal(page.isOwner, false);
    assert.equal(page.testUserPermission({}, "OBSERVER"), true);
    assert.equal(page._source.ownership.default, 2);
    assert.equal(item._source.ownership.default, 0);
    assert.equal(item.system.descricaoContextual, "<p>Segredo do mestre.</p>");
  } finally {
    if (oldGame === undefined) delete globalThis.game; else globalThis.game = oldGame;
    if (oldConst === undefined) delete globalThis.CONST; else globalThis.CONST = oldConst;
  }
});

test("the adapted Note gets a transient page and the saved documents remain untouched", () => {
  const note = makeNote(), item = makePoi();
  const adapted = createPoiDescriptionNote(note, item);
  assert.notEqual(adapted, note);
  assert.equal(adapted.document.page.type, "text");
  assert.equal(adapted.document.page.text.content, item.system.descricaoBasica);
  assert.equal(adapted.document.entry, null);
  assert.equal(adapted.document.entryId, null);
  assert.equal(note.document.page, undefined);
  assert.equal(note.document.entryId, null);
  assert.equal(adapted.document.flags["glimpse-map-notes"].image, "artwork/deposito.webp");
  assert.equal(note.document.flags["glimpse-map-notes"], undefined);
  assert.equal(createPoiDescriptionNote(note, item), adapted);
});

test("a configured Glimpse image keeps priority over the POI Item artwork", () => {
  const flags = {
    "glimpse-map-notes": {
      image: "artwork/manual.webp",
      nightImage: "artwork/night.webp",
    },
  };
  assert.equal(
    glimpseFlagsWithPoiImage(flags, "artwork/deposito.webp")["glimpse-map-notes"].image,
    "artwork/manual.webp",
  );
  assert.equal(
    glimpseFlagsWithPoiImage({ "glimpse-map-notes": { subtitle: "Laboratório" } }, "artwork/deposito.webp")["glimpse-map-notes"].image,
    "artwork/deposito.webp",
  );
  assert.equal(
    glimpseFlagsWithPoiImage({}, "")["glimpse-map-notes"],
    undefined,
  );
});

test("Glimpse hover and explicit show use the POI description and keep hover-out identity", async () => {
  const hooks = new Map();
  const old = { Hooks: globalThis.Hooks, game: globalThis.game, fromUuid: globalThis.fromUuid };
  globalThis.Hooks = { on(n, cb) { const a = hooks.get(n) ?? []; a.push(cb); hooks.set(n, a); } };
  globalThis.game = {
    system: { id: SYSTEM }, user: { isGM: false },
    modules: { get: id => id === "glimpse-map-notes" ? { active: true } : undefined },
    settings: { get: () => undefined },
  };
  const item = makePoi();
  let resolved = "";
  globalThis.fromUuid = async uuid => { resolved = uuid; return item; };
  const card = {
    lastShown: null, lastHoveredOut: null,
    get note() { return this.lastShown; },
    hoverIn(note) { this.showNote(note); },
    hoverOut(note) { this.lastHoveredOut = note; },
    showNote(note) { this.lastShown = note; return Promise.resolve(true); },
  };
  const api = { card, show: note => card.showNote(note), hide() {}, refresh(options) { this.refreshOptions = options; } };

  try {
    registerGlimpsePoiDescription();
    for (const cb of hooks.get("glimpseReady") ?? []) cb(api);
    const note = makeNote();
    card.hoverIn(note);
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(resolved, "Item.poi-1");
    assert.equal(card.lastShown.document.page.text.content, item.system.descricaoBasica);
    card.hoverOut(note);
    assert.equal(card.lastHoveredOut.document.page.text.content, item.system.descricaoBasica);
    await api.show(note);
    assert.equal(card.lastShown.document.page.text.content, item.system.descricaoBasica);
    for (const cb of hooks.get("updateItem") ?? []) cb(item);
    assert.deepEqual(api.refreshOptions, { clearCache: true });
  } finally {
    for (const [key, value] of Object.entries(old)) {
      if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
    }
  }
});

test("a linked Journal Entry, another Item type and a disabled setting use native Glimpse behavior", async () => {
  const hooks = new Map();
  const old = { Hooks: globalThis.Hooks, game: globalThis.game, fromUuid: globalThis.fromUuid };
  let enabled = true;
  globalThis.Hooks = { on(n, cb) { const a = hooks.get(n) ?? []; a.push(cb); hooks.set(n, a); } };
  globalThis.game = {
    system: { id: SYSTEM }, user: { isGM: false },
    modules: { get: id => id === "glimpse-map-notes" ? { active: true } : undefined },
    settings: { get: () => enabled },
  };
  globalThis.fromUuid = async () => ({ type: "desafio-acesso" });
  const card = {
    lastShown: null, hoverIn(note) { this.showNote(note); }, hoverOut() {},
    showNote(note) { this.lastShown = note; return Promise.resolve(true); },
    get note() { return this.lastShown; },
  };
  const api = { card, show: note => card.showNote(note), hide() {} };
  try {
    registerGlimpsePoiDescription();
    for (const cb of hooks.get("glimpseReady") ?? []) cb(api);
    const linked = makeNote("JournalEntry.journal-1");
    card.hoverIn(linked);
    assert.equal(card.lastShown, linked);
    const challenge = makeNote(null, "Item.challenge-1");
    card.hoverIn(challenge);
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(card.lastShown, challenge);
    enabled = false;
    const disabled = makeNote();
    card.hoverIn(disabled);
    assert.equal(card.lastShown, disabled);
  } finally {
    for (const [key, value] of Object.entries(old)) {
      if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
    }
  }
});
