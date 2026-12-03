import { describe, expect, it } from "vitest"

import { buildPreparationPeople, slugifyName, toPagePerson, viewerPerson } from "./people"

describe("slugifyName", () => {
  it("drops diacritics and punctuation", () => {
    expect(slugifyName("Ondřej Kulhavý")).toBe("ondrej-kulhavy")
    expect(slugifyName("  Žofie  Nováková-Malá ")).toBe("zofie-novakova-mala")
    expect(slugifyName("!!!")).toBe("clovek")
  })
})

describe("buildPreparationPeople", () => {
  const people = buildPreparationPeople({
    teamMembers: [
      { id: "t2", name: "Jana Nová" },
      { id: "t1", name: "Ondřej Kulhavý" },
      { id: "t3", name: "Jana Nová" },
    ],
    crosses: [
      { id: "c1", name: "Adam Ryba" },
      { id: "t2", name: "Jana Nová" },
    ],
    facilitatorIds: ["t1"],
  })

  it("orders facilitators, team, then crosses, and never lists a team member as a cross", () => {
    expect([...people.values()].map((p) => [p.name, p.role])).toEqual([
      ["Ondřej Kulhavý", "facilitace"],
      ["Jana Nová", "tym"],
      ["Jana Nová", "tym"],
      ["Adam Ryba", "cross"],
    ])
  })

  it("gives unique, stable keys and first names", () => {
    expect(people.get("t1")).toMatchObject({ key: "ondrej-kulhavy", firstName: "Ondřej" })
    expect(people.get("t2")?.key).toBe("jana-nova")
    expect(people.get("t3")?.key).toBe("jana-nova-2")
    expect(people.get("c1")).toMatchObject({ key: "adam-ryba", role: "cross" })
  })

  it("treats someone outside the list as a guest and never passes full names into the page", () => {
    expect(viewerPerson(people, { id: "x", name: "Eva Malá" })).toMatchObject({ key: "host-eva-mala", role: "host" })
    const ondrej = people.get("t1")
    if (!ondrej) throw new Error("missing person")
    const pagePerson = toPagePerson(ondrej)
    expect(pagePerson).toEqual({ key: "ondrej-kulhavy", firstName: "Ondřej", role: "facilitace" })
    expect(pagePerson).not.toHaveProperty("name")
  })
})
