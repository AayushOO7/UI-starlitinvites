// Dates for a Philippine product. "Today" is always the Philippine date, wherever the server or the
// customer is, and calendar dates are plain "YYYY-MM-DD" strings that no time zone can shift.

const DAY = 864e5
const PH_OFFSET = 8 * 36e5 // UTC+8, no daylight saving

/** The date in the Philippines right now, e.g. "2027-02-14". */
export const phToday = (now: Date = new Date()) => new Date(now.getTime() + PH_OFFSET).toISOString().slice(0, 10)

/** "2027-02-14" + 7 → "2027-02-21". */
export const addDays = (iso: string, days: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10)

/**
 * The day the page was made. The root layout writes it on <html data-today>, so the server and the
 * browser show the same sample dates (no hydration mismatch) even if the page was cached yesterday.
 */
export function pageToday() {
  if (typeof document === 'undefined') return phToday()
  return document.documentElement.dataset.today || phToday()
}

/** Sample dates move on a week before their RSVP deadline, so a fresh design is never out of date. */
export const SAMPLE_MARGIN_DAYS = 7
/** 13 weeks: the same weekday, still "in about 3 months". */
export const QUARTER = 91
/** 52 weeks: the same weekday and season, for Christmas designs. */
export const YEAR = 364

/** How many days a sample must move forward (a whole number of steps; 0 while it is still fresh). */
export function sampleShift(deadline: string, step: number = QUARTER, today: string = pageToday()) {
  const late = Math.round((Date.parse(addDays(today, SAMPLE_MARGIN_DAYS)) - Date.parse(deadline)) / DAY)
  return late <= 0 ? 0 : Math.ceil(late / step) * step
}

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

/** "sunday · 14 february 2027" */
export function dateLabel(iso: string) {
  if (!iso) return 'date to follow'
  const [y, m, d] = iso.split('-').map(Number)
  const day = DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
  return `${day} · ${d} ${MONTHS[m - 1]} ${y}`
}

/** "14.02.2027" */
export const dottedDate = (iso: string) => iso.split('-').reverse().join('.')

/** Bea's debut, the sample shown across the home page and at /bea-debut-2027. */
export const beaSample = { date: '2027-02-14', rsvpBy: '2027-01-31' }
/** Baby Eli's binyag, the envelope in "how it works". */
export const eliDate = () => addDays('2027-03-13', sampleShift('2027-02-28'))
export const beaDate = () => addDays(beaSample.date, sampleShift(beaSample.rsvpBy))
