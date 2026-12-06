import { BindingFinish, BindingFinishId, BookDocument, BookPageData } from '../types/book';

export const BINDING_FINISHES: Record<BindingFinishId, BindingFinish> = {
  'midnight-linen': {
    id: 'midnight-linen',
    label: 'Mitternachtsleinen',
    coverColor: '#1b2638',
    spineColor: '#141c2b',
    foilColor: '#d9b56c',
    endpaperColor: '#e7dfd0',
    endpaperAccent: '#2c3d57',
    ribbonColor: '#8c2f39',
    roughness: 0.78,
    metalness: 0.05,
    grainType: 'linen',
    swatchHex: '#23324a',
  },
  'oxblood-leather': {
    id: 'oxblood-leather',
    label: 'Ochsenblut Leder',
    coverColor: '#4e1920',
    spineColor: '#3a1116',
    foilColor: '#e5c176',
    endpaperColor: '#efe6d5',
    endpaperAccent: '#6b2730',
    ribbonColor: '#c9a255',
    roughness: 0.56,
    metalness: 0.08,
    grainType: 'leather',
    swatchHex: '#5d1f27',
  },
  'sage-buckram': {
    id: 'sage-buckram',
    label: 'Salbei Buckram',
    coverColor: '#2d3f36',
    spineColor: '#223029',
    foilColor: '#e3cf9d',
    endpaperColor: '#ebe7dc',
    endpaperAccent: '#3f594c',
    ribbonColor: '#a6543a',
    roughness: 0.74,
    metalness: 0.04,
    grainType: 'linen',
    swatchHex: '#374e42',
  },
  'ivory-vellum': {
    id: 'ivory-vellum',
    label: 'Elfenbein Pergament',
    coverColor: '#dfd7c5',
    spineColor: '#cbc0aa',
    foilColor: '#4a3a26',
    endpaperColor: '#2d333b',
    endpaperAccent: '#b89f6d',
    ribbonColor: '#2e4756',
    roughness: 0.65,
    metalness: 0.03,
    grainType: 'vellum',
    swatchHex: '#ded5c2',
  },
};

export const SAMPLE_BOOKS: BookDocument[] = [
  {
    id: 'typografie',
    title: 'Die Architektur des Buches',
    subtitle: 'Über Proportion, Papier, Licht und das Schweigen zwischen den Zeilen',
    author: 'Clara von Berg',
    edition: 'Meisterausgabe · Weimar 2026',
    blurb:
      'Eine Reise durch die jahrhundertealte Handwerkskunst der Buchgestaltung — vom goldenen Schnitt des Satzspiegels über Fadengebundene Lagen bis zur taktilen Präsenz gedruckter Worte.',
    pages: [
      {
        id: 'p1',
        chapterTitle: 'Vorwort',
        runningHeader: 'DIE ARCHITEKTUR DES BUCHES',
        body: 'Ein Buch ist kein flaches Gefäß für Information, sondern ein begehbarer Raum aus Papier, Faden und Schatten. Wer einen Leinenband zum ersten Mal aufschlägt, hört nicht nur das leise Rascheln der Faser — er spürt das Gewicht jahrhundertealter Proportionen in der Handfläche.',
        dropCap: true,
        illustration: 'compass',
      },
      {
        id: 'p2',
        chapterTitle: 'I. Der Satzspiegel',
        runningHeader: 'KAPITEL I · PROPORTION',
        body: 'Seit der Renaissance gilt der innere Steg als Ruhezone, während der äußere Rand dem Daumen des Lesenden Raum gewährt. Im Verhältnis von zwei zu drei zu vier zu sechs entsteht jene stille Harmonie, die das Auge mühelos über hunderte Seiten trägt, ohne je zu ermüden.',
        dropCap: true,
        quote: '„Gute Typografie ist unsichtbares Licht auf rauem Grund.“',
      },
      {
        id: 'p3',
        runningHeader: 'KAPITEL I · PROPORTION',
        body: 'Wenn das Papier sich aus dem Buchrücken wölbt, beschreibt jede Zeile einen sanften Bogen. Ein präziser Bleisatz rechnet mit dieser Krümmung: Die Zeilenlänge bleibt zwischen sechzig und siebzig Anschlägen, damit der Blick beim Zeilensprung sicher zurückfindet.',
        illustration: 'architecture',
      },
      {
        id: 'p4',
        chapterTitle: 'II. Faser & Licht',
        runningHeader: 'KAPITEL II · MATERIALITÄT',
        body: 'Naturweißes Büttenpapier reflektiert das Licht weich statt grell. Anders als gestrichene Oberflächen lässt ungestrichenes Werkdruckpapier feine Schatten in den Vertiefungen der Buchstaben stehen. So gewinnt das gedruckte Wort dreidimensionale Tiefe.',
        dropCap: true,
        illustration: 'botanical',
      },
      {
        id: 'p5',
        runningHeader: 'KAPITEL II · MATERIALITÄT',
        body: 'Auch der Einband folgt einer strengen Mechanik. Fünf erhabene Bünde am Rücken markieren die Stellen, an denen die einzelnen Papierlagen vernäht sind. Das Kapitalband am oberen und unteren Schnitt schützt den Rücken beim Herausziehen aus dem Regal.',
        quote: '„Jede Falte im Papier bewahrt die Erinnerung an die Hand, die sie strich.“',
      },
      {
        id: 'p6',
        chapterTitle: 'III. Epilog',
        runningHeader: 'KAPITEL III · STILLE',
        body: 'Im digitalen Zeitalter bleibt das gebundene Werk ein Gegenentwurf zur Flüchtigkeit: Es hat einen Anfang, ein Gewicht, einen Geruch und ein Ende. Wer die letzte Seite schließt, kehrt mit veränderten Augen in den Raum zurück.',
        dropCap: true,
        illustration: 'orbit',
      },
    ],
  },
  {
    id: 'mondreise',
    title: 'Von der Erde zum Mond',
    subtitle: 'Ausgewählte Skizzen aus den Chroniken des Gun-Club zu Baltimore',
    author: 'Jules Verne',
    edition: 'Illustrierte Ausgabe',
    blurb:
      'Als Präsident Impey Barbicane im Herbst den Plan verkündet, ein Projektil von Florida aus zum Mond zu entsenden, beginnt ein Wettlauf aus Mathematik, kühner Metallurgie und menschlicher Neugier.',
    pages: [
      {
        id: 'm1',
        chapterTitle: 'Erstes Kapitel',
        runningHeader: 'VON DER ERDE ZUM MOND',
        body: 'In den Salons von Baltimore herrschte jenes eigentümliche Schweigen, das großen Erfindungen vorausgeht. Präsident Barbicane trat an die schwarze Tafel, zeichnete einen Kreis und erklärte mit ruhiger Stimme, dass der Mond keineswegs unerreichbar sei.',
        dropCap: true,
        illustration: 'orbit',
      },
      {
        id: 'm2',
        runningHeader: 'DER PROJEKTIL-PLAN',
        body: 'Um der Erdanziehung zu entkommen, musste das Geschoss eine Anfangsgeschwindigkeit von zwölftausend Yards pro Sekunde erreichen. Die Ingenieure berechneten die exakte Neigung des riesigen Rohres, das tief in den Boden Floridas gegossen werden sollte.',
        quote: '„Nichts vermag die Phantasie aufzuhalten, wenn die Geometrie ihr Flügel verleiht.“',
      },
      {
        id: 'm3',
        chapterTitle: 'Das Teleskop',
        runningHeader: 'DIE STERNWARTE',
        body: 'Während die Gießereien glühten, errichteten Astronomen auf den Gipfeln der Rocky Mountains einen Spiegel von sechzehn Fuß Durchmesser. Damit ließe sich das Projektil selbst auf halber Strecke durch die dunkle Leere verfolgen.',
        dropCap: true,
        illustration: 'compass',
      },
      {
        id: 'm4',
        runningHeader: 'DER AUFBRUCH',
        body: 'In einer klaren Dezembernacht öffnete sich der Himmel über Tampa Town. Ein einziger Blitz erleuchtete den Golf von Mexiko, und drei wagemutige Reisende stiegen in einer Aluminiumkapsel den stillen Kratern der Mondwelt entgegen.',
        illustration: 'architecture',
      },
    ],
  },
  {
    id: 'lichtraum',
    title: 'Geometrie des Lichts',
    subtitle: 'Notizen zu Pavillons, Schattenwürfen und ruhigen Räumen',
    author: 'Henrik Lindqvist',
    edition: 'Architektur-Monografie',
    blurb:
      'Zwölf Studien über das Zusammenspiel von massivem Stein, schmalen Lichtschlitzen und dem wandernden Sonnenstand vom Morgen bis in die blaue Stunde.',
    pages: [
      {
        id: 'l1',
        chapterTitle: 'Schatten als Baustoff',
        runningHeader: 'GEOMETRIE DES LICHTS',
        body: 'Architektur beginnt nicht mit der Mauer, sondern mit der Öffnung, durch die das erste Morgenlicht fällt. Eine glatte Kalkwand bleibt stumm, bis ein schräger Lichtstrahl ihre feine Körnung zum Leben erweckt.',
        dropCap: true,
        illustration: 'architecture',
      },
      {
        id: 'l2',
        runningHeader: 'SCHWELLEN & HÖFE',
        body: 'Zwischen der lauten Straße und dem stillen Innenhof liegt meist nur eine halbe Drehung um eine schwere Eichentür. Der Übergang verlangsamt den Schritt und verändert das Echo der eigenen Stimme.',
        quote: '„Wo das Licht gemessen eintritt, gewinnt der Raum an Ruhe.“',
      },
      {
        id: 'l3',
        chapterTitle: 'Botanik am Stein',
        runningHeader: 'NATUR & KANTE',
        body: 'Kein Bauwerk bleibt unberührt. Moos in den Fugen und das Schattenspiel eines Olivenbaums auf Travertin verwandeln strenge Geometrie in lebendige Zeit.',
        dropCap: true,
        illustration: 'botanical',
      },
      {
        id: 'l4',
        runningHeader: 'DIE BLAUE STUNDE',
        body: 'Wenn das Tageslicht weicht, kehrt sich die Hierarchie um: Die zuvor dunklen Fenster leuchten warm nach außen und zeichnen die Silhouetten des Gebäudes neu gegen den späten Himmel.',
        illustration: 'compass',
      },
    ],
  },
];

/**
 * Automatically splits raw user text or Markdown-like input into clean, balanced BookPageData items.
 * Ensures an even number of pages (at least 2) so spreads always pair cleanly.
 */
export function paginateTextToPages(rawText: string): BookPageData[] {
  const cleaned = rawText.replace(/\r\n/g, '\n').trim();
  if (!cleaned) {
    return [
      {
        id: 'empty-1',
        chapterTitle: 'Leere Seite',
        body: 'Füge im Editor eigenen Text ein, um daraus automatisch ein gebundenes 3D-Buch zu gestalten.',
        dropCap: true,
      },
      {
        id: 'empty-2',
        body: 'Jeder Absatz wird automatisch auf Vorder- und Rückseiten verteilt.',
      },
    ];
  }

  const lines = cleaned.split('\n');
  const sections: { heading?: string; paragraphs: string[] }[] = [];
  let current: { heading?: string; paragraphs: string[] } = { paragraphs: [] };

  let buffer: string[] = [];
  const flushBuffer = () => {
    const joined = buffer.join(' ').replace(/\s+/g, ' ').trim();
    if (joined) current.paragraphs.push(joined);
    buffer = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('#')) {
      flushBuffer();
      if (current.heading || current.paragraphs.length > 0) {
        sections.push(current);
      }
      current = {
        heading: trimmed.replace(/^#+\s*/, ''),
        paragraphs: [],
      };
    } else if (trimmed === '') {
      flushBuffer();
    } else {
      buffer.push(trimmed);
    }
  }
  flushBuffer();
  if (current.heading || current.paragraphs.length > 0) {
    sections.push(current);
  }

  const pages: BookPageData[] = [];
  const maxCharsPerPage = 380;

  sections.forEach((section, sIdx) => {
    const allText = section.paragraphs.join('\n\n');
    if (!allText && section.heading) {
      pages.push({
        id: `auto-${pages.length + 1}`,
        chapterTitle: section.heading,
        runningHeader: section.heading.toUpperCase(),
        body: '',
        dropCap: false,
      });
      return;
    }

    const words = allText.split(/\s+/);
    let chunk: string[] = [];
    let firstInSection = true;

    for (const word of words) {
      const candidate = [...chunk, word].join(' ');
      if (candidate.length > maxCharsPerPage && chunk.length > 0) {
        pages.push({
          id: `auto-${pages.length + 1}`,
          chapterTitle: firstInSection ? section.heading : undefined,
          runningHeader: (section.heading || `KAPITEL ${sIdx + 1}`).toUpperCase(),
          body: chunk.join(' '),
          dropCap: firstInSection,
        });
        firstInSection = false;
        chunk = [word];
      } else {
        chunk.push(word);
      }
    }

    if (chunk.length > 0) {
      pages.push({
        id: `auto-${pages.length + 1}`,
        chapterTitle: firstInSection ? section.heading : undefined,
        runningHeader: (section.heading || `KAPITEL ${sIdx + 1}`).toUpperCase(),
        body: chunk.join(' '),
        dropCap: firstInSection,
      });
    }
  });

  if (pages.length === 0) {
    pages.push({
      id: 'auto-1',
      body: cleaned.slice(0, maxCharsPerPage),
      dropCap: true,
    });
  }

  // Ensure even number of pages (at least 2)
  if (pages.length % 2 !== 0) {
    pages.push({
      id: `auto-colophon`,
      runningHeader: 'FINIS',
      body: '',
      quote: 'Ende der Ausgabe · Gedruckt im Buchatelier 3D',
    });
  }

  return pages;
}
