import { GoogleGenAI } from '@google/genai'

const GEMINI_MODEL = 'gemini-2.5-flash'

const NAZIVI_JEZIKA: Record<string, string> = {
  sr: 'srpski',
  el: 'grčki',
  en: 'engleski',
  mk: 'makedonski',
  bg: 'bugarski',
  hr: 'hrvatski',
}

function getAI() {
  const key = process.env.GEMINI_API_KEY
  if (!key) throw new Error('GEMINI_API_KEY nije postavljen u .env')
  return new GoogleGenAI({ apiKey: key })
}

function ocistiJSON(text: string): string {
  return text
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim()
}

// Map od language code → { naziv, opis }
export type PrevediMap = Record<string, { naziv: string; opis: string }>

// Translate from jezikOriginala to all ciljniJezici at once.
// ciljniJezici and jezikOriginala are lowercase codes: 'el', 'sr', 'en', ...
export async function prevediNekretninu(
  naziv: string,
  opis: string,
  jezikOriginala: string,
  ciljniJezici: string[],
): Promise<PrevediMap> {
  const ai = getAI()
  const srcNaziv = NAZIVI_JEZIKA[jezikOriginala] ?? jezikOriginala

  const ciljniOpis = ciljniJezici
    .map((k) => `${k}=${NAZIVI_JEZIKA[k] ?? k}`)
    .join(', ')

  const jsonKljucevi = ciljniJezici
    .map((k) => `  "${k}": { "naziv": "...", "opis": "..." }`)
    .join(',\n')

  const prompt = `Ti si prevodilac za sajt nekretnina. Prevedi podatke o nekretnini sa ${srcNaziv} na sledeće jezike: ${ciljniOpis}.

Naziv: ${naziv}
Opis: ${opis || '(nema opisa)'}

Vrati ISKLJUČIVO validan JSON bez markdown oznaka, bez backtick-ova:
{
${jsonKljucevi}
}`

  const response = await ai.models.generateContent({ model: GEMINI_MODEL, contents: prompt })
  const parsed = JSON.parse(ocistiJSON(response.text ?? '')) as PrevediMap

  for (const lang of ciljniJezici) {
    if (!parsed[lang]?.naziv || typeof parsed[lang].opis !== 'string') {
      throw new Error(`Nedostaje prevod za jezik: ${lang}`)
    }
  }

  return parsed
}

// Translate a single language.
// ciljniJezik and jezikOriginala are lowercase codes.
export async function prevediJedan(
  naziv: string,
  opis: string,
  ciljniJezik: string,
  jezikOriginala: string,
): Promise<{ naziv: string; opis: string }> {
  const ai = getAI()
  const srcNaziv = NAZIVI_JEZIKA[jezikOriginala] ?? jezikOriginala
  const dstNaziv = NAZIVI_JEZIKA[ciljniJezik] ?? ciljniJezik

  const prompt = `Ti si prevodilac za sajt nekretnina. Prevedi podatke o nekretnini sa ${srcNaziv} na ${dstNaziv}.

Naziv: ${naziv}
Opis: ${opis || '(nema opisa)'}

Vrati ISKLJUČIVO validan JSON bez markdown oznaka:
{ "naziv": "...", "opis": "..." }`

  const response = await ai.models.generateContent({ model: GEMINI_MODEL, contents: prompt })
  const parsed = JSON.parse(ocistiJSON(response.text ?? '')) as { naziv: string; opis: string }

  if (!parsed.naziv || typeof parsed.opis !== 'string') {
    throw new Error(`Neispravan odgovor od AI za jezik: ${ciljniJezik}`)
  }

  return parsed
}
