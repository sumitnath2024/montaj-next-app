// app/utils/pincodeUtils.js

// A simplified map for state detection based on the first 3 digits of a PIN code.
// This covers major regions for the purpose of calculating shipping.
const pinCodeStateMap = [
  { start: 110, end: 110, state: "Delhi" },
  { start: 120, end: 139, state: "Haryana" },
  { start: 140, end: 160, state: "Punjab" },
  { start: 170, end: 179, state: "Himachal Pradesh" },
  { start: 180, end: 199, state: "Jammu and Kashmir" },
  { start: 200, end: 289, state: "Uttar Pradesh" },
  { start: 300, end: 349, state: "Rajasthan" },
  { start: 360, end: 399, state: "Gujarat" },
  { start: 400, end: 449, state: "Maharashtra" },
  { start: 450, end: 489, state: "Madhya Pradesh" },
  { start: 490, end: 499, state: "Chhattisgarh" },
  { start: 500, end: 539, state: "Andhra Pradesh" },
  { start: 560, end: 599, state: "Karnataka" },
  { start: 600, end: 649, state: "Tamil Nadu" },
  { start: 670, end: 699, state: "Kerala" },
  { start: 700, end: 749, state: "West Bengal" }, // Important for your logic
  { start: 750, end: 779, state: "Odisha" },
  { start: 780, end: 799, state: "Assam" },
  { start: 800, end: 859, state: "Bihar" },
  { start: 900, end: 999, state: "Army Post Office (APO)" },
];

export const indianStates = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra",
  "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands",
  "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Ladakh", "Lakshadweep", "Puducherry"
];

export function getStateFromPin(pin) {
  if (!pin || pin.length < 3) return null;
  const pinPrefix = parseInt(pin.substring(0, 3), 10);
  const found = pinCodeStateMap.find(r => pinPrefix >= r.start && pinPrefix <= r.end);
  return found ? found.state : null;
}
