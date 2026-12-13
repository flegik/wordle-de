"""Read-only de-2.5 → de-2.6 audit. Print a UTF-8 CSV on stdout."""
import csv
import json
import re
import subprocess
import sys
from pathlib import Path

from audit_words import dictionary_evidence, normalize, usage_evidence

ROOT = Path(__file__).resolve().parents[1]
# Inspect the actual runtime views. A raw package is necessary on the old side:
# resolve() intentionally also accepts newer words in historical games.
SNAPSHOT = """
const V=require('./data/word-registry'),F=require('./js/selection');
const classes={};
for(const n of [4,5,6,7])for(const [c,ws] of Object.entries(F.pools(n))){
  for(const w of ws)classes[w]=c;
}
console.log(JSON.stringify({
  old:V.packages['de-2.5'],current:V.packages['de-2.6'],classes,
  previous:{...WordQuality.classes,VORWAHL:'A','SÜDPOL':'A'},delta:WordDelta26
}));
"""


def inspect(package, classes):
    sets = {}
    for kind in ('solutions', 'accepted'):
        pool = set()
        for length, values in package[kind].items():
            for word in values:
                assert word == normalize(word) and re.fullmatch('[A-ZÄÖÜẞ]{4,7}', word), word
                assert len(word) == int(length) and word not in pool, word
                pool.add(word)
        sets[kind] = pool
    assert sets['solutions'] <= sets['accepted']
    assert sets['solutions'] == classes.keys() and set(classes.values()) == set('ABC')
    return sets['accepted']


def main():
    data = json.loads(subprocess.check_output(['node', '-e', SNAPSHOT], cwd=ROOT))
    before = inspect(data['old'], data['previous'])
    after = inspect(data['current'], data['classes'])
    universe = before | after
    direct, derived = dictionary_evidence(universe)
    usage = usage_evidence(universe, {'frequentMaxRank': 20000, 'reviewAboveRank': 40000})
    corpus = set(' '.join(data['delta']['corpus']).split())
    editorial = set(' '.join(data['delta']['editorial']).split())
    assert corpus.isdisjoint(editorial) and corpus | editorial == after - before
    sys.stdout.reconfigure(encoding='utf-8-sig', newline='')
    writer = csv.writer(sys.stdout, delimiter=';', lineterminator='\n')
    writer.writerow(['Wort', 'Länge', 'Eingabe 2.5', 'Eingabe 2.6', 'Klasse 2.5',
                     'Klasse 2.6', 'Eingabeprüfung', 'DIC-Zeilen', 'Basis / DIC / AFF',
                     'Untertitelrang', 'Prüfhinweis'])
    for word in sorted(universe, key=lambda w: (len(w), w)):
        stems = [d for d in direct.get(word, []) if d['standalone']]
        forms = derived.get(word, [])
        rank = usage[word]['bestRank']
        if word in corpus:
            assert rank and (stems or forms), word
        status = ('Korpus und Wörterbuch' if word in corpus else
                  'Redaktion' if word in editorial else
                  'Nur Altbestand' if word not in after else 'Bestand')
        flags = []
        if not (stems or forms or rank):
            flags.append('Kein Signal in beiden Quellen')
        if any(d['flags'] in ('S', 'Sm') for d in stems):
            flags.append('Namensprüfung möglich, mehrdeutiges Suffix')
        if any('d' in d['flags'] for d in direct.get(word, [])):
            flags.append('Gesperrte Lesart prüfen')
        writer.writerow([word, len(word), int(word in before), int(word in after),
                         data['previous'].get(word, ''), data['classes'].get(word, ''), status,
                         ', '.join(str(d['line']) for d in stems),
                         ', '.join(f"{d['base']} / {d['dictionaryLine']} / {d['affixLine']}" for d in forms),
                         rank or '', ', '.join(flags)])


if __name__ == '__main__':
    main()
