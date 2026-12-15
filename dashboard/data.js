/* Torqline dashboard — sample data.
   Everything here is fictional and generated from a fixed seed so the
   concept looks the same on every load. */
(() => {
  "use strict";

  let seed = 20261215;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const between = (a, b) => a + rnd() * (b - a);

  const NOW = 14 * 60 + 30; // 14:30, the concept's "current time" (minutes after midnight)
  const OPEN = 7 * 60;

  const stores = [
    { id: "ng-04", name: "Northgate Auto", sub: "Store 04", bays: 8 },
    { id: "ng-02", name: "Northgate Auto", sub: "Store 02", bays: 10 },
    { id: "hl-01", name: "Harbor Line Motors", sub: "Store 01", bays: 6 },
    { id: "iw-03", name: "Ironwood Automotive", sub: "Store 03", bays: 12 },
  ];

  const technicians = [
    { id: "t1", name: "Tomás Alvarez", initials: "TA", level: "Master tech", years: 21 },
    { id: "t2", name: "Jin Kim", initials: "JK", level: "A tech", years: 9 },
    { id: "t3", name: "Marcus Osei", initials: "MO", level: "B tech", years: 4 },
    { id: "t4", name: "Riya Patel", initials: "RP", level: "A tech", years: 11 },
    { id: "t5", name: "Sam Nguyen", initials: "SN", level: "C tech", years: 1 },
    { id: "t6", name: "Dana Brooks", initials: "DB", level: "B tech", years: 6 },
    { id: "t7", name: "Luis Moreno", initials: "LM", level: "Master tech", years: 17 },
    { id: "t8", name: "Ava Fischer", initials: "AF", level: "C tech", years: 2 },
  ];

  const vehicles = ["Midsize SUV · 2.5L I4", "Full-size truck · 5.3L V8", "Compact sedan · 2.0L I4", "Crossover · 1.5L turbo", "EV hatchback · 64 kWh", "Minivan · 3.5L V6", "Midsize sedan · 1.6L hybrid"];

  /* Concern templates: realistic structure for symptom → diagnosis → fix → outcome. */
  const concerns = [
    { key: "idle", label: "Vibration at idle", diag: [10, 30], bay: [35, 70],
      symptom: "Engine vibration at idle", diagnosis: "Misfire detected on cylinder 3", fix: "Ignition coil replaced", outcome: "Idle stabilized; road test passed",
      spec: [["Ignition coil bolt torque", "8.5 N·m", "8.5 N·m"], ["Spark plug gap", "0.8 mm", "0.8 mm"], ["Misfire count, 10 min idle", "0", "0"], ["Road test", "10 min", "12 min"]] },
    { key: "brake", label: "Brake squeal, front", diag: [6, 14], bay: [45, 90],
      symptom: "High-pitched squeal when braking at low speed", diagnosis: "Front pads at 2 mm, glazed rotor surface", fix: "Front pads replaced, rotors resurfaced", outcome: "No noise on 3 test stops",
      spec: [["Caliper bracket bolt torque", "108 N·m", "108 N·m"], ["Rotor minimum thickness", "26.0 mm", "27.4 mm"], ["Lug nut torque", "140 N·m", "140 N·m"]] },
    { key: "nostart", label: "No-start, cold", diag: [18, 45], bay: [60, 150],
      symptom: "Cranks but won't start below 5 °C", diagnosis: "Fuel pressure drops to 180 kPa on crank", fix: "Fuel pump module replaced", outcome: "Starts first crank after cold soak",
      spec: [["Fuel pressure, key on", "380–420 kPa", "402 kPa"], ["Fuel pump lock ring", "Seated to mark", "Seated"], ["Cold start test", "< 2 s crank", "1.1 s"]] },
    { key: "ac", label: "A/C blows warm", diag: [12, 28], bay: [50, 110],
      symptom: "Vent temperature 21 °C with A/C on max", diagnosis: "Low refrigerant charge, leak at condenser seam", fix: "Condenser replaced, system evacuated and recharged", outcome: "Vent temperature 6 °C",
      spec: [["Refrigerant charge", "540 g ± 15", "542 g"], ["Vacuum hold, 15 min", "No rise", "No rise"], ["Center vent temperature", "< 8 °C", "6 °C"]] },
    { key: "cel", label: "Check-engine light", diag: [8, 25], bay: [25, 60],
      symptom: "Check-engine light on, no drivability concern", diagnosis: "EVAP small leak, cracked purge hose", fix: "Purge hose replaced", outcome: "EVAP monitor passed, light off",
      spec: [["EVAP smoke test", "No leak", "No leak"], ["Hose clamp torque", "3 N·m", "3 N·m"], ["Monitor status", "Complete", "Complete"]] },
    { key: "oil", label: "Oil leak, rear main", diag: [15, 35], bay: [150, 240],
      symptom: "Oil drip under bell housing after parking", diagnosis: "Rear main seal weeping", fix: "Rear main seal replaced", outcome: "Dry after 20 min run and lift check",
      spec: [["Flywheel bolt torque", "80 N·m + 45°", "80 N·m + 45°"], ["Seal install depth", "Flush ± 0.5 mm", "Flush"], ["Leak check", "Dry", "Dry"]] },
    { key: "hv", label: "Reduced range warning", diag: [20, 50], bay: [60, 130],
      symptom: "Range estimate 30% lower than last month", diagnosis: "Cell group 7 imbalance, 42 mV spread", fix: "Battery module balanced, software updated", outcome: "Spread 8 mV after balance",
      spec: [["Cell voltage spread", "< 15 mV", "8 mV"], ["Isolation resistance", "> 500 kΩ", "2.1 MΩ"], ["Software level", "Current", "Current"]] },
    { key: "tpms", label: "TPMS light on", diag: [4, 10], bay: [15, 35],
      symptom: "Tire pressure light on with correct pressures", diagnosis: "Left rear sensor battery low", fix: "TPMS sensor replaced and relearned", outcome: "Light off, all sensors reporting",
      spec: [["Valve nut torque", "4 N·m", "4 N·m"], ["Cold pressure", "240 kPa", "240 kPa"], ["Sensor relearn", "All 4 reporting", "All 4"]] },
  ];
  const concernWeights = ["idle", "idle", "brake", "brake", "brake", "nostart", "ac", "cel", "cel", "cel", "oil", "hv", "tpms", "tpms"];

  const repairs = [];
  let num = 2341;
  // Arrivals through the day, busier mid-morning and early afternoon.
  for (let t = OPEN; t < NOW; ) {
    const hour = t / 60;
    const rate = hour < 9 ? 4.2 : hour < 12 ? 2.6 : hour < 13 ? 4.6 : 3.2;
    t += Math.max(1, Math.round(between(rate * 0.4, rate * 1.6)));
    if (t >= NOW) break;
    const ck = pick(concernWeights);
    const c = concerns.find((x) => x.key === ck);
    const tech = pick(technicians);
    const diag = Math.round(between(c.diag[0], c.diag[1]) * (tech.years > 15 ? 0.75 : tech.years < 3 ? 1.35 : 1));
    const bay = Math.round(between(c.bay[0], c.bay[1]) * (tech.years < 3 ? 1.2 : 1));
    const end = t + bay;
    let status;
    if (end > NOW) status = "capturing";
    else if (NOW - end < 40 && rnd() < 0.4) status = "review";
    else status = "verified";
    const specMatch = rnd() > (tech.years < 3 ? 0.24 : tech.years < 8 ? 0.09 : 0.02);
    if (!specMatch && status === "verified") status = "flagged";
    repairs.push({
      id: `RPR-0${num++}`, start: t, bayMin: bay, diagMin: diag, status, specMatch,
      concern: c.key, tech: tech.id, bayNo: 1 + Math.floor(rnd() * 8), vehicle: pick(vehicles),
      steps: 6 + Math.floor(rnd() * 14), videoMin: Math.max(4, Math.round(bay * between(0.2, 0.4))), notes: 8 + Math.floor(rnd() * 40),
      similar: 20 + Math.floor(rnd() * 300),
    });
  }

  // The landing page's featured repair: keep it consistent everywhere.
  const featured = repairs[repairs.length - 1];
  Object.assign(featured, { id: "RPR-02481", concern: "idle", tech: "t1", bayNo: 7, vehicle: "Midsize SUV · 2.5L I4", status: "verified", specMatch: true, start: NOW - 52, bayMin: 40, diagMin: 17, steps: 14, videoMin: 12, notes: 41, similar: 212 });
  // Make sure some repairs are in progress in distinct bays.
  const inBay = new Set(), busy = new Set();
  repairs.filter((r) => r.status === "capturing").reverse().forEach((r) => {
    if (inBay.size >= 6) { r.status = r.specMatch ? "verified" : "flagged"; r.bayMin = Math.max(15, NOW - r.start - 10); return; } // 8 bays, keep a couple idle
    while (inBay.has(r.bayNo)) r.bayNo = (r.bayNo % 8) + 1;
    inBay.add(r.bayNo);
    let ti = technicians.findIndex((t) => t.id === r.tech);
    while (busy.has(technicians[ti].id)) ti = (ti + 1) % technicians.length; // one bay per technician
    r.tech = technicians[ti].id; busy.add(r.tech);
  });

  // Seven-day history per technician (repairs captured per day) for sparklines.
  technicians.forEach((tech) => {
    const base = tech.years > 15 ? 9 : tech.years < 3 ? 5 : 7;
    tech.week = Array.from({ length: 7 }, (_, i) => Math.max(1, Math.round(base + between(-3, 3) + (i === 6 ? -2 : 0))));
    tech.comebacks30 = tech.years > 15 ? 0 : tech.years < 3 ? Math.round(between(3, 5)) : Math.round(between(0, 3));
  });

  window.TQ = { NOW, OPEN, stores, technicians, concerns, repairs };
})();
