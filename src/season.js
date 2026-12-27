/** New Year theme follows the calendar in Uzbekistan, not the server timezone. */
export function getSeason(settings = {}, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tashkent', year: 'numeric', month: 'numeric', day: 'numeric'
  }).formatToParts(now);
  const number = type => Number(parts.find(p => p.type === type)?.value);
  const year = number('year'), month = number('month'), day = number('day');
  const seasonal = (month === 12 && day >= 15) || (month === 1 && day <= 15);
  const mode = settings.holidayMode || 'auto';
  return {
    active: mode === 'on' || (mode !== 'off' && seasonal),
    year: month === 1 ? year : year + 1,
    greeting: settings.holidayGreeting || '',
    mode,
  };
}
