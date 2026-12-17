import { describe, expect, it } from "vitest";
import { recommend, similar } from "./explore";
import type { Community, Tag } from "./types";

const make = (id: string, name: string, tags: Tag[] = [], memberCount = 1): Community => ({ id, slug: id, name, description: "", rules: [], ownerId: "", memberIds: [], memberCount, demo: false, tags });

describe("explorar", () => {
  it("pone primero lo que comparte etiquetas", () => {
    const list = [make("a", "Uno", ["creator"]), make("b", "Dos", ["gamer"])];
    expect(recommend(list, new Set<Tag>(["gamer"]), 0.5)[0].id).toBe("b");
  });

  it("parecidas: por etiqueta o palabras, sin la propia ni las ajenas", () => {
    const base = make("a", "Música independiente", ["creator"]);
    const list = [base, make("b", "Productores de música"), make("c", "Cocina casera")];
    expect(similar(base, list).map((c) => c.id)).toEqual(["b"]);
  });
});
