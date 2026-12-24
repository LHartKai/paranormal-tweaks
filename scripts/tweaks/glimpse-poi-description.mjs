/**
 * Glimpse adapter for Ordem Paranormal 2 Point of Interest map markers.
 * Supplies the player-facing Descrição Básica as a transient text page. No
 * Note, Item or Journal Entry is created or modified.
 */
import { FEATURE_CHANGED_HOOK, isFeatureEnabled } from "./module-settings.mjs";

const SYSTEM_ID = "ordem-paranormal-2e";
const GLIMPSE_ID = "glimpse-map-notes";
const FEATURE_ID = "glimpsePoiDescription";
const MARKER_FLAG = "marcador";
const resolvedItems = new Map();
const pendingItems = new Map();
const adaptedNotes = new WeakMap();
const adaptedNoteOrigins = new WeakMap();
const adaptedNoteSet = new WeakSet();
const pendingByNote = new WeakMap();
const activeByNote = new WeakMap();
const pendingHoverNotes = new Set();
const installedCards = new WeakSet();
let cancelPendingHover = () => {};
let glimpseApi = null;

/** UUID of the POI linked to an unlinked OP2 map marker. */
export function pointOfInterestUuid(note) {
  const doc = note?.document ?? note;
  if (!doc || doc.entry || doc.entryId || doc.pageId) return "";
  const uuid = doc.getFlag?.(SYSTEM_ID, MARKER_FLAG)
    ?? doc.flags?.[SYSTEM_ID]?.[MARKER_FLAG]
    ?? doc._source?.flags?.[SYSTEM_ID]?.[MARKER_FLAG];
  return typeof uuid === "string" ? uuid.trim() : "";
}

/**
 * Glimpse's text reader expects a JournalEntryPage. This read-only Proxy
 * presents the Item's public HTML field as a text page while preserving the
 * Item as TextEditor.enrichHTML's relative document.
 */
export function createPoiDescriptionPage(item) {
  const observer = globalThis.CONST?.DOCUMENT_OWNERSHIP_LEVELS?.OBSERVER ?? 2;
  return new Proxy(item, {
    get(target, property) {
      if (property === "type") return "text";
      if (property === "text") return { content: target.system?.descricaoBasica ?? "" };
      if (property === "isOwner") return globalThis.game?.user?.isGM === true;
      if (property === "testUserPermission") return (_user, level) => level === "OBSERVER";
      if (property === "_source") {
        const source = Reflect.get(target, property, target) ?? {};
        return { ...source, ownership: { ...(source.ownership ?? {}), default: observer } };
      }
      return Reflect.get(target, property, target);
    },
  });
}

/** Keep an explicit Glimpse image; otherwise use the POI Item's artwork. */
export function glimpseFlagsWithPoiImage(flags, itemImage) {
  const existing = flags?.[GLIMPSE_ID] ?? {};
  if (typeof existing.image === "string" && existing.image.trim()) return flags;
  if (typeof itemImage !== "string" || !itemImage.trim()) return flags;
  return {
    ...(flags ?? {}),
    [GLIMPSE_ID]: { ...existing, image: itemImage },
  };
}

/** Transient Note facade; the original documents are never mutated. */
export function createPoiDescriptionNote(note, item) {
  if (!note?.document || item?.type !== "ponto-interesse") return note;
  if (adaptedNoteSet.has(note)) return note;
  const existing = adaptedNotes.get(note);
  if (existing?.itemUuid === item.uuid && existing.item === item) return existing.note;

  const doc = note.document;
  const page = createPoiDescriptionPage(item);
  const docView = new Proxy(doc, {
    get(target, property) {
      if (property === "page") return page;
      if (property === "flags") {
        return glimpseFlagsWithPoiImage(
          Reflect.get(target, property, target),
          target.img ?? target._source?.img,
        );
      }
      return Reflect.get(target, property, target);
    },
  });
  const noteView = new Proxy(note, {
    get(target, property) {
      if (property === "document") return docView;
      return Reflect.get(target, property, target);
    },
  });
  adaptedNotes.set(note, { item, itemUuid: item.uuid, note: noteView });
  adaptedNoteOrigins.set(noteView, { note, noteUuid: doc.uuid, itemUuid: item.uuid });
  adaptedNoteSet.add(noteView);
  return noteView;
}

async function resolvePointOfInterest(uuid) {
  if (resolvedItems.has(uuid)) return resolvedItems.get(uuid);
  if (pendingItems.has(uuid)) return pendingItems.get(uuid);
  if (typeof globalThis.fromUuid !== "function") return null;

  const request = Promise.resolve()
    .then(() => globalThis.fromUuid(uuid))
    .then(item => {
      if (item?.type !== "ponto-interesse") return null;
      resolvedItems.set(uuid, item);
      return item;
    })
    .catch(error => {
      console.warn("[Paranormal Tweaks] Could not resolve a Glimpse POI marker.", error);
      return null;
    })
    .finally(() => pendingItems.delete(uuid));
  pendingItems.set(uuid, request);
  return request;
}

function hideAdaptedCard() {
  const note = glimpseApi?.card?.note;
  if (note && (adaptedNoteOrigins.has(note) || pointOfInterestUuid(note))) {
    glimpseApi.hide?.({ immediate: true });
  }
  for (const pending of pendingHoverNotes) {
    pendingByNote.delete(pending);
    cancelPendingHover(pending);
  }
  pendingHoverNotes.clear();
}

function installGlimpseAdapter(api) {
  const card = api?.card;
  if (!card || typeof card.hoverIn !== "function" || typeof card.hoverOut !== "function") {
    console.warn("[Paranormal Tweaks] Glimpse NoteCard hover API unavailable; POI adapter skipped.");
    return;
  }
  if (installedCards.has(card)) return;
  installedCards.add(card);
  glimpseApi = api;

  const hoverIn = card.hoverIn.bind(card);
  const hoverOut = card.hoverOut.bind(card);
  cancelPendingHover = hoverOut;

  // Keep Glimpse's normal hover timing, positioning and hide behavior.
  card.hoverIn = note => {
    if (!isFeatureEnabled(FEATURE_ID)) return hoverIn(note);
    const uuid = pointOfInterestUuid(note);
    if (!uuid) return hoverIn(note);

    const cached = resolvedItems.get(uuid);
    if (cached) {
      const adapted = createPoiDescriptionNote(note, cached);
      activeByNote.set(note, adapted);
      return hoverIn(adapted);
    }

    const token = {};
    pendingByNote.set(note, token);
    pendingHoverNotes.add(note);
    return resolvePointOfInterest(uuid).then(item => {
      if (pendingByNote.get(note) !== token) return;
      pendingByNote.delete(note);
      pendingHoverNotes.delete(note);
      if (note.destroyed) return;
      if (!isFeatureEnabled(FEATURE_ID) || !item) return hoverIn(note);
      const adapted = createPoiDescriptionNote(note, item);
      activeByNote.set(note, adapted);
      return hoverIn(adapted);
    });
  };

  card.hoverOut = note => {
    pendingByNote.delete(note);
    pendingHoverNotes.delete(note);
    const adapted = isFeatureEnabled(FEATURE_ID) ? activeByNote.get(note) : null;
    activeByNote.delete(note);
    return hoverOut(adapted ?? note);
  };

  // Also adapt explicit calls through Glimpse's documented api.show(note).
  if (typeof api.show === "function") {
    const show = api.show.bind(api);
    api.show = async note => {
      if (!isFeatureEnabled(FEATURE_ID)) return show(note);
      const uuid = pointOfInterestUuid(note);
      if (!uuid) return show(note);
      const item = await resolvePointOfInterest(uuid);
      if (!isFeatureEnabled(FEATURE_ID)) return show(note);
      return show(item ? createPoiDescriptionNote(note, item) : note);
    };
  }
}

/** Register the optional integration; Glimpse is not a hard dependency. */
export function registerGlimpsePoiDescription() {
  if (globalThis.game?.system?.id !== SYSTEM_ID) return;
  if (globalThis.game?.modules?.get?.(GLIMPSE_ID)?.active !== true) return;

  Hooks.on("glimpseReady", api => {
    if (globalThis.game?.modules?.get(GLIMPSE_ID)?.active) installGlimpseAdapter(api);
  });
  Hooks.on(FEATURE_CHANGED_HOOK, (feature, enabled) => {
    if (feature === FEATURE_ID && enabled === false) hideAdaptedCard();
  });
  Hooks.on("updateItem", item => {
    if (item?.type !== "ponto-interesse") return;
    resolvedItems.set(item.uuid, item);
    const active = glimpseApi?.card?.note;
    const origin = active && adaptedNoteOrigins.get(active);
    if (origin?.itemUuid === item.uuid) glimpseApi.refresh?.({ clearCache: true });
  });
  Hooks.on("deleteItem", item => {
    if (item?.type !== "ponto-interesse") return;
    resolvedItems.delete(item.uuid);
    const active = glimpseApi?.card?.note;
    const origin = active && adaptedNoteOrigins.get(active);
    if (origin?.itemUuid === item.uuid) glimpseApi.hide?.({ immediate: true });
  });
  Hooks.on("updateNote", document => {
    const active = glimpseApi?.card?.note;
    const origin = active && adaptedNoteOrigins.get(active);
    if (!origin || origin.noteUuid !== document.uuid) return;
    const uuid = pointOfInterestUuid(document);
    if (document.entryId || !uuid || uuid !== origin.itemUuid) glimpseApi.hide?.({ immediate: true });
  });
}
