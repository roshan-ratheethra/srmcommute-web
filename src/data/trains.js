export const STATIONS = [
  { code: "MSB", name: "Chennai Beach", minutesToPoti: 77 },
  { code: "MSF", name: "Chennai Fort", minutesToPoti: 73 },
  { code: "MPK", name: "Chennai Park", minutesToPoti: 70 },
  { code: "MS", name: "Chennai Egmore", minutesToPoti: 66 },
  { code: "MSC", name: "Chetpet", minutesToPoti: 62 },
  { code: "NBK", name: "Nungambakkam", minutesToPoti: 59 },
  { code: "MKK", name: "Kodambakkam", minutesToPoti: 57 },
  { code: "MBM", name: "Mambalam", minutesToPoti: 54 },
  { code: "SP", name: "Saidapet", minutesToPoti: 50 },
  { code: "GDY", name: "Guindy", minutesToPoti: 46 },
  { code: "STM", name: "St. Thomas Mount", minutesToPoti: 42 },
  { code: "PZA", name: "Palavanthangal", minutesToPoti: 39 },
  { code: "MN", name: "Meenambakkam", minutesToPoti: 36 },
  { code: "TLM", name: "Tirusulam", minutesToPoti: 33 },
  { code: "PV", name: "Pallavaram", minutesToPoti: 29 },
  { code: "CMP", name: "Chromepet", minutesToPoti: 25 },
  { code: "TBMS", name: "Tambaram Sanatorium", minutesToPoti: 22 },
  { code: "TBM", name: "Tambaram", minutesToPoti: 18 },
  { code: "PRGL", name: "Perungalathur", minutesToPoti: 13 },
  { code: "VDR", name: "Vandalur", minutesToPoti: 9 },
  { code: "UPM", name: "Urapakkam", minutesToPoti: 5 },
  { code: "GI", name: "Guduvancheri", minutesToPoti: 3 }
];

export const EMU_SCHEDULE = [
  { trainNumber: "40511", trainName: "Chennai Beach - Chengalpattu EMU", mkkDepMin: 381, potiArrMin: 440 },
  { trainNumber: "40513", trainName: "Chennai Beach - Chengalpattu EMU", mkkDepMin: 398, potiArrMin: 455 },
  { trainNumber: "40515", trainName: "Chennai Beach - Chengalpattu EMU", mkkDepMin: 413, potiArrMin: 471 },
  { trainNumber: "40517", trainName: "Chennai Beach - Chengalpattu EMU", mkkDepMin: 421, potiArrMin: 479 },
  { trainNumber: "40519", trainName: "Chennai Beach - Chengalpattu EMU", mkkDepMin: 438, potiArrMin: 500 },
  { trainNumber: "40801", trainName: "Chennai Beach - Tirumalpur EMU", mkkDepMin: 465, potiArrMin: 522 },
  { trainNumber: "42502", trainName: "Gummidipundi - Chengalpattu EMU", mkkDepMin: 488, potiArrMin: 545 },
  { trainNumber: "40521", trainName: "Chennai Beach - Chengalpattu EMU", mkkDepMin: 529, potiArrMin: 588 },
  { trainNumber: "40523", trainName: "Chennai Beach - Chengalpattu EMU", mkkDepMin: 560, potiArrMin: 617 },
  { trainNumber: "40525", trainName: "Chennai Beach - Chengalpattu EMU", mkkDepMin: 588, potiArrMin: 647 },
  { trainNumber: "40527", trainName: "Chennai Beach - Chengalpattu EMU", mkkDepMin: 609, potiArrMin: 671 },
  { trainNumber: "40529", trainName: "Chennai Beach - Chengalpattu EMU", mkkDepMin: 674, potiArrMin: 732 },
  { trainNumber: "40531", trainName: "Chennai Beach - Chengalpattu EMU", mkkDepMin: 718, potiArrMin: 776 },
  { trainNumber: "40533", trainName: "Chennai Beach - Chengalpattu EMU", mkkDepMin: 766, potiArrMin: 824 },
  { trainNumber: "40535", trainName: "Chennai Beach - Chengalpattu EMU", mkkDepMin: 778, potiArrMin: 835 },
  { trainNumber: "40901", trainName: "Chennai Beach - Arakkonam EMU", mkkDepMin: 798, potiArrMin: 856 },
  { trainNumber: "40537", trainName: "Chennai Beach - Chengalpattu EMU", mkkDepMin: 845, potiArrMin: 905 },
  { trainNumber: "40539", trainName: "Chennai Beach - Chengalpattu EMU", mkkDepMin: 878, potiArrMin: 935 }
];

export function findStation(code) {
  return STATIONS.find(s => s.code.toUpperCase() === (code || "MKK").toUpperCase()) || STATIONS[6];
}

export function estimateDepMin(spec, station, offsetMins = 0) {
  const baseMkk = spec.mkkDepMin + offsetMins;
  const basePoti = spec.potiArrMin + offsetMins;
  if (station.code === "MKK") return baseMkk;
  if (station.minutesToPoti > 57) return baseMkk - (station.minutesToPoti - 57);
  const actualRun = spec.potiArrMin - spec.mkkDepMin;
  return baseMkk + Math.round((57 - station.minutesToPoti) * (actualRun / 57));
}

export function getTrainsForStation(stationCode, offsetMins = 0) {
  const station = findStation(stationCode);
  return EMU_SCHEDULE.map(spec => ({
    ...spec,
    depMin: estimateDepMin(spec, station, offsetMins),
    arrMin: spec.potiArrMin + offsetMins,
    station
  }));
}

export function formatMins(totalMins) {
  const m = ((totalMins % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const mins = m % 60;
  const ampm = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 || 12;
  return `${h12}:${String(mins).padStart(2, "0")} ${ampm}`;
}

export function getCommutePlan(stationCode, firstClassMin, walkBuffer = 20, prepMins = 45, offsetMins = 0) {
  const trains = getTrainsForStation(stationCode, offsetMins);
  const maxArr = firstClassMin - walkBuffer;
  const eligible = trains.filter(t => t.arrMin <= maxArr);
  const targetTrain = eligible.length ? eligible[eligible.length - 1] : null;
  const backupTrain = eligible.length >= 2 ? eligible[eligible.length - 2] : null;
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const nextTrain = trains.find(t => t.depMin >= nowMins) || trains[0];
  const wakeUpMin = targetTrain ? targetTrain.depMin - prepMins : null;
  return { trains, targetTrain, backupTrain, nextTrain, maxArr, wakeUpMin, nowMins };
}
