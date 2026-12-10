// Exact port of Android ChennaiSuburbanStations + MultiStationEmuSchedule (49 services, MSB -> TBM + POTI)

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

export const EMU_TRAINS = [
  { trainNumber: "40501", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "05:03", stationDepartures: { MSF: "03:53", MPK: "03:56", MS: "03:59", MSC: "04:02", NBK: "04:05", MKK: "04:08", MBM: "04:11", SP: "04:14", GDY: "04:17", STM: "04:20", PZA: "04:23", MN: "04:26", TLM: "04:29", PV: "04:32", CMP: "04:35", TBMS: "04:38", TBM: "04:45" } },
  { trainNumber: "40503", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "05:30", stationDepartures: { MSB: "04:15", MSF: "04:19", MPK: "04:22", MS: "04:25", MSC: "04:28", NBK: "04:31", MKK: "04:33", MBM: "04:35", SP: "04:38", GDY: "04:41", STM: "04:44", PZA: "04:47", MN: "04:50", TLM: "04:52", PV: "04:55", CMP: "04:58", TBMS: "05:01", TBM: "05:10" } },
  { trainNumber: "40505", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "05:50", stationDepartures: { MSB: "04:35", MSF: "04:38", MPK: "04:42", MS: "04:44", MSC: "04:48", NBK: "04:51", MKK: "04:53", MBM: "04:55", SP: "04:58", GDY: "05:01", STM: "05:04", PZA: "05:07", MN: "05:10", TLM: "05:12", PV: "05:15", CMP: "05:18", TBMS: "05:21", TBM: "05:30" } },
  { trainNumber: "40507", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "06:10", stationDepartures: { MSB: "04:55", MSF: "04:58", MPK: "05:02", MS: "05:04", MSC: "05:08", NBK: "05:11", MKK: "05:13", MBM: "05:15", SP: "05:18", GDY: "05:21", STM: "05:24", PZA: "05:27", MN: "05:30", TLM: "05:32", PV: "05:35", CMP: "05:38", TBMS: "05:41", TBM: "05:50" } },
  { trainNumber: "40581", serviceName: "Tambaram - Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "06:16", stationDepartures: { TBM: "05:55" } },
  { trainNumber: "40701", serviceName: "Kanchipuram Semi Fast EMU", days: "MON_SAT", arrivalPotheri: "06:30", stationDepartures: { MSB: "05:15", MSF: "05:19", MPK: "05:22", MS: "05:25", MSC: "05:28", NBK: "05:31", MKK: "05:33", MBM: "05:35", SP: "05:38", GDY: "05:41", STM: "05:45", PZA: "05:47", MN: "05:52", TLM: "05:55", PV: "05:58", CMP: "06:01", TBMS: "06:03", TBM: "06:10" } },
  { trainNumber: "40509", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "06:45", stationDepartures: { MSB: "05:30", MSF: "05:34", MPK: "05:37", MS: "05:40", MSC: "05:43", NBK: "05:46", MKK: "05:48", MBM: "05:50", SP: "05:53", GDY: "05:56", STM: "05:59", PZA: "06:02", MN: "06:05", TLM: "06:07", PV: "06:10", CMP: "06:13", TBMS: "06:16", TBM: "06:25" } },
  { trainNumber: "49001", serviceName: "Tambaram - Chengalpattu AC EMU", days: "MON_SAT", arrivalPotheri: "06:58", stationDepartures: { TBM: "06:40" } },
  { trainNumber: "40511", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "07:20", stationDepartures: { MSB: "06:05", MSF: "06:07", MPK: "06:10", MS: "06:13", MSC: "06:16", NBK: "06:19", MKK: "06:21", MBM: "06:23", SP: "06:26", GDY: "06:29", STM: "06:32", PZA: "06:35", MN: "06:38", TLM: "06:40", PV: "06:43", CMP: "06:46", TBMS: "06:49", TBM: "07:00" } },
  { trainNumber: "40513", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "07:35", stationDepartures: { MSB: "06:20", MSF: "06:24", MPK: "06:27", MS: "06:30", MSC: "06:33", NBK: "06:36", MKK: "06:38", MBM: "06:40", SP: "06:43", GDY: "06:46", STM: "06:49", PZA: "06:52", MN: "06:55", TLM: "06:57", PV: "07:00", CMP: "07:03", TBMS: "07:06", TBM: "07:15" } },
  { trainNumber: "40515", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "07:51", stationDepartures: { MSB: "06:35", MSF: "06:39", MPK: "06:42", MS: "06:44", MSC: "06:48", NBK: "06:51", MKK: "06:53", MBM: "06:55", SP: "06:58", GDY: "07:01", STM: "07:04", PZA: "07:07", MN: "07:10", TLM: "07:12", PV: "07:15", CMP: "07:18", TBMS: "07:21", TBM: "07:30" } },
  { trainNumber: "40517", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "07:59", stationDepartures: { MSB: "06:45", MSF: "06:47", MPK: "06:50", MS: "06:53", MSC: "06:56", NBK: "06:59", MKK: "07:01", MBM: "07:03", SP: "07:06", GDY: "07:09", STM: "07:12", PZA: "07:15", MN: "07:18", TLM: "07:20", PV: "07:23", CMP: "07:26", TBMS: "07:29", TBM: "07:40" } },
  { trainNumber: "40519", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "08:20", stationDepartures: { MSB: "07:00", MSF: "07:03", MPK: "07:07", MS: "07:09", MSC: "07:13", NBK: "07:16", MKK: "07:18", MBM: "07:20", SP: "07:23", GDY: "07:26", STM: "07:29", PZA: "07:32", MN: "07:35", TLM: "07:37", PV: "07:40", CMP: "07:43", TBMS: "07:46", TBM: "08:00" } },
  { trainNumber: "40801", serviceName: "Tirumalpur EMU", days: "MON_SAT", arrivalPotheri: "08:42", stationDepartures: { MSB: "07:27", MSF: "07:31", MPK: "07:34", MS: "07:37", MSC: "07:40", NBK: "07:42", MKK: "07:45", MBM: "07:47", SP: "07:50", GDY: "07:53", STM: "07:56", PZA: "07:58", MN: "08:02", TLM: "08:04", PV: "08:07", CMP: "08:10", TBMS: "08:13", TBM: "08:25" } },
  { trainNumber: "42502", serviceName: "Gummidipundi - Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "09:05", stationDepartures: { MSB: "07:50", MSF: "07:54", MPK: "07:57", MS: "08:00", MSC: "08:03", NBK: "08:06", MKK: "08:08", MBM: "08:10", SP: "08:13", GDY: "08:16", STM: "08:19", PZA: "08:22", MN: "08:25", TLM: "08:27", PV: "08:30", CMP: "08:33", TBMS: "08:36", TBM: "08:45" } },
  { trainNumber: "40521", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "09:48", stationDepartures: { MSB: "08:31", MSF: "08:35", MPK: "08:38", MS: "08:41", MSC: "08:44", NBK: "08:47", MKK: "08:49", MBM: "08:51", SP: "08:54", GDY: "08:57", STM: "09:00", PZA: "09:03", MN: "09:06", TLM: "09:08", PV: "09:11", CMP: "09:14", TBMS: "09:17", TBM: "09:26" } },
  { trainNumber: "66045", serviceName: "Tambaram - Villupuram MEMU", days: "DAILY", arrivalPotheri: "10:06", stationDepartures: { TBM: "09:45" } },
  { trainNumber: "40523", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "10:17", stationDepartures: { MSB: "09:02", MSF: "09:06", MPK: "09:09", MS: "09:11", MSC: "09:15", NBK: "09:18", MKK: "09:20", MBM: "09:22", SP: "09:25", GDY: "09:28", STM: "09:31", PZA: "09:34", MN: "09:37", TLM: "09:39", PV: "09:42", CMP: "09:45", TBMS: "09:48", TBM: "09:57" } },
  { trainNumber: "40525", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "10:47", stationDepartures: { MSB: "09:31", MSF: "09:35", MPK: "09:38", MS: "09:40", MSC: "09:43", NBK: "09:46", MKK: "09:48", MBM: "09:50", SP: "09:53", GDY: "09:56", STM: "09:59", PZA: "10:02", MN: "10:05", TLM: "10:07", PV: "10:10", CMP: "10:13", TBMS: "10:16", TBM: "10:26" } },
  { trainNumber: "40527", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "11:11", stationDepartures: { MSB: "09:51", MSF: "09:55", MPK: "09:58", MS: "10:01", MSC: "10:04", NBK: "10:07", MKK: "10:09", MBM: "10:11", SP: "10:14", GDY: "10:17", STM: "10:20", PZA: "10:23", MN: "10:26", TLM: "10:28", PV: "10:31", CMP: "10:34", TBMS: "10:37", TBM: "10:51" } },
  { trainNumber: "40529", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "12:12", stationDepartures: { MSB: "10:56", MSF: "11:00", MPK: "11:03", MS: "11:06", MSC: "11:09", NBK: "11:12", MKK: "11:14", MBM: "11:16", SP: "11:19", GDY: "11:22", STM: "11:25", PZA: "11:28", MN: "11:31", TLM: "11:33", PV: "11:36", CMP: "11:39", TBMS: "11:42", TBM: "11:51" } },
  { trainNumber: "40531", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "12:56", stationDepartures: { MSB: "11:40", MSF: "11:44", MPK: "11:47", MS: "11:50", MSC: "11:53", NBK: "11:56", MKK: "11:58", MBM: "12:00", SP: "12:03", GDY: "12:06", STM: "12:09", PZA: "12:12", MN: "12:15", TLM: "12:17", PV: "12:20", CMP: "12:23", TBMS: "12:26", TBM: "12:35" } },
  { trainNumber: "40533", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "13:44", stationDepartures: { MSB: "12:28", MSF: "12:31", MPK: "12:35", MS: "12:37", MSC: "12:41", NBK: "12:44", MKK: "12:46", MBM: "12:48", SP: "12:51", GDY: "12:54", STM: "12:57", PZA: "13:00", MN: "13:03", TLM: "13:05", PV: "13:08", CMP: "13:11", TBMS: "13:14", TBM: "13:23" } },
  { trainNumber: "40535", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "13:55", stationDepartures: { MSB: "12:40", MSF: "12:43", MPK: "12:47", MS: "12:49", MSC: "12:52", NBK: "12:56", MKK: "12:58", MBM: "13:00", SP: "13:03", GDY: "13:06", STM: "13:09", PZA: "13:12", MN: "13:15", TLM: "13:17", PV: "13:20", CMP: "13:23", TBMS: "13:26", TBM: "13:35" } },
  { trainNumber: "40901", serviceName: "Arakkonam EMU", days: "MON_SAT", arrivalPotheri: "14:16", stationDepartures: { MSB: "13:00", MSF: "13:04", MPK: "13:07", MS: "13:10", MSC: "13:13", NBK: "13:16", MKK: "13:18", MBM: "13:20", SP: "13:23", GDY: "13:26", STM: "13:29", PZA: "13:32", MN: "13:35", TLM: "13:37", PV: "13:40", CMP: "13:43", TBMS: "13:46", TBM: "13:55" } },
  { trainNumber: "40537", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "15:05", stationDepartures: { MSB: "13:45", MSF: "13:51", MPK: "13:54", MS: "13:57", MSC: "14:00", NBK: "14:03", MKK: "14:05", MBM: "14:07", SP: "14:10", GDY: "14:13", STM: "14:16", PZA: "14:19", MN: "14:22", TLM: "14:24", PV: "14:27", CMP: "14:30", TBMS: "14:33", TBM: "14:45" } },
  { trainNumber: "40539", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "15:35", stationDepartures: { MSB: "14:20", MSF: "14:24", MPK: "14:27", MS: "14:30", MSC: "14:33", NBK: "14:36", MKK: "14:38", MBM: "14:40", SP: "14:43", GDY: "14:46", STM: "14:49", PZA: "15:02", MN: "14:55", TLM: "14:57", PV: "15:00", CMP: "15:03", TBMS: "15:06", TBM: "15:15" } },
  { trainNumber: "40803", serviceName: "Tirumalpur EMU", days: "MON_SAT", arrivalPotheri: "16:17", stationDepartures: { MSB: "15:00", MSF: "15:04", MPK: "15:07", MS: "15:10", MSC: "15:13", NBK: "15:16", MKK: "15:18", MBM: "15:20", SP: "15:23", GDY: "15:26", STM: "15:29", PZA: "15:32", MN: "15:35", TLM: "15:37", PV: "15:40", CMP: "15:43", TBMS: "15:46", TBM: "16:00" } },
  { trainNumber: "40541", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "16:45", stationDepartures: { MSB: "15:30", MSF: "15:34", MPK: "15:37", MS: "15:40", MSC: "15:43", NBK: "15:46", MKK: "15:48", MBM: "15:50", SP: "15:53", GDY: "15:56", STM: "15:59", PZA: "16:02", MN: "16:05", TLM: "16:07", PV: "16:10", CMP: "16:13", TBMS: "16:16", TBM: "16:25" } },
  { trainNumber: "40543", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "17:10", stationDepartures: { MSB: "15:55", MSF: "15:59", MPK: "16:02", MS: "16:05", MSC: "16:08", NBK: "16:11", MKK: "16:13", MBM: "16:15", SP: "16:18", GDY: "16:21", STM: "16:24", PZA: "16:27", MN: "16:30", TLM: "16:32", PV: "16:35", CMP: "16:38", TBMS: "16:41", TBM: "16:50" } },
  { trainNumber: "40545", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "17:24", stationDepartures: { MSB: "16:05", MSF: "16:08", MPK: "16:12", MS: "16:14", MSC: "16:18", NBK: "16:21", MKK: "16:23", MBM: "16:25", SP: "16:28", GDY: "16:31", STM: "16:34", PZA: "16:37", MN: "16:40", TLM: "16:42", PV: "16:45", CMP: "16:48", TBMS: "16:51", TBM: "17:05" } },
  { trainNumber: "40547", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "17:47", stationDepartures: { MSB: "16:30", MSF: "16:34", MPK: "16:37", MS: "16:40", MSC: "16:43", NBK: "16:46", MKK: "16:48", MBM: "16:50", SP: "16:53", GDY: "16:56", STM: "16:59", PZA: "17:02", MN: "17:05", TLM: "17:07", PV: "17:10", CMP: "17:13", TBMS: "17:16", TBM: "17:27" } },
  { trainNumber: "40549", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "18:15", stationDepartures: { MSB: "17:00", MSF: "17:02", MPK: "17:05", MS: "17:07", MSC: "17:10", NBK: "17:13", MKK: "17:15", MBM: "17:17", SP: "17:20", GDY: "17:23", STM: "17:26", PZA: "17:29", MN: "17:32", TLM: "17:34", PV: "17:37", CMP: "17:40", TBMS: "17:43", TBM: "17:55" } },
  { trainNumber: "66055", serviceName: "Tambaram - Villupuram MEMU", days: "DAILY", arrivalPotheri: "18:31", stationDepartures: { TBM: "18:05" } },
  { trainNumber: "40551", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "18:36", stationDepartures: { MSB: "17:16", MSF: "17:20", MPK: "17:23", MS: "17:25", MSC: "17:29", NBK: "17:32", MKK: "17:34", MBM: "17:36", SP: "17:39", GDY: "17:42", STM: "17:45", PZA: "17:48", MN: "17:51", TLM: "17:53", PV: "17:56", CMP: "17:59", TBMS: "18:02", TBM: "18:15" } },
  { trainNumber: "40553", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "18:51", stationDepartures: { MSB: "17:36", MSF: "17:40", MPK: "17:43", MS: "17:45", MSC: "17:48", NBK: "17:51", MKK: "17:53", MBM: "17:55", SP: "17:58", GDY: "18:01", STM: "18:04", PZA: "18:07", MN: "18:10", TLM: "18:12", PV: "18:15", CMP: "18:18", TBMS: "18:21", TBM: "18:30" } },
  { trainNumber: "40555", serviceName: "Chengalpattu Fast EMU", days: "MON_SAT", arrivalPotheri: "19:15", stationDepartures: { MSB: "17:55", MSF: "18:00", MPK: "18:03", MS: "18:05", MSC: "18:09", NBK: "18:12", MKK: "18:14", MBM: "18:16", PV: "18:36", TBM: "18:51" } },
  { trainNumber: "49007", serviceName: "Chengalpattu AC EMU", days: "MON_SAT", arrivalPotheri: "19:19", stationDepartures: { MSB: "18:17", MSF: "18:22", MPK: "18:25", MS: "18:28", MBM: "18:38", TBM: "19:10" } },
  { trainNumber: "40557", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "19:30", stationDepartures: { MSB: "18:12", MSF: "18:14", MPK: "18:17", MS: "18:19", MSC: "18:22", NBK: "18:25", MKK: "18:27", MBM: "18:29", PV: "18:49", TBM: "19:05" } },
  { trainNumber: "40559", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "19:45", stationDepartures: { MSB: "18:28", MSF: "18:32", MPK: "18:35", MS: "18:37", MSC: "18:40", NBK: "18:43", MKK: "18:45", MBM: "18:47", PV: "19:07", TBM: "19:22" } },
  { trainNumber: "40905", serviceName: "Arakkonam EMU", days: "MON_SAT", arrivalPotheri: "19:57", stationDepartures: { MSB: "18:36", MSF: "18:40", MPK: "18:43", MS: "18:46", MSC: "18:49", NBK: "18:52", MKK: "18:54", MBM: "18:56", TBM: "19:33" } },
  { trainNumber: "40561", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "20:25", stationDepartures: { MSB: "19:06", MSF: "19:09", MPK: "19:13", MS: "19:15", MSC: "19:19", NBK: "19:22", MKK: "19:24", MBM: "19:26", TBM: "20:01" } },
  { trainNumber: "40703", serviceName: "Kanchipuram EMU", days: "MON_SAT", arrivalPotheri: "20:41", stationDepartures: { MSB: "19:22", MSF: "19:26", MPK: "19:29", MS: "19:32", MSC: "19:35", NBK: "19:38", MKK: "19:40", MBM: "19:42", TBM: "20:17" } },
  { trainNumber: "40805", serviceName: "Tirumalpur Semi Fast EMU", days: "MON_SAT", arrivalPotheri: "21:12", stationDepartures: { MSB: "20:00", MSF: "20:04", MPK: "20:07", MS: "20:10", MSC: "20:13", NBK: "20:16", MKK: "20:18", MBM: "20:20", TBM: "20:55" } },
  { trainNumber: "40563", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "21:25", stationDepartures: { MSB: "20:10", MSF: "20:14", MPK: "20:17", MS: "20:19", MSC: "20:22", NBK: "20:25", MKK: "20:27", MBM: "20:29", TBM: "21:04" } },
  { trainNumber: "40565", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "21:50", stationDepartures: { MSB: "20:30", MSF: "20:32", MPK: "20:35", MS: "20:37", MSC: "20:40", NBK: "20:43", MKK: "20:45", MBM: "20:47", TBM: "21:22" } },
  { trainNumber: "40567", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "22:40", stationDepartures: { MSB: "21:25", MSF: "21:29", MPK: "21:32", MS: "21:34", MSC: "21:38", NBK: "21:41", MKK: "21:43", MBM: "21:45", TBM: "22:20" } },
  { trainNumber: "40569", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "23:24", stationDepartures: { MSB: "22:05", MSF: "22:09", MPK: "22:12", MS: "22:15", MSC: "22:18", NBK: "22:21", MKK: "22:23", MBM: "22:25", TBM: "23:00" } },
  { trainNumber: "40571", serviceName: "Chengalpattu EMU", days: "MON_SAT", arrivalPotheri: "23:53", stationDepartures: { MSB: "22:40", MSF: "22:43", MPK: "22:47", MS: "22:49", MSC: "22:52", NBK: "22:55", MKK: "22:57", MBM: "22:59", TBM: "23:34" } }
];

const TBM_ONLY_TRAINS = new Set(["40581", "49001", "66045", "66055"]);
const AC_FAST_SKIP_STATIONS = new Set(["MSC", "NBK", "MKK"]);
export const TRAIN_SAFETY_BUFFER_MINUTES = 15;

export function parseTimeToMinutes(timeStr) {
  const parts = String(timeStr || "").trim().split(":");
  if (parts.length < 2) return 0;
  const hours = Number(parts[0]);
  const mins = Number(parts[1]);
  if (Number.isNaN(hours) || Number.isNaN(mins)) return 0;
  return hours * 60 + mins;
}

export function formatHHMM(totalMins) {
  const m = ((Math.round(totalMins) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const min = m % 60;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

export function formatTime12Lower(totalMins) {
  const m = ((Math.round(totalMins) % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const mins = m % 60;
  const ampm = h24 >= 12 ? "pm" : "am";
  const h12 = h24 % 12 || 12;
  return `${String(h12).padStart(2, "0")}:${String(mins).padStart(2, "0")} ${ampm}`;
}

export function formatMins(totalMins) {
  const m = ((Math.round(totalMins) % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const mins = m % 60;
  const ampm = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 || 12;
  return `${h12}:${String(mins).padStart(2, "0")} ${ampm}`;
}

export function findStation(code) {
  const clean = String(code || "MKK").trim().toUpperCase();
  return STATIONS.find(s => s.code === clean) || STATIONS[6];
}

export function getEffectiveDepartures(spec) {
  const map = { ...spec.stationDepartures };
  const arrMin = parseTimeToMinutes(spec.arrivalPotheri);
  const isTbmOnly = TBM_ONLY_TRAINS.has(spec.trainNumber);
  const isAcFast = spec.trainNumber === "49007";

  for (const st of STATIONS) {
    if (!map[st.code]) {
      if (isTbmOnly) continue;
      if (isAcFast && AC_FAST_SKIP_STATIONS.has(st.code)) continue;
      const estMin = Math.max(0, arrMin - st.minutesToPoti);
      map[st.code] = formatHHMM(estMin);
    }
  }
  map.POTI = spec.arrivalPotheri;
  return map;
}

export function findTrainSpec(trainNumber) {
  return EMU_TRAINS.find(t => t.trainNumber === String(trainNumber)) || null;
}

export function getTrainsForStation(stationCode, offsetMins = 0) {
  const station = findStation(stationCode);
  return EMU_TRAINS.map(spec => {
    const effectiveMap = getEffectiveDepartures(spec);
    if (!effectiveMap[station.code]) return null;
    const depMin = parseTimeToMinutes(effectiveMap[station.code]) + offsetMins;
    const arrMin = parseTimeToMinutes(spec.arrivalPotheri) + offsetMins;
    return {
      ...spec,
      trainName: spec.serviceName,
      stationDepartures: effectiveMap,
      depMin,
      arrMin,
      station
    };
  })
    .filter(Boolean)
    .sort((a, b) => a.depMin - b.depMin);
}

export function buildRouteTimings(spec, manualOffsetMins = 0, liveDelayMins = 0) {
  if (!spec) return [];
  const potiStation = { code: "POTI", name: "Potheri", minutesToPoti: 0 };
  const allStations = [...STATIONS, potiStation];
  const effectiveMap = getEffectiveDepartures(spec);

  return allStations
    .filter(st => Boolean(effectiveMap[st.code]))
    .map(st => {
      const sched = parseTimeToMinutes(effectiveMap[st.code]) + manualOffsetMins;
      const adj = sched + liveDelayMins;
      return {
        stationCode: st.code,
        stationName: st.name,
        minutesToPoti: st.minutesToPoti,
        scheduledMin: sched,
        adjustedMin: adj
      };
    });
}

export function getCommutePlan(
  stationCode,
  firstClassStartMinutes,
  walkAndBufferMinutes = 20,
  morningPrepMinutes = 45,
  offsetMins = 0
) {
  const trains = getTrainsForStation(stationCode, offsetMins);
  const maxArr = firstClassStartMinutes - walkAndBufferMinutes;

  const eligibleDesc = trains
    .filter(t => t.arrMin <= maxArr)
    .sort((a, b) => b.arrMin - a.arrMin);

  if (eligibleDesc.length === 0) {
    return {
      trains,
      targetTrain: null,
      backupTrain: null,
      nextTrain: null,
      maxArr,
      wakeUpMin: null,
      noTrainReason: `No EMU train arrives by ${formatHHMM(maxArr)}`
    };
  }

  // Android TrainRepository logic:
  // eligible[1] = targetTrain (second-closest, safer margin)
  // eligible[0] = backupTrain (closest to class)
  const targetTrain = eligibleDesc.length >= 2 ? eligibleDesc[1] : eligibleDesc[0];
  const backupTrain = eligibleDesc.length >= 2 ? eligibleDesc[0] : null;

  const sortedAsc = [...trains].sort((a, b) => a.arrMin - b.arrMin);
  const targetIdx = sortedAsc.findIndex(t => t.trainNumber === targetTrain.trainNumber);
  const nextTrain = targetIdx >= 0 && targetIdx < sortedAsc.length - 1 ? sortedAsc[targetIdx + 1] : null;

  const safeTargetDeparture = Math.max(0, targetTrain.depMin - TRAIN_SAFETY_BUFFER_MINUTES);
  const wakeUpMin = Math.max(0, safeTargetDeparture - (morningPrepMinutes + walkAndBufferMinutes));

  return {
    trains,
    targetTrain,
    backupTrain,
    nextTrain,
    maxArr,
    wakeUpMin,
    noTrainReason: null
  };
}
