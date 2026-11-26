export type RagDocument = {
  id: string;
  text: string;
  source: "family" | "memory" | "profile";
  name?: string;
  relationship?: string;
  title?: string;
};

const STOP_WORDS = new Set([
  "a", "an", "and", "are", "do", "does", "for", "from", "how", "i", "in",
  "is", "it", "me", "my", "of", "on", "the", "to", "was", "what", "when",
  "where", "which", "who", "why", "you", "your",
]);

const tokenize = (text: string) =>
  text
    .toLocaleLowerCase()
    .normalize("NFKC")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));

export function retrieveMemories(
  query: string,
  documents: RagDocument[],
  limit = 6,
) {
  const normalizedQuery = query.toLocaleLowerCase().normalize("NFKC");
  const queryTerms = new Set(tokenize(query));
  const relationshipAliases: Record<string, string[]> = {
    sister: ["sister", "बहन", "दीदी"],
    brother: ["brother", "भाई"],
    mother: ["mother", "mom", "माँ", "माता"],
    father: ["father", "dad", "पिता", "पापा"],
    grandmother: ["grandmother", "grandma", "दादी", "नानी"],
    grandfather: ["grandfather", "grandpa", "दादा", "नाना"],
    friend: ["friend", "दोस्त"],
    daughter: ["daughter", "बेटी"],
    son: ["son", "बेटा"],
    wife: ["wife", "पत्नी"],
    husband: ["husband", "पति"],
  };
  const requestedRelationship = Object.entries(relationshipAliases).find(
    ([, aliases]) => aliases.some((alias) => normalizedQuery.includes(alias)),
  )?.[0];
  const namedPerson = documents.find(
    (document) =>
      document.name && normalizedQuery.includes(document.name.toLocaleLowerCase()),
  )?.name;
  if (namedPerson) {
    return documents
      .filter(
        (document) =>
          document.name?.toLocaleLowerCase() === namedPerson.toLocaleLowerCase(),
      )
      .slice(0, limit)
      .map((document) => ({ ...document, score: 10 }));
  }
  if (requestedRelationship) {
    return documents
      .filter((document) =>
        document.relationship
          ?.toLocaleLowerCase()
          .includes(requestedRelationship),
      )
      .slice(0, limit)
      .map((document) => ({ ...document, score: 9 }));
  }
  if (["my family", "our family", "मेरा परिवार", "परिवार"].some((term) => normalizedQuery.includes(term))) {
    return documents
      .filter((document) => document.source === "family")
      .slice(0, limit)
      .map((document) => ({ ...document, score: 5 }));
  }
  const frequencies = new Map<string, number>();
  documents.forEach((document) => {
    new Set(tokenize(document.text)).forEach((term) =>
      frequencies.set(term, (frequencies.get(term) || 0) + 1),
    );
  });
  return documents
    .map((document) => {
      const tokens = tokenize(document.text);
      const score = tokens.reduce((sum, term) => {
        if (!queryTerms.has(term)) return sum;
        const inverseFrequency = Math.log(
          1 + documents.length / (frequencies.get(term) || 1),
        );
        return sum + inverseFrequency / Math.sqrt(tokens.length || 1);
      }, 0);
      return { ...document, score };
    })
    .filter((document) => document.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function directMemoryAnswer(
  query: string,
  documents: RagDocument[],
  language: string,
) {
  if (!documents.length) return null;
  const normalizedQuery = query.toLocaleLowerCase().normalize("NFKC");
  const family = documents.filter(
    (document) => document.source === "family" && document.name,
  );
  const asksWho = ["who", "कौन", "কে", "কোন", "কোন হয়", "কোন হয়", "কনা", "কোন হয়", "কনা লৈ"].some((word) => normalizedQuery.includes(word));
  if (asksWho && family.length) {
    const relationshipAliases: Record<string, string[]> = {
      sister: ["sister", "बहन", "ভনী", "বোন", "ভাইনি", "দিদি", "সিস্টার"],
      brother: ["brother", "भाई", "ভাই", "ভাইটি", "ভ্রাতৃ", "ব্রাদার"],
      mother: ["mother", "माँ", "মা", "মাতৃ", "আইমা"],
      father: ["father", "पिता", "বাবা", "দেউতা", "পিতা"],
      grandmother: ["grandmother", "दादी", "नानी", "আইতা", "ঠাকুমা", "নানি"],
      grandfather: ["grandfather", "दादा", "नाना", "ককা", "ঠাকুরদা", "নানা"],
      friend: ["friend", "मित्र", "বন্ধু", "বন্ধু", "লোক"],
      daughter: ["daughter", "बेटी", "জীয়ৰী", "মেয়ে", "ময়ুম"],
      son: ["son", "बेटा", "পুত্ৰ", "ছেলে", "অঙাং"],
      wife: ["wife", "पत्नी", "পত্নী", "পত্নী"],
      husband: ["husband", "पति", "স্বামী", "স্বামী"],
    };
    const requestedRelationship = Object.entries(relationshipAliases).find(([, aliases]) => aliases.some((alias) => normalizedQuery.includes(alias)))?.[0];
    if (
      requestedRelationship &&
      family.every((document) =>
        document.relationship?.toLocaleLowerCase().includes(requestedRelationship),
      )
    ) {
      const names = family.map((document) => document.name).join(", ");
      const labels: Record<string, Record<string, string>> = {
        hi: { sister: "बहन", brother: "भाई", mother: "माँ", father: "पिता", grandmother: "दादी", grandfather: "दादा", friend: "मित्र", daughter: "बेटी", son: "बेटा", wife: "पत्नी", husband: "पति" },
        as: { sister: "ভনী", brother: "ভাই", mother: "মা", father: "দেউতা", grandmother: "আইতা", grandfather: "ককা", friend: "বন্ধু", daughter: "জীয়ৰী", son: "পুত্ৰ", wife: "পত্নী", husband: "স্বামী" },
        bn: { sister: "বোন", brother: "ভাই", mother: "মা", father: "বাবা", grandmother: "ঠাকুমা", grandfather: "ঠাকুরদা", friend: "বন্ধু", daughter: "মেয়ে", son: "ছেলে", wife: "স্ত্রী", husband: "স্বামী" },
        ta: { sister: "சகோதரி", brother: "சகோதரர்", mother: "அம்மா", father: "அப்பா", grandmother: "பாட்டி", grandfather: "தாத்தா", friend: "நண்பர்", daughter: "மகள்", son: "மகன்", wife: "மனைவி", husband: "கணவர்" },
        mr: { sister: "बहीण", brother: "भाऊ", mother: "आई", father: "वडील", grandmother: "आजी", grandfather: "आजोबा", friend: "मित्र", daughter: "मुलगी", son: "मुलगा", wife: "पत्नी", husband: "पती" },
        mni: { sister: "নুপী", brother: "নুপা", mother: "ইমা", father: "ইপা", grandmother: "ইমাগী ইমা", grandfather: "ইপাগী ইপা", friend: "মরুপ", daughter: "মচা", son: "অঙাং", wife: "নুপী", husband: "নুপা" },
        kha: { sister: "Hep kynthei / Para kynthei", brother: "Hynmen / Para shynrang", mother: "Kmien", father: "Kpa", grandmother: "Meikha / Meieid", grandfather: "Parad", friend: "Paralok", daughter: "Khun kynthei", son: "Khun shynrang", wife: "Tnga", husband: "Tnga" },
        nag: { sister: "Boni", brother: "Bhai", mother: "Ama", father: "Baba", grandmother: "Aji", grandfather: "Aja", friend: "Sathi", daughter: "Maiki bacha", son: "Motro bacha", wife: "Maiki", husband: "Mota" },
      };
      const label = labels[language]?.[requestedRelationship] || requestedRelationship;
      return language === "en" ? `Your ${label}${label.endsWith("s") ? "" : "s"} are ${names}.` : language === "hi" ? `आपके ${label}: ${names} हैं।` : `${label}: ${names}`;
    }
    const relationships = new Set(
      family.map((document) => document.relationship?.toLocaleLowerCase()),
    );
    if (relationships.size === 1 && family.length > 1) {
      const relationship = family[0].relationship || "family members";
      const names = family.map((document) => document.name).join(", ");
      return language === "hi"
        ? `आपके ${relationship}: ${names} हैं।`
        : `${relationship}: ${names}`;
    }
    if (family.length === 1) {
      const person = family[0];
      return language === "hi"
        ? `${person.name} आपके ${person.relationship} हैं।`
        : language === "bn"
        ? `${person.name} আপনার ${person.relationship}।`
        : language === "as"
        ? `${person.name} আপোনাৰ ${person.relationship}।`
        : language === "ta"
        ? `${person.name} உங்கள் ${person.relationship}.`
        : language === "mr"
        ? `${person.name} तुमचे ${person.relationship} आहेत.`
        : language === "mni"
        ? `${person.name} নহাক্কী ${person.relationship}নি।`
        : `${person.name} (${person.relationship})`;
    }
  }
  return null;
}
