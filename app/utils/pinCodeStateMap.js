// app/utils/pinCodeStateMap.js

// --- Complete PIN code to State/UT mapping for India ---
export const pinCodeStateMap = [
  // North
  { start: 110001, end: 110099, state: "Delhi" },
  { start: 120001, end: 136999, state: "Haryana" },
  { start: 140001, end: 160099, state: "Punjab" },
  { start: 160101, end: 160120, state: "Chandigarh" },
  { start: 170001, end: 177209, state: "Himachal Pradesh" },
  { start: 180001, end: 194999, state: "Jammu and Kashmir" },
  { start: 195000, end: 199999, state: "Ladakh" },
  { start: 201001, end: 285223, state: "Uttar Pradesh" },
  { start: 246701, end: 249999, state: "Uttarakhand" },

  // West
  { start: 360001, end: 396999, state: "Gujarat" },
  { start: 400001, end: 444999, state: "Maharashtra" },
  { start: 450001, end: 499999, state: "Madhya Pradesh" },
  { start: 403001, end: 403524, state: "Goa" },

  // South
  { start: 500001, end: 534999, state: "Andhra Pradesh" },
  { start: 560001, end: 590999, state: "Karnataka" },
  { start: 600001, end: 643999, state: "Tamil Nadu" },
  { start: 670001, end: 695999, state: "Kerala" },
  { start: 682001, end: 682559, state: "Lakshadweep" },
  { start: 605001, end: 605110, state: "Puducherry" },
  { start: 500001, end: 509999, state: "Telangana" },

  // East
  { start: 700001, end: 743999, state: "West Bengal" },
  { start: 744101, end: 744302, state: "Andaman and Nicobar Islands" },
  { start: 734001, end: 734501, state: "Sikkim" },
  { start: 737101, end: 737135, state: "Sikkim" },
  { start: 751001, end: 769999, state: "Odisha" },
  { start: 793001, end: 793999, state: "Meghalaya" },
  { start: 796001, end: 796999, state: "Mizoram" },
  { start: 795001, end: 795159, state: "Manipur" },
  { start: 797001, end: 798627, state: "Nagaland" },
  { start: 799001, end: 799289, state: "Tripura" },
  { start: 780001, end: 788999, state: "Assam" },
  { start: 769001, end: 779999, state: "Arunachal Pradesh" },
  { start: 792001, end: 792123, state: "Arunachal Pradesh" },
  { start: 793001, end: 794999, state: "Meghalaya" },

  // Central + East
  { start: 800001, end: 854999, state: "Bihar" },
  { start: 834001, end: 835102, state: "Jharkhand" },
  { start: 836001, end: 839999, state: "Jharkhand" },

  // Union Territories
  { start: 396210, end: 396239, state: "Dadra and Nagar Haveli and Daman and Diu" },
];


export const indianStates = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal"
];

