const toIdPart = (value: string, maxLength: number) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]/g, "")
    .slice(0, maxLength);

/** "Kevin" + "Buelva" becomes "kevin.buelva"; "Dela Rosa" becomes "delarosa". */
export function memberIdBase(firstName: string, lastName: string) {
  const [firstWord = ""] = firstName.trim().split(/\s+/);
  // Email local parts allow 64 characters, so leave room for a number.
  return (
    [toIdPart(firstWord, 20), toIdPart(lastName, 40)]
      .filter(Boolean)
      .join(".") || "member"
  );
}

const PASSWORD_SETS = [
  "ABCDEFGHJKLMNPQRSTUVWXYZ",
  "abcdefghijkmnopqrstuvwxyz",
  "23456789",
  "!@#$%",
];

function randomIndex(length: number) {
  // Drop the uneven tail so every index is equally likely.
  const limit = 256 - (256 % length);
  for (;;) {
    const [byte] = crypto.getRandomValues(new Uint8Array(1));
    if (byte < limit) return byte % length;
  }
}

/** 16 characters without lookalikes, with at least one from every set. */
export function randomPassword() {
  const all = PASSWORD_SETS.join("");
  const characters = PASSWORD_SETS.map(set => set[randomIndex(set.length)]);
  while (characters.length < 16) characters.push(all[randomIndex(all.length)]);
  for (let index = characters.length - 1; index > 0; index--) {
    const swap = randomIndex(index + 1);
    [characters[index], characters[swap]] = [
      characters[swap],
      characters[index],
    ];
  }
  return characters.join("");
}
