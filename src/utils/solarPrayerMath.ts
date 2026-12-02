// Pure offline NOAA/USNO Solar Ephemeris & Karachi/Hanafi Prayer Calculator
// Used for worldwide GPS offline fallback and calibrated Bannu seasonal computation.

export interface SolarPrayerInput {
  date: Date;
  lat: number;
  lng: number;
  tzOffsetHours?: number;
  fajrAngle?: number;
  ishaAngle?: number;
  seharBufferMins?: number;
  ishraqOffsetMins?: number;
  dhuhrOffsetMins?: number;
  maghribOffsetMins?: number;
}

export interface SolarPrayerResult {
  sehar24: string;
  fajr24: string;
  sunrise24: string;
  ishraq24: string;
  dhuhr24: string;
  asrShafi24: string;
  asrHanafi24: string;
  sunset24: string;
  maghrib24: string;
  isha24: string;
  lastthird24: string;
  midnight24: string;
}

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

function fixAngle(a: number): number {
  const res = a % 360;
  return res < 0 ? res + 360 : res;
}

function fixHour(h: number): number {
  const res = h % 24;
  return res < 0 ? res + 24 : res;
}

function toJulianDate(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return (
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    b -
    1524.5
  );
}

function sunPosition(jd: number): { declRad: number; eqTimeHours: number } {
  const d = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * d) * DEG2RAD;
  const q = fixAngle(280.459 + 0.98564736 * d);
  const L = fixAngle(q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * DEG2RAD;
  const e = (23.439 - 0.00000036 * d) * DEG2RAD;

  const raHours = fixHour(
    (Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) * RAD2DEG) / 15
  );
  const declRad = Math.asin(Math.sin(e) * Math.sin(L));
  let eqTimeHours = q / 15 - raHours;
  if (eqTimeHours > 12) eqTimeHours -= 24;
  if (eqTimeHours < -12) eqTimeHours += 24;

  return { declRad, eqTimeHours };
}

function hourAngleForAltitudeDeg(
  latRad: number,
  declRad: number,
  altitudeDeg: number
): number {
  const sinAlt = Math.sin(altitudeDeg * DEG2RAD);
  const cosVal =
    (sinAlt - Math.sin(latRad) * Math.sin(declRad)) /
    (Math.cos(latRad) * Math.cos(declRad));
  const clamped = Math.max(-0.9999, Math.min(0.9999, cosVal));
  return (Math.acos(clamped) * RAD2DEG) / 15;
}

function asrAltitudeDeg(latRad: number, declRad: number, shadowFactor: number): number {
  const diff = Math.abs(latRad - declRad);
  const angleRad = Math.atan(1 / (shadowFactor + Math.tan(diff)));
  return angleRad * RAD2DEG;
}

function hoursTo24(hoursDecimal: number): string {
  const totalMins = ((Math.round(hoursDecimal * 60) % 1440) + 1440) % 1440;
  const hh = Math.floor(totalMins / 60);
  const mm = totalMins % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function shiftMins(time24: string, deltaMins: number): string {
  const [hStr, mStr] = time24.split(':');
  const base = parseInt(hStr, 10) * 60 + parseInt(mStr, 10);
  const total = ((base + deltaMins) % 1440 + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export function format24ToClock12NoSuffix(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')}`;
}

export function computeAstronomicalTimingsForDate({
  date,
  lat,
  lng,
  tzOffsetHours,
  fajrAngle = 18,
  ishaAngle = 18,
  seharBufferMins = 5,
  ishraqOffsetMins = 12,
  dhuhrOffsetMins = 1,
  maghribOffsetMins = 2,
}: SolarPrayerInput): SolarPrayerResult {
  const tz =
    typeof tzOffsetHours === 'number' && !isNaN(tzOffsetHours)
      ? tzOffsetHours
      : -date.getTimezoneOffset() / 60;

  // Compute at local noon JD
  const jd =
    toJulianDate(date.getFullYear(), date.getMonth() + 1, date.getDate()) +
    0.5 -
    tz / 24;
  const { declRad, eqTimeHours } = sunPosition(jd);
  const latRad = Math.max(-64, Math.min(64, lat)) * DEG2RAD;

  const transit = 12 + tz - lng / 15 - eqTimeHours;
  const sunHA = hourAngleForAltitudeDeg(latRad, declRad, -0.833);
  const fajrHA = hourAngleForAltitudeDeg(latRad, declRad, -fajrAngle);
  const ishaHA = hourAngleForAltitudeDeg(latRad, declRad, -ishaAngle);
  const asrShafiHA = hourAngleForAltitudeDeg(
    latRad,
    declRad,
    asrAltitudeDeg(latRad, declRad, 1)
  );
  const asrHanafiHA = hourAngleForAltitudeDeg(
    latRad,
    declRad,
    asrAltitudeDeg(latRad, declRad, 2)
  );

  const fajrH = fixHour(transit - fajrHA);
  const sunriseH = fixHour(transit - sunHA);
  const sunsetH = fixHour(transit + sunHA);
  const asrShafiH = fixHour(transit + asrShafiHA);
  const asrHanafiH = fixHour(transit + asrHanafiHA);
  const ishaH = fixHour(transit + ishaHA);

  const fajr24 = hoursTo24(fajrH);
  const sehar24 = shiftMins(fajr24, -seharBufferMins);
  const sunrise24 = hoursTo24(sunriseH);
  const ishraq24 = shiftMins(sunrise24, ishraqOffsetMins);
  const dhuhr24 = shiftMins(hoursTo24(fixHour(transit)), dhuhrOffsetMins);
  const asrShafi24 = hoursTo24(asrShafiH);
  const asrHanafi24 = hoursTo24(asrHanafiH);
  const sunset24 = hoursTo24(sunsetH);
  const maghrib24 = shiftMins(sunset24, maghribOffsetMins);
  const isha24 = hoursTo24(ishaH);

  // Night from sunset to fajr
  const [ssH, ssM] = sunset24.split(':').map(Number);
  const [fjH, fjM] = fajr24.split(':').map(Number);
  const nightMins = ((fjH * 60 + fjM) - (ssH * 60 + ssM) + 1440) % 1440;
  const lastthird24 = shiftMins(fajr24, -Math.round(nightMins / 3));
  const midnight24 = shiftMins(sunset24, Math.round(nightMins / 2));

  return {
    sehar24,
    fajr24,
    sunrise24,
    ishraq24,
    dhuhr24,
    asrShafi24,
    asrHanafi24,
    sunset24,
    maghrib24,
    isha24,
    lastthird24,
    midnight24,
  };
}
